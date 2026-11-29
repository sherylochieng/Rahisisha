// =============================================================================
// FILE: apps/api/tests/checkout.holds.test.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/tests/checkout.holds.test.md
//   tests        : apps/api/src/controllers/checkout.controller.js (createCheckout, payCheckoutOrder)
//                  apps/api/src/utils/orderLines.js, apps/api/src/services/stockReservation.service.js
//                  apps/api/src/services/storefrontOptions.service.js (public stock minus holds)
//   uses         : apps/api/tests/helpers/categoryKit.js, helpers/stockKit.js
//   sibling      : apps/api/tests/checkout.stock.test.js (the older stock guard tests)
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   Proves the shopper-facing behaviour of Batch 2 through the real API: sizes are required,
//   each size has its own price and stock, items are held while the shopper pays, other
//   shoppers see "sold out" during the hold, and two shoppers racing for the last item
//   cannot both succeed.
//
// WHY IMPORTANT
//   This is the end-to-end proof for the feature a shop owner will feel directly.
//
// DANGER (what breaks without it)
//   Each piece (lines, holds, public words) could pass its own test and still not fit
//   together through the real route.
//
// WHAT IT SOLVES
//   13 checks of the checkout route and the pay step.
//
// SYSTEM DESIGN
//   Layer: route test (supertest against the real Express app and a real database).
//   The shop, products and sizes are created through the real API, like an owner would.
//
// SYSTEM DESIGN PRINCIPLE
//   Test at the boundary users touch (HTTP). Include a true race (Promise.all) for the one
//   bug class that unit tests cannot see.
//
// RULES
//   Each test uses its own shop (signupTestShop) so tests cannot affect each other.
//
// WHY IT IS USED
//   It stops a future change to checkout from quietly removing a Batch 2 rule.
//
// PRACTICAL EXAMPLE
//   Dress M stock 1. Two shoppers POST checkout at the same moment: one 201, one 409.
//
// DECISIONS
//   - The pay step is tested only on its REFUSAL path here (no Safaricom call needed). The
//     success path of re-holding is proven in stockReservation.service.test.js (test 12).
//
// WHERE USED
//   npm test in apps/api, and CI.
//
// TRADEOFFS
//   + End to end and honest. - Slower than unit tests (each signup is a few hundred ms).
//
// HOW TO USE
//   cd apps/api ; npm test -- checkout.holds
//
// REUSE IN FUTURE PROJECTS
//   Any "reserve then pay" flow: copy the race test and the "public page shows sold out
//   while held" test.
//
// WHEN SOMETHING GOES WRONG
//   - Race test gets two 201s: the sizes are not locked (FOR UPDATE) in findAvailabilityProblems.
//   - "held" tests fail: placeHolds is not called in createCheckout, or holds are not
//     subtracted in storefrontOptions.service.js.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   makeDress()  = an owner creates a dress with sizes M (stock 1) and XL (stock 3, own price).
//   buy()        = a shopper sends a basket.
//   each test    = one promise of the feature.

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop, readShopSlug } from './helpers/categoryKit.js';
import { withLock, holdsOf, stockOf, closeStockKit } from './helpers/stockKit.js';

dotenv.config();

let counter = 0;
const newPhone = () => `07${String(Date.now() + (counter += 1)).slice(-8)}`;

// WHAT THIS IS: the owner creates an active dress with sizes through the real API.
// M: stock mStock, base price. XL: stock 3, its own price KES 2,800.
async function makeDress(cookie, { mStock = 1 } = {}) {
  const res = await request(app).post('/v1/products').set('Cookie', cookie)
    .send({ name: 'Ankara dress', priceCents: 250000, status: 'active' });
  expect(res.status).toBe(201);
  const id = res.body.data.id;
  const put = await request(app).put(`/v1/products/${id}/variants`).set('Cookie', cookie).send({
    option1Name: 'Size',
    variants: [
      { option1Value: 'M', option2Value: null, stock: mStock, priceCents: null },
      { option1Value: 'XL', option2Value: null, stock: 3, priceCents: 280000 },
    ],
  });
  expect(put.status).toBe(200);
  return id;
}

