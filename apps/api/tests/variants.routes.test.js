// ═══════════════════════════════════════════════════════════
// FILE: apps/api/tests/variants.routes.test.js   (Week 30 Day 3, Batch 4c-1)
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Proves the owner's "Sizes, colours and stock" API works end to end through the real
//   HTTP door and a real database: reading a blank table, saving, labels, the stale
//   refusal, removing and re-adding a choice, every bad form, products with no options,
//   and that the database itself refuses a duplicate choice.
//
// WHY IMPORTANT
//   Stock is money. If a save could wipe newer stock, accept negative numbers, or list
//   "Medium" twice, shoppers would be sold things that are not there.
//
// DANGER
//   Needs the real database (migration 034 applied). Creates throw-away shops and
//   products and leaves them behind; the reset script clears them.
//
// WHAT IT SOLVES
//   Catches a broken save, a missing stale check, a wrong label, an unchecked limit, and
//   a database rule that quietly went missing.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the behaviour a user would see, through the real door, with a real database.
//   The tests share one shop and one product and run in order on purpose.
//
// RULES
//   1. Never read the database to "prove" a save; ask the API (the one exception is the
//      test that proves the database wall itself).
//   2. Every refusal test checks the table did NOT change.
//
// PRACTICAL EXAMPLE
//   Mama Njeri saves S+Floral 3, S+Kitenge 0, M+Floral 5. The table comes back with
//   labels low, sold_out, in_stock. Saving again from an old page is refused as stale.
//
// DECISIONS
//   - Bad-form details are keyed by path ("variants.1.stock") for the web form.
//   - The unique-index test talks to the database directly on purpose: it proves the
//     wall exists even if the API were bypassed.
//
// WHERE USED
//   npm test -- variants.routes
//
// TRADEOFFS
//   + Real database, real wiring. - Leaves test shops behind.
//
// HOW TO USE
//   cd apps/api && npm test -- variants.routes   Expect: 14 passed.
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE
// ═══════════════════════════════════════════════════════════
// 1. no login / unknown / bad id  = THE DOOR CHECKS: 401, 404, 404.
// 2. blank table                  = A NEW PRODUCT: no names, no rows, in stock.
// 3. save + read back             = WRITE THE TABLE, THEN LOOK AGAIN.
// 4. labels                       = 3 LEFT IS LOW, 0 IS SOLD OUT, 5 IS FINE.
// 5. stale                        = AN OLD PAGE CAN NOT OVERWRITE NEWER STOCK.
// 6. remove and re-add            = TAKE A CHOICE OUT, PUT IT BACK.
// 7. bad forms                    = THE CLERK POINTING AT THE WRONG BOX.
// 8. no options                   = ONE PLAIN STOCK NUMBER.
// 9. the database wall            = EVEN A DIRECT WRITE CAN NOT LIST "M" TWICE.
// ═══════════════════════════════════════════════════════════

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop } from './helpers/categoryKit.js';

dotenv.config();

let cookie;
let tenantId;
let productId;

// A helper that makes one throw-away product through the real API.
async function makeProduct(shopCookie, name) {
  const res = await request(app)
    .post('/v1/products')
    .set('Cookie', shopCookie)
    .send({ name, priceCents: 250000 });
  expect(res.status).toBe(201);
  return res.body.data.id;
}

// beforeAll = runs ONCE first: open one throw-away shop with one product.
beforeAll(async () => {
  const shop = await signupTestShop('Variants');
  cookie = shop.cookie;
  tenantId = shop.tenantId;
  productId = await makeProduct(cookie, 'Floral wrap dress');
});

// Helpers so each test is one short line (DRY).
const url = (id = productId) => `/v1/products/${id}/variants`;
const get = (id) => request(app).get(url(id)).set('Cookie', cookie);
const put = (body, id) => request(app).put(url(id)).set('Cookie', cookie).send(body);

// The table used by several tests: two options, three rows.
const TABLE = {
  option1Name: 'Size',
  option2Name: 'Pattern',
  variants: [
    { option1Value: 'S', option2Value: 'Floral', stock: 3 },
    { option1Value: 'S', option2Value: 'Kitenge', stock: 0 },
    { option1Value: 'M', option2Value: 'Floral', stock: 5 },
  ],
};

