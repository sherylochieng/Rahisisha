// =============================================================================
// FILE: apps/api/tests/stock.adjust.routes.test.js   (Week 30 Day 5, Batch C1c: Reduce stock and Count stock)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/stock.adjust.routes.test.md
//   Tests:    apps/api/src/routes/stock.routes.js (the two new addresses), apps/api/src/controllers/stock.controller.js (postReduceStock, postRecountStock),
//             apps/api/src/services/stockMovements.service.js (reduceStock, recountStock)
//   Helpers:  apps/api/tests/helpers/stockPageKit.js (makeShopProduct, historyOf), apps/api/tests/helpers/categoryKit.js (signupTestShop)
//   Siblings: apps/api/tests/stock.routes.test.js (Add stock), apps/api/tests/isolation/stock.adjust.cross-tenant.test.js (two shops),
//             apps/api/tests/stockReasons.test.js (the reason words match the database)
//   Needs:    migration 042 applied to the test database (sql/migrations/042_stock_reduce_and_count.sql, also in sql/SCHEMA.sql)
//
// WHY THIS FILE EXISTS: proves Reduce stock and Count stock against the real database: the numbers, the history lines with their reason,
//   and every safety limit (never below zero, bad bodies, unknown sizes, two taps at once).
// WHY IMPORTANT / DANGER: these two change real stock. A hole means a wrong number on the shelf and in the shop window, or a history that lies.
// SYSTEM DESIGN: test layer. test -> supertest -> app -> /v1/stock -> controller -> services -> Postgres (RLS).
// WHERE USED: cd apps/api && npm test -- stock.adjust      Expect: 9 passed.
// HOW TO USE: each test reads like a sentence; REAL LIFE above it says who is hurt if it fails.
// REUSE IN FUTURE PROJECTS: a pharmacy or school shop: build items through the real API, change them, then read the history lines.
// WHEN SOMETHING GOES WRONG
//   - Everything fails with 'column reason does not exist': migration 042 is not applied to this database.
//   - Test 3 fails: Reduce can go below zero or no longer says how many you have.
//   - Test 6 fails: a count equal to the page's number now writes an empty line, or a count no longer sets the total.
//   - Test 9 fails: two taps at once can push the stock below zero (the UPDATE is no longer atomic).
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { makeShopProduct, historyOf } from './helpers/stockPageKit.js';

dotenv.config();

let cookie;

// WHAT THIS IS: the two new addresses, called like the browser does.
const reduce = (variantId, body) => request(app).post(`/v1/stock/variants/${variantId}/reduce`).set('Cookie', cookie).send(body);
const recount = (variantId, body) => request(app).post(`/v1/stock/variants/${variantId}/recount`).set('Cookie', cookie).send(body);
// WHAT THIS IS: the stock number as the product form's sizes table sees it (the same number the shop window uses).
const stockOf = async (product) => {
  const res = await request(app).get(`/v1/products/${product.productId}/variants`).set('Cookie', cookie);
  return res.body.data.variants[0].stock;
};

beforeAll(async () => {
  ({ cookie } = await signupTestShop('StockAdjust'));
});