// WHAT THIS IS: read the size ids from the public page, the way the website gets them.
async function sizeIds(slug, productId) {
  const res = await request(app).get(`/v1/storefront/${slug}/products/${productId}`);
  const by = {};
  for (const v of res.body.data.product.options.variants) by[v.option1_value] = v.id;
  return by;
}

const buy = (slug, items) =>
  request(app).post(`/v1/storefront/${slug}/checkout`).send({ name: 'Amina', phone: newPhone(), items });

afterAll(async () => {
  await closeStockKit();
  await pool.end();
});

describe('checkout with sizes, holds and safe stock (Batch 2)', () => {
  // REAL LIFE: the dress has sizes, but the basket has none: we cannot pack "a dress".
  test('1. a product with named sizes needs a size', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold One');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const res = await buy(slug, [{ productId: id, quantity: 1 }]);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Please choose a size for each item');
    expect(res.body.error.details[id]).toBe('Ankara dress: choose a size');
  });

  // REAL LIFE: a made-up size id (an old page, or tampering) is refused plainly.
  test('2. an unknown size is refused', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Two');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const res = await buy(slug, [{ productId: id, variantId: '00000000-0000-4000-8000-000000000000', quantity: 1 }]);
    expect(res.status).toBe(400);
    expect(Object.values(res.body.error.details)[0]).toMatch(/no longer available/);
  });

  // REAL LIFE: the order slip remembers WHICH size, so the shop packs the right one.
  test('3. the order lines carry the size id and its words', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Three');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const ids = await sizeIds(slug, id);
    const res = await buy(slug, [{ productId: id, variantId: ids.M, quantity: 1 }]);
    expect(res.status).toBe(201);
    expect(res.body.data.items[0].name).toBe('Ankara dress, M');
    const rows = await withLock(tenantId, (db) => db.query(
      'SELECT variant_id, variant_label, unit_price_cents FROM order_items WHERE order_id = $1',
      [res.body.data.orderId]));
    expect(rows.rows[0]).toEqual({ variant_id: ids.M, variant_label: 'M', unit_price_cents: 250000 });
  });

  // REAL LIFE: the XL costs KES 2,800, not the shelf price of 2,500.
  test('4. a size with its own price is charged its own price', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Four');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const ids = await sizeIds(slug, id);
    const res = await buy(slug, [{ productId: id, variantId: ids.XL, quantity: 2 }]);
    expect(res.status).toBe(201);
    expect(res.body.data.totalCents).toBe(2 * 280000);
  });

  // REAL LIFE: one M and one XL are two lines, each at its own price.
  test('5. two sizes are two lines and the total adds each price', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Five');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie, { mStock: 2 });
    const ids = await sizeIds(slug, id);
    const res = await buy(slug, [
      { productId: id, variantId: ids.M, quantity: 1 },
      { productId: id, variantId: ids.XL, quantity: 1 },
    ]);
    expect(res.status).toBe(201);
    expect(res.body.data.items).toHaveLength(2);
    expect(res.body.data.totalCents).toBe(250000 + 280000);
  });

  // REAL LIFE: the error names the exact size, keyed like the basket row (product:size).
  test('6. a short size is refused and the message names the size', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Six');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const ids = await sizeIds(slug, id);
    const res = await buy(slug, [{ productId: id, variantId: ids.XL, quantity: 5 }]);
    expect(res.status).toBe(409);
    expect(res.body.error.details[`${id}:${ids.XL}`]).toBe('Ankara dress, XL: only 3 left');
  });

  // REAL LIFE: the dress is set aside for Wanjiru, but the shelf count does not drop until she pays.
  test('7. checkout holds the item and does not reduce stock', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Seven');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const ids = await sizeIds(slug, id);
    const res = await buy(slug, [{ productId: id, variantId: ids.M, quantity: 1 }]);
    const holds = await holdsOf(tenantId, res.body.data.orderId);
    expect(holds).toHaveLength(1);
    expect(holds[0]).toMatchObject({ variant_id: ids.M, quantity: 1, status: 'pending' });
    expect(await stockOf(tenantId, ids.M)).toBe(1);
  });

  // REAL LIFE: while Wanjiru pays for the last M, Achieng's page says sold out (stock is still 1 on the shelf).
  test('8. while the last item is held, the public page shows it sold out', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Eight');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const ids = await sizeIds(slug, id);
    await buy(slug, [{ productId: id, variantId: ids.M, quantity: 1 }]);
    const page = await request(app).get(`/v1/storefront/${slug}/products/${id}`);
    const m = page.body.data.product.options.variants.find((v) => v.id === ids.M);
    expect(m.stock_label).toBe('sold_out');
    expect(JSON.stringify(page.body)).not.toMatch(/"stock":/);
  });

  // REAL LIFE: Achieng tries to buy the dress Wanjiru is paying for: refused (not oversold).
  test('9. a second shopper cannot buy the item another shopper is holding', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Nine');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const ids = await sizeIds(slug, id);
    expect((await buy(slug, [{ productId: id, variantId: ids.M, quantity: 1 }])).status).toBe(201);
    const second = await buy(slug, [{ productId: id, variantId: ids.M, quantity: 1 }]);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('out_of_stock');
  });

  // REAL LIFE: THE RACE. Wanjiru and Achieng tap Pay on the last dress at the same instant.
  test('10. two checkouts at the same moment for the last item: exactly one wins', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Ten');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const ids = await sizeIds(slug, id);
    const item = [{ productId: id, variantId: ids.M, quantity: 1 }];
    const [a, b] = await Promise.all([buy(slug, item), buy(slug, item)]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
  });

  // REAL LIFE: a refused basket leaves nothing behind: no order, no hold.
  test('11. a refused checkout leaves no order and no hold', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Eleven');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const ids = await sizeIds(slug, id);
    await buy(slug, [{ productId: id, variantId: ids.XL, quantity: 9 }]);
    const left = await withLock(tenantId, (db) => db.query(
      'SELECT (SELECT count(*) FROM orders)::int AS orders, (SELECT count(*) FROM stock_reservations)::int AS holds'));
    expect(left.rows[0]).toEqual({ orders: 0, holds: 0 });
  });

  // REAL LIFE: every order records its door: the shop's own link.
  test('12. the order records that it came through the shop link', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Twelve');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const ids = await sizeIds(slug, id);
    const res = await buy(slug, [{ productId: id, variantId: ids.M, quantity: 1 }]);
    const row = await withLock(tenantId, (db) => db.query('SELECT source FROM orders WHERE id = $1', [res.body.data.orderId]));
    expect(row.rows[0].source).toBe('shop');
  });

  // REAL LIFE: Wanjiru took too long, and Achieng is now holding the last one. Wanjiru is told BEFORE she
  // is asked for her PIN.
  test('13. the pay step refuses when the item was taken meanwhile', async () => {
    const { cookie, tenantId } = await signupTestShop('Hold Thirteen');
    const slug = await readShopSlug(tenantId);
    const id = await makeDress(cookie);
    const ids = await sizeIds(slug, id);
    const first = await buy(slug, [{ productId: id, variantId: ids.M, quantity: 1 }]);
    // Wanjiru's hold runs out (we move its time into the past, as if 6 minutes passed)...
    await withLock(tenantId, (db) => db.query(
      "UPDATE stock_reservations SET expires_at = NOW() - INTERVAL '1 minute' WHERE order_id = $1",
      [first.body.data.orderId]));
    // ...and Achieng takes the last dress.
    expect((await buy(slug, [{ productId: id, variantId: ids.M, quantity: 1 }])).status).toBe(201);
    // Now Wanjiru taps Pay.
    const pay = await request(app)
      .post(`/v1/storefront/${slug}/orders/${first.body.data.orderId}/pay`)
      .send({ phone: newPhone() });
    expect(pay.status).toBe(409);
    expect(pay.body.error.code).toBe('out_of_stock');
  });
});
