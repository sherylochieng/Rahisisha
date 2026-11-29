// ═══════════════════════════════════════════════════════════
// FILE: apps/api/tests/storefrontProduct.service.test.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Checks the rules of readPublicProduct without a real database, using a
//   fake db that answers each query in turn and remembers what was asked.
//
// WHY IMPORTANT
//   The service decides what a stranger may see. Each rule (only approved
//   photos, three at most, old cover fallback, no raw stock numbers) needs a
//   test that goes red the moment someone breaks it.
//
// DANGER (what breaks without it)
//   A change that leaks a stock number or a draft product would pass silently.
//
// WHAT IT SOLVES
//   Fast, exact checks of the service logic. The route test checks the same
//   thing end to end against the real database.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure decision logic with a fake collaborator (a stand-in database),
//   and the wiring separately with the real one.
//
// RULES
//   Run with: npm test -- storefrontProduct.service
//
// PRACTICAL EXAMPLE
//   fakeDb([[productRow], [photoRows], [sizeRows]]) answers the three queries
//   in order: the product, its photos, then its sizes.
//
// DECISIONS
//   The fake answers queries in the order the service asks them. If the
//   service's order changes, these tests fail loudly and need a small update.
//
// WHERE USED
//   `npm test` and CI.
//
// TRADEOFFS
//   + Very fast. - Ties to the order of queries (a deliberate trade).
//
// HOW TO USE
//   npm test -- storefrontProduct.service
// ═══════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE (how to read this file, in simple words)
// ═══════════════════════════════════════════════════════════
//
//   Read it top to bottom, like a story:
//   1. THE TOOLS (imports and helpers): what we borrow and the ready-made
//      pretend data each test starts from.
//        - The function under test, plus the photo limit constant (3) so the
//          test and the code share one number.
//        - A pretend database. It hands back prepared answers one by one and
//          writes down each SQL it was asked. So no real database is needed,
//          and we can inspect the exact SQL, like reading a waiter's order
//          slip.
//        - A normal product row, KES 2,500 (250000 cents). Reused by most
//          tests.
//   2. THE CHECKS: each test() below is one sentence about how the app
//      must behave. Above every test a "REAL LIFE" line says what that
//      means for a real shopper or shop owner, in plain words.
//   3. IF ONE FAILS: the test name reads like a sentence, so read it,
//      then read the REAL LIFE line above it to see what would break.
// ═══════════════════════════════════════════════════════════

// WHAT THIS IS: The function under test, plus the photo limit constant (3) so the test and the code
//   share one number.
import { readPublicProduct, PUBLIC_PHOTO_MAX } from '../src/services/storefrontProduct.service.js';

// A stand-in database: gives the prepared answers one by one and records each SQL text.
// WHAT THIS IS: A pretend database. It hands back prepared answers one by one and writes down each
//   SQL it was asked. So no real database is needed, and we can inspect the exact SQL,
//   like reading a waiter's order slip.
function fakeDb(answers) {
  const asked = [];
  let i = 0;
  return {
    asked,
    query: async (sql, params) => {
      asked.push({ sql, params });
      return { rows: answers[i++] ?? [] };
    },
  };
}

// WHAT THIS IS: A normal product row, KES 2,500 (250000 cents). Reused by most tests.
const PRODUCT = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Ankara dress',
  description: 'Cotton, lined',
  price_cents: 250000,
  image_url: null,
};