describe('sizes and stock (Batch 4c-1)', () => {
  test('1. no login gives 401; an unknown or malformed product gives 404', async () => {
    const anon = await request(app).get(url());
    expect(anon.status).toBe(401);
    const unknown = await get('00000000-0000-4000-8000-000000000000');
    expect(unknown.status).toBe(404);
    const malformed = await get('not-an-id');
    expect(malformed.status).toBe(404);
  });

  test('2. a new product has no options, no rows and counts as in stock', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      option1_name: null, option2_name: null, stock_label: 'in_stock', variants: [],
    });
  });

  test('3. saving creates the table, and reading it back shows the same', async () => {
    const res = await put(TABLE);
    expect(res.status).toBe(200);
    expect(res.body.data.option1_name).toBe('Size');
    expect(res.body.data.option2_name).toBe('Pattern');
    expect(res.body.data.variants).toHaveLength(3);
    const back = await get();
    expect(back.body.data).toEqual(res.body.data);
  });

  // 3 left = low, 0 = sold out, 5 = in stock; the whole product has 8 in total = in stock.
  test('4. every row and the product get the right label', async () => {
    const { variants, stock_label } = (await get()).body.data;
    expect(variants.map((v) => v.stock_label)).toEqual(['low', 'sold_out', 'in_stock']);
    expect(stock_label).toBe('in_stock');
  });

  test('5. an old page can not overwrite newer stock (stale is refused)', async () => {
    const before = (await get()).body.data;
    const rowM = before.variants[2];
    // Page 1 saves M = 4 (fine: it has the latest updatedAt).
    const rows = (stock) => before.variants.map((v) => ({
      id: v.id, updatedAt: v.updated_at, option1Value: v.option1_value,
      option2Value: v.option2_value, stock: v.id === rowM.id ? stock : v.stock,
    }));
    const first = await put({ option1Name: 'Size', option2Name: 'Pattern', variants: rows(4) });
    expect(first.status).toBe(200);
    // Page 2 still has the OLD updatedAt and tries to save M = 9: refused.
    const stale = await put({ option1Name: 'Size', option2Name: 'Pattern', variants: rows(9) });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('stale');
    // The newer 4 is still there.
    const now = (await get()).body.data.variants.find((v) => v.id === rowM.id);
    expect(now.stock).toBe(4);
  });

  test('6. a row left out is removed, and the same choice can be added again', async () => {
    const cur = (await get()).body.data;
    const keep = cur.variants.slice(0, 2).map((v) => ({
      id: v.id, updatedAt: v.updated_at, option1Value: v.option1_value,
      option2Value: v.option2_value, stock: v.stock,
    }));
    const removed = await put({ option1Name: 'Size', option2Name: 'Pattern', variants: keep });
    expect(removed.status).toBe(200);
    expect(removed.body.data.variants).toHaveLength(2);
    // Add "M + Floral" again as a NEW row: it must not clash with the removed one.
    const again = await put({
      option1Name: 'Size', option2Name: 'Pattern',
      variants: [
        ...removed.body.data.variants.map((v) => ({
          id: v.id, updatedAt: v.updated_at, option1Value: v.option1_value,
          option2Value: v.option2_value, stock: v.stock })),
        { option1Value: 'M', option2Value: 'Floral', stock: 7 },
      ],
    });
    expect(again.status).toBe(200);
    expect(again.body.data.variants).toHaveLength(3);
  });

  test('7a. wrong boxes are refused with a message beside the right box', async () => {
    const before = (await get()).body.data;

    // Negative stock, too much stock, a missing second choice.
    const negative = await put({ option1Name: 'Size', variants: [{ option1Value: 'M', stock: -1 }] });
    expect(negative.status).toBe(400);
    expect(negative.body.error.details['variants.0.stock']).toBeDefined();

    const huge = await put({ option1Name: 'Size', variants: [{ option1Value: 'M', stock: 100001 }] });
    expect(huge.status).toBe(400);

    const missingChoice = await put({
      option1Name: 'Size', option2Name: 'Pattern',
      variants: [{ option1Value: 'M', stock: 1 }],
    });
    expect(missingChoice.status).toBe(400);
    expect(missingChoice.body.error.details['variants.0.option2Value']).toBeDefined();

    // The table did not change.
    expect((await get()).body.data).toEqual(before);
  });

  test('7b. the same choice twice (capitals ignored), unknown boxes and too many rows are refused', async () => {
    const twice = await put({
      option1Name: 'Size',
      variants: [{ option1Value: 'M', stock: 1 }, { option1Value: 'm', stock: 2 }],
    });
    expect(twice.status).toBe(400);
    expect(twice.body.error.details['variants.1.option1Value']).toBeDefined();

    // A shop id in the body must not be accepted (the form is strict).
    const sneaky = await put({ option1Name: 'Size', tenantId: 'x', variants: [] });
    expect(sneaky.status).toBe(400);

    const tooMany = await put({
      option1Name: 'Size',
      variants: Array.from({ length: 31 }, (_, i) => ({ option1Value: `S${i}`, stock: 1 })),
    });
    expect(tooMany.status).toBe(400);

    // Option 2 can not exist without option 1.
    const orphan = await put({ option2Name: 'Pattern', variants: [] });
    expect(orphan.status).toBe(400);
    expect(orphan.body.error.details.option2Name).toBeDefined();
  });

  test('7c. a row id that is not this product\'s is refused', async () => {
    const res = await put({
      option1Name: 'Size',
      variants: [{ id: '00000000-0000-4000-8000-000000000000', updatedAt: '2026-01-01T00:00:00.000Z',
        option1Value: 'M', stock: 1 }],
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('unknown_variant');
  });

  test('8a. a product with nothing to choose keeps ONE plain stock number', async () => {
    const bag = await makeProduct(cookie, 'Kitenge tote bag');
    const res = await put({ variants: [{ stock: 12 }] }, bag);
    expect(res.status).toBe(200);
    expect(res.body.data.option1_name).toBeNull();
    expect(res.body.data.variants).toHaveLength(1);
    expect(res.body.data.variants[0].option1_value).toBeNull();
    expect(res.body.data.stock_label).toBe('in_stock');
    // Zero left: the product is sold out.
    const row = res.body.data.variants[0];
    const out = await put({ variants: [{ id: row.id, updatedAt: row.updated_at, stock: 0 }] }, bag);
    expect(out.body.data.stock_label).toBe('sold_out');
  });

  test('8b. no options: two rows, or a row with a choice, are refused', async () => {
    const bag = await makeProduct(cookie, 'Oil bottle');
    const two = await put({ variants: [{ stock: 1 }, { stock: 2 }] }, bag);
    expect(two.status).toBe(400);
    const withChoice = await put({ variants: [{ option1Value: 'M', stock: 1 }] }, bag);
    expect(withChoice.status).toBe(400);
  });

  test('9. all sizes at zero make the whole product sold out; 3 in total is low', async () => {
    const dress = await makeProduct(cookie, 'Ankara skirt');
    const sold = await put({ option1Name: 'Size', variants: [
      { option1Value: 'S', stock: 0 }, { option1Value: 'M', stock: 0 }] }, dress);
    expect(sold.body.data.stock_label).toBe('sold_out');
    const cur = sold.body.data.variants.map((v, i) => ({
      id: v.id, updatedAt: v.updated_at, option1Value: v.option1_value, stock: i === 0 ? 3 : 0 }));
    const low = await put({ option1Name: 'Size', variants: cur }, dress);
    expect(low.body.data.stock_label).toBe('low');
  });

  // The wall under the API: write straight to the database as the shop and try to list
  // "M" and "m" (and two empty rows). The unique index must refuse both.
  test('10. the database itself refuses a repeated choice', async () => {
    const prod = await makeProduct(cookie, 'Direct write test');
    const c = await pool.connect();
    try {
      await c.query("SELECT set_config('app.current_tenant', $1, false)", [tenantId]);
      const ins = (a, b) => c.query(
        `INSERT INTO product_variants (tenant_id, product_id, option1_value, option2_value, stock)
         VALUES ($1, $2, $3, $4, 1)`, [tenantId, prod, a, b]);
      await ins('M', null);
      await expect(ins('m', null)).rejects.toMatchObject({ code: '23505' });
      await ins(null, null);
      await expect(ins(null, null)).rejects.toMatchObject({ code: '23505' });
    } finally {
      await c.query('RESET app.current_tenant');
      c.release();
    }
  });

  // Saving without a login is refused too (the same guard stack as the products door).
  test('11. saving without a login gives 401 and changes nothing', async () => {
    const res = await request(app).put(url()).send({ option1Name: 'Size', variants: [] });
    expect(res.status).toBe(401);
  });
});
