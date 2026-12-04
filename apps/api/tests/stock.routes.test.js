// =============================================================================
// FILE: apps/api/tests/stock.routes.test.js   (Week 30 Day 5, Batch C1: the Stock page)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/stock.routes.test.md
//   Tests:    apps/api/src/routes/stock.routes.js, apps/api/src/controllers/stock.controller.js,
//             apps/api/src/services/stockList.service.js, apps/api/src/services/stockMovements.service.js
//   Helpers:  apps/api/tests/helpers/stockPageKit.js (makeShopProduct, historyOf), apps/api/tests/helpers/categoryKit.js (signupTestShop),
//             apps/api/tests/helpers/orderKit.js (asShop)
//   Siblings: apps/api/tests/variants.movements.test.js, apps/api/tests/isolation/stock.cross-tenant.test.js,
//             apps/api/tests/stockList.service.test.js (the pure rules)
//
// WHY THIS FILE EXISTS: proves the Stock page's three endpoints against the real database: the list and its pills, Add stock
//   (including its safety limits) and the history.
// WHY IMPORTANT / DANGER: Add stock changes real stock. A hole here means wrong stock numbers on the shelf and in the shop window.
// SYSTEM DESIGN: test layer. test -> supertest -> app -> /v1/stock -> controller -> services -> Postgres (RLS).
// WHERE USED: cd apps/api && npm test -- stock.routes      Expect: 10 passed.
// HOW TO USE: each test reads like a sentence; REAL LIFE above it says who is hurt if it fails.
// REUSE IN FUTURE PROJECTS: build the items through the real API, then check the list, the change and the history.
// WHEN SOMETHING GOES WRONG
//   - Test 4 fails: Add stock no longer writes its history line, or no longer adds.
//   - Test 8 fails: the 100,000 limit is not enforced (or the database CHECK fired as a 500).
//   - Test 9 fails: the stale guard is gone; an old product form could wipe newly added stock.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   beforeAll = one shop with three products: a dress with two sizes, a handbag with 2, a belt with 0.
//   list/add/history = small helpers for the three addresses.

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { asShop } from './helpers/orderKit.js';
import { makeShopProduct, historyOf } from './helpers/stockPageKit.js';

dotenv.config();

let cookie;
let tenantId;
let dress;
let bag;
let belt;

// list(query): GET /v1/stock as the owner. query like 'filter=low'.
const list = (query = '') => request(app).get(`/v1/stock${query ? `?${query}` : ''}`).set('Cookie', cookie);
// add(variantId, body): POST Add stock as the owner.
const add = (variantId, body) => request(app).post(`/v1/stock/variants/${variantId}/add`).set('Cookie', cookie).send(body);
// names(res): the product names in a list answer.
const names = (res) => res.body.data.items.map((p) => p.name);

beforeAll(async () => {
  ({ cookie, tenantId } = await signupTestShop('StockPage'));
  dress = await makeShopProduct(cookie, 'Kitenge dress', [{ label: 'M', stock: 3 }, { label: 'L', stock: 5 }]);
  bag = await makeShopProduct(cookie, 'Handbag', [{ label: null, stock: 2 }]);
  belt = await makeShopProduct(cookie, 'Leather belt', [{ label: null, stock: 0 }]);
});