describe('readPublicProduct', () => {
  // REAL LIFE: The shopper opens a link to a missing product. Answer is null and it stops after
  //   ONE query, with no wasted photo or size lookups.
  test('1. no such public product gives null and stops early', async () => {
    const db = fakeDb([[]]);
    expect(await readPublicProduct(db, PRODUCT.id)).toBeNull();
    expect(db.asked).toHaveLength(1); // no photo or size queries for a missing product
  });

  // REAL LIFE: Reads the SQL itself: only active and not-deleted products. A draft or removed
  //   item can never reach the public.
  test('2. the product query only allows active, not-deleted products', async () => {
    const db = fakeDb([[]]);
    await readPublicProduct(db, PRODUCT.id);
    expect(db.asked[0].sql).toMatch(/status = 'active'/);
    expect(db.asked[0].sql).toMatch(/deleted_at IS NULL/);
  });

  // REAL LIFE: The SQL asks only for approved photos, in position order, at most 3.
  test('3. the photo query only allows approved photos, in seat order, at most 3', async () => {
    const db = fakeDb([[PRODUCT], [], []]);
    await readPublicProduct(db, PRODUCT.id);
    const sql = db.asked[1].sql;
    expect(sql).toMatch(/approved = TRUE/);
    expect(sql).toMatch(/ORDER BY position ASC/);
    expect(sql).toMatch(new RegExp(`LIMIT ${PUBLIC_PHOTO_MAX}`));
    expect(PUBLIC_PHOTO_MAX).toBe(3);
  });

  // REAL LIFE: Photos leave as {url, position}, in the owner's order.
  test('4. photos come out as { url, position } in the order given', async () => {
    const db = fakeDb([
      [PRODUCT],
      [{ url: 'https://a', position: 0 }, { url: 'https://b', position: 1 }],
      [],
    ]);
    const out = await readPublicProduct(db, PRODUCT.id);
    expect(out.photos).toEqual([
      { url: 'https://a', position: 0 },
      { url: 'https://b', position: 1 },
    ]);
  });

  // REAL LIFE: Products from before the photo feature have only one old image. It is shown as the
  //   single photo.
  test('5. no photo rows but an old image_url: that one photo is shown', async () => {
    const db = fakeDb([[{ ...PRODUCT, image_url: 'https://old' }], [], []]);
    const out = await readPublicProduct(db, PRODUCT.id);
    expect(out.photos).toEqual([{ url: 'https://old', position: 0 }]);
  });

  // REAL LIFE: No photos at all gives an empty list; the page draws a letter tile.
  test('6. no photos and no old cover: an empty list (the page draws a letter tile)', async () => {
    const db = fakeDb([[PRODUCT], [], []]);
    const out = await readPublicProduct(db, PRODUCT.id);
    expect(out.photos).toEqual([]);
  });

  // REAL LIFE: No sizes means in stock with empty options, not an error.
  test('7. a product with no sizes counts as available, with empty options', async () => {
    const db = fakeDb([[PRODUCT], [], [
      { product_id: PRODUCT.id, option1_name: null, option2_name: null, variant_id: null,
        option1_value: null, option2_value: null, price_cents: null, stock: null },
    ]]);
    const out = await readPublicProduct(db, PRODUCT.id);
    expect(out.stock_label).toBe('in_stock');
    expect(out.options.variants).toEqual([]);
  });

  // REAL LIFE: Stock 2, 50 and 0 become low, in_stock and sold_out. 'left' shows only for the low
  //   size and the raw number 50 never appears. Competitors must not read a shop's real
  //   stock.
  test('8. sizes come out as WORDS: no raw stock number anywhere in the answer', async () => {
    const db = fakeDb([[PRODUCT], [], [
      { product_id: PRODUCT.id, option1_name: 'Size', option2_name: null, variant_id: 'v1',
        option1_value: 'M', option2_value: null, price_cents: null, stock: 2 },
      { product_id: PRODUCT.id, option1_name: 'Size', option2_name: null, variant_id: 'v2',
        option1_value: 'L', option2_value: null, price_cents: null, stock: 50 },
      { product_id: PRODUCT.id, option1_name: 'Size', option2_name: null, variant_id: 'v3',
        option1_value: 'S', option2_value: null, price_cents: null, stock: 0 },
    ]]);
    const out = await readPublicProduct(db, PRODUCT.id);
    expect(out.options.variants.map((v) => v.stock_label)).toEqual(['low', 'in_stock', 'sold_out']);
    // "left" only for the low size
    expect(out.options.variants.map((v) => v.left)).toEqual([2, null, null]);
    // no `stock` key on any size, and the 50 never appears
    for (const v of out.options.variants) expect(v).not.toHaveProperty('stock');
    expect(JSON.stringify(out)).not.toMatch(/\b50\b/);
  });

  // REAL LIFE: A row with secret columns (sku, status) comes out with only the 7 public fields.
  //   Adding a new database column cannot leak by accident.
  test('9. only the public fields come out', async () => {
    const db = fakeDb([[{ ...PRODUCT, sku: 'SECRET-1', status: 'active' }], [], []]);
    const out = await readPublicProduct(db, PRODUCT.id);
    expect(Object.keys(out).sort()).toEqual(
      ['description', 'id', 'name', 'options', 'photos', 'price_cents', 'stock_label'].sort()
    );
  });
});