describe('Reduce stock and Count stock', () => {
  // REAL LIFE: nobody can reduce or count without being logged in.
  test('1. no login is refused (401) on both addresses', async () => {
    const ghost = '00000000-0000-4000-8000-000000000000';
    expect((await request(app).post(`/v1/stock/variants/${ghost}/reduce`).send({ quantity: 1, reason: 'lost' })).status).toBe(401);
    expect((await request(app).post(`/v1/stock/variants/${ghost}/recount`).send({ quantity: 1 })).status).toBe(401);
  });

  // REAL LIFE: a strap broke while packing: stock 5 becomes 4 and the book says why.
  test('2. Reduce takes the number out and writes a history line with the reason, the note and the total after', async () => {
    const bag = await makeShopProduct(cookie, 'Handbag', [{ label: null, stock: 5 }]);
    const res = await reduce(bag.variants[0].id, { quantity: 1, reason: 'damaged', note: '  Strap broke while packing  ' });
    expect(res.status).toBe(201);
    expect(res.body.data.stock).toBe(4);
    expect(res.body.data.movement).toMatchObject({ type: 'adjustment', quantity: -1, reason: 'damaged', note: 'Strap broke while packing', stock_after: 4 });
    expect(await stockOf(bag)).toBe(4);

    const history = await historyOf(cookie, bag.productId);
    expect(history.body.data.items[0]).toMatchObject({ type: 'adjustment', quantity: -1, reason: 'damaged', stockAfter: 4, note: 'Strap broke while packing' });
  });

  // REAL LIFE: the owner types 99 but only has 2: she is told how many she has, and nothing changes (never a negative stock).
  test('3. Reduce more than you have is refused (409 too_few) and the stock is unchanged', async () => {
    const shoes = await makeShopProduct(cookie, 'Sandals', [{ label: null, stock: 2 }]);
    const res = await reduce(shoes.variants[0].id, { quantity: 3, reason: 'lost' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('too_few');
    expect(res.body.error.message).toBe('You only have 2, so you cannot reduce by 3');
    expect(await stockOf(shoes)).toBe(2);
    const exact = await reduce(shoes.variants[0].id, { quantity: 2, reason: 'lost' });
    expect(exact.status).toBe(201);
    expect(await stockOf(shoes)).toBe(0);
  });

  // REAL LIFE: a typo, a made-up reason or an extra field must never reach the stock number.
  test('4. a bad Reduce or Count body is refused (400) and stock does not change', async () => {
    const belt = await makeShopProduct(cookie, 'Leather belt', [{ label: null, stock: 5 }]);
    const id = belt.variants[0].id;
    for (const body of [
      {}, { quantity: 1 }, { reason: 'lost' }, { quantity: 0, reason: 'lost' }, { quantity: -1, reason: 'lost' },
      { quantity: 1.5, reason: 'lost' }, { quantity: '1', reason: 'lost' }, { quantity: 1, reason: 'stolen' },
      { quantity: 1, reason: 'stock_count' }, { quantity: 1, reason: 'lost', price: 5 }, { quantity: 100001, reason: 'lost' },
      { quantity: 1, reason: 'lost', note: 'x'.repeat(201) },
    ]) {
      const res = await reduce(id, body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('validation');
    }
    for (const body of [{}, { quantity: -1 }, { quantity: 2.5 }, { quantity: '3' }, { quantity: 100001 }, { quantity: 1, reason: 'lost' }, { quantity: 1, note: 'x'.repeat(201) }]) {
      const res = await recount(id, body);
      expect(res.status).toBe(400);
    }
    expect(await stockOf(belt)).toBe(5);
  });

  // REAL LIFE: a wrong or malformed size id is "not found", never a server error.
  test('5. an unknown or malformed size gives 404 on both addresses', async () => {
    const ghost = '00000000-0000-4000-8000-000000000000';
    expect((await reduce(ghost, { quantity: 1, reason: 'lost' })).status).toBe(404);
    expect((await reduce('not-an-id', { quantity: 1, reason: 'lost' })).status).toBe(404);
    expect((await recount(ghost, { quantity: 1 })).status).toBe(404);
    expect((await recount('not-an-id', { quantity: 1 })).status).toBe(404);
  });

  // REAL LIFE: the page says 12, the shelf shows 9: Count sets the total to 9 and the book says -3, Counted 9, had 12.
  test('6. Count sets the total, writes the difference, and a count equal to the page writes nothing', async () => {
    const dress = await makeShopProduct(cookie, 'Maxi dress', [{ label: null, stock: 12 }]);
    const id = dress.variants[0].id;

    const down = await recount(id, { quantity: 9, note: 'Friday evening' });
    expect(down.status).toBe(201);
    expect(down.body.data).toMatchObject({ stock: 9, before: 12, difference: -3 });
    expect(down.body.data.movement).toMatchObject({ type: 'adjustment', quantity: -3, reason: 'stock_count', stock_after: 9, note: 'Friday evening' });
    expect(await stockOf(dress)).toBe(9);

    const up = await recount(id, { quantity: 11 });
    expect(up.body.data).toMatchObject({ stock: 11, before: 9, difference: 2 });

    const same = await recount(id, { quantity: 11 });
    expect(same.status).toBe(201);
    expect(same.body.data).toMatchObject({ stock: 11, difference: 0, movement: null });

    const zero = await recount(id, { quantity: 0 });
    expect(zero.body.data).toMatchObject({ stock: 0, difference: -11 });
    expect(await stockOf(dress)).toBe(0);

    const history = await historyOf(cookie, dress.productId);
    const counted = history.body.data.items.filter((i) => i.reason === 'stock_count');
    expect(counted.map((i) => i.quantity)).toEqual([-11, 2, -3]); // newest first; the equal count wrote no line
  });

  // REAL LIFE: the Recent changes bar and the History panel must be able to say Reduced: Damaged and Counted 9, had 12.
  test('7. the recent changes and the history carry the reason and the total after', async () => {
    const hat = await makeShopProduct(cookie, 'Straw hat', [{ label: null, stock: 8 }]);
    await reduce(hat.variants[0].id, { quantity: 2, reason: 'returned_to_supplier' });
    const recent = await request(app).get('/v1/stock/recent?limit=1').set('Cookie', cookie);
    expect(recent.body.data.items[0]).toMatchObject({ productName: 'Straw hat', quantity: -2, reason: 'returned_to_supplier', stockAfter: 6 });
  });

  // REAL LIFE: the first count of a Not counted product records why, so the page can tag it First count.
  test('8. the first count and Add stock now record the total after (and the first count its reason)', async () => {
    const created = await request(app).post('/v1/products').set('Cookie', cookie).send({ name: 'Cooking oil', priceCents: 32000 });
    const productId = created.body.data.id;
    const first = await request(app).post(`/v1/stock/products/${productId}/count`).set('Cookie', cookie).send({ quantity: 12 });
    expect(first.status).toBe(201);
    const history = await historyOf(cookie, productId);
    expect(history.body.data.items[0]).toMatchObject({ type: 'adjustment', quantity: 12, reason: 'first_count', stockAfter: 12 });

    const add = await request(app).post(`/v1/stock/variants/${first.body.data.variantId}/add`).set('Cookie', cookie).send({ quantity: 3 });
    expect(add.body.data.movement).toMatchObject({ type: 'import', quantity: 3, stock_after: 15 });
  });

  // REAL LIFE: two Reduce taps at once on 10 items: 8 + 8 is more than 10, so exactly one may win and the number never goes below zero.
  test('9. two Reduce taps at once can never push the stock below zero', async () => {
    const mugs = await makeShopProduct(cookie, 'Enamel mugs', [{ label: null, stock: 10 }]);
    const id = mugs.variants[0].id;
    const [a, b] = await Promise.all([reduce(id, { quantity: 8, reason: 'lost' }), reduce(id, { quantity: 8, reason: 'lost' })]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
    expect(await stockOf(mugs)).toBe(2);
  });
});