describe('the Stock page endpoints', () => {
  // REAL LIFE: money and stock are private; no login means no answer on any of the three addresses.
  test('1. no login is refused (401) on all three addresses', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    expect((await request(app).get('/v1/stock')).status).toBe(401);
    expect((await request(app).post(`/v1/stock/variants/${id}/add`).send({ quantity: 1 })).status).toBe(401);
    expect((await request(app).get(`/v1/stock/products/${id}/history`)).status).toBe(401);
  });

  // REAL LIFE: the Stock page shows each product with its sizes and a total (dress: M 3 + L 5 = 8).
  test('2. the list shows each product with its sizes and total', async () => {
    const res = await list();
    expect(res.status).toBe(200);
    const d = res.body.data.items.find((p) => p.name === 'Kitenge dress');
    expect(d.total).toBe(8);
    expect(d.variants.map((v) => [v.label, v.stock])).toEqual([['M', 3], ['L', 5]]);
    expect(res.body.data.counts.all).toBeGreaterThanOrEqual(3);
  });

  // REAL LIFE: Running low shows the handbag (2); Sold out shows the belt (0); the dress (8) is in neither.
  test('3. the pills filter the list, and a bad pill or a long search is handled', async () => {
    expect(names(await list('filter=low'))).toEqual(expect.arrayContaining(['Handbag']));
    expect(names(await list('filter=low'))).not.toContain('Kitenge dress');
    expect(names(await list('filter=out'))).toEqual(expect.arrayContaining(['Leather belt']));
    expect(names(await list('q=dress'))).toEqual(['Kitenge dress']);
    const bad = await list('filter=everything');
    expect(bad.status).toBe(400);
    expect(bad.body.error.details.filter).toBeDefined();
    expect((await list(`q=${'a'.repeat(101)}`)).status).toBe(400);
  });

  // REAL LIFE: 10 handbags arrive. Stock goes 2 -> 12, a history line says so, and the Products side agrees.
  test('4. Add stock adds the number, writes a history line, and the sizes table agrees', async () => {
    const variantId = bag.variants[0].id;
    const res = await add(variantId, { quantity: 10, note: '  From Gikomba  ' });
    expect(res.status).toBe(201);
    expect(res.body.data.stock).toBe(12);
    expect(res.body.data.movement).toMatchObject({ type: 'import', quantity: 10, note: 'From Gikomba' });

    const table = await request(app).get(`/v1/products/${bag.productId}/variants`).set('Cookie', cookie);
    expect(table.body.data.variants[0].stock).toBe(12);

    const history = await historyOf(cookie, bag.productId);
    expect(history.status).toBe(200);
    expect(history.body.data.product.name).toBe('Handbag');
    // newest first: the Add stock line is on top; the starting stock line (from the product form) is below it
    expect(history.body.data.items[0]).toMatchObject({ type: 'import', quantity: 10, note: 'From Gikomba' });
    expect(history.body.data.items[1]).toMatchObject({ type: 'adjustment', quantity: 2 });
  });

  // REAL LIFE: a typo such as 0, -5, 2.5, "ten", or a made-up box must never reach the stock number.
  test('5. a bad quantity or an unknown box is refused (400) and stock does not change', async () => {
    const variantId = belt.variants[0].id;
    for (const body of [{ quantity: 0 }, { quantity: -5 }, { quantity: 2.5 }, { quantity: '10' }, {}, { quantity: 1, price: 5 }, { quantity: 100001 }]) {
      const res = await add(variantId, body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('validation');
    }
    const note = await add(variantId, { quantity: 1, note: 'x'.repeat(201) });
    expect(note.status).toBe(400);
    expect(note.body.error.details.note).toBeDefined();
    const table = await request(app).get(`/v1/products/${belt.productId}/variants`).set('Cookie', cookie);
    expect(table.body.data.variants[0].stock).toBe(0);
  });

  // REAL LIFE: a wrong or malformed size id is "not found", never a server error.
  test('6. an unknown or malformed size or product gives 404', async () => {
    const ghost = '00000000-0000-4000-8000-000000000000';
    expect((await add(ghost, { quantity: 1 })).status).toBe(404);
    expect((await add('not-an-id', { quantity: 1 })).status).toBe(404);
    expect((await historyOf(cookie, ghost)).status).toBe(404);
    expect((await historyOf(cookie, 'not-an-id')).status).toBe(404);
  });

  // REAL LIFE: a sale written by checkout shows in the same history, with its order, so "why is it 3?" has an answer.
  test('7. a sale line from checkout appears in the history with its order id', async () => {
    const orderId = '11111111-1111-4111-8111-111111111111';
    await asShop(
      tenantId,
      `INSERT INTO inventory_movements (tenant_id, variant_id, type, quantity, reference_id, note)
       VALUES ($1, $2, 'sale', -1, $3, 'sold by checkout')`,
      [tenantId, dress.variants[0].id, orderId]
    );
    const history = await historyOf(cookie, dress.productId);
    const sale = history.body.data.items.find((i) => i.type === 'sale');
    expect(sale).toMatchObject({ quantity: -1, orderId, sizeLabel: 'M' });
  });

  // REAL LIFE: a shelf can not hold more than 100,000; the answer is a clear 409, not a database error.
  test('8. Add stock past 100,000 is refused with too_much and stock is unchanged', async () => {
    const full = await makeShopProduct(cookie, 'Bulk socks', [{ label: null, stock: 99999 }]);
    const res = await add(full.variants[0].id, { quantity: 5 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('too_much');
    const table = await request(app).get(`/v1/products/${full.productId}/variants`).set('Cookie', cookie);
    expect(table.body.data.variants[0].stock).toBe(99999);
  });

  // REAL LIFE: the owner left the product form open, then stock arrived. Saving the old form must be refused, not wipe the new stock.
  test('9. a product form opened before Add stock is refused (409 stale) when saved', async () => {
    const shoes = await makeShopProduct(cookie, 'Canvas shoes', [{ label: 'M', stock: 4 }]);
    const old = shoes.variants[0];
    expect((await add(old.id, { quantity: 6 })).status).toBe(201);
    const stale = await request(app)
      .put(`/v1/products/${shoes.productId}/variants`)
      .set('Cookie', cookie)
      .send({
        option1Name: 'Size',
        variants: [{ id: old.id, updatedAt: old.updated_at, option1Value: 'M', stock: 4 }],
      });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('stale');
    const table = await request(app).get(`/v1/products/${shoes.productId}/variants`).set('Cookie', cookie);
    expect(table.body.data.variants[0].stock).toBe(10);
  });

  // REAL LIFE: two helpers add stock at the same moment; both counts must land (4 + 3 + 2 = 9), none lost.
  test('10. two Add stock taps at once both count', async () => {
    const mugs = await makeShopProduct(cookie, 'Enamel mugs', [{ label: null, stock: 4 }]);
    const id = mugs.variants[0].id;
    const [a, b] = await Promise.all([add(id, { quantity: 3 }), add(id, { quantity: 2 })]);
    expect([a.status, b.status]).toEqual([201, 201]);
    const table = await request(app).get(`/v1/products/${mugs.productId}/variants`).set('Cookie', cookie);
    expect(table.body.data.variants[0].stock).toBe(9);
  });
});
