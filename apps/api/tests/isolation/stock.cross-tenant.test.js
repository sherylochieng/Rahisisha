// =============================================================================
// FILE: apps/api/tests/isolation/stock.cross-tenant.test.js   (Week 30 Day 5, Batch C1: two shops)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/isolation/stock.cross-tenant.test.md
//   Tests:    apps/api/src/services/stockList.service.js, apps/api/src/services/stockMovements.service.js, apps/api/src/controllers/stock.controller.js
//   Helpers:  apps/api/tests/helpers/stockPageKit.js, apps/api/tests/helpers/categoryKit.js
//   Siblings: apps/api/tests/isolation/sales.cross-tenant.test.js
//
// WHY THIS FILE EXISTS: stock and its history are private to a shop. This proves shop B can not see shop A's products or history,
//   can not add stock to shop A's sizes, and that shop A is not harmed by shop B existing.
// WHY IMPORTANT / DANGER: if any query skipped row level security, one shop could read or change another shop's stock.
// WHERE USED: cd apps/api && npm test -- stock.cross-tenant      Expect: 7 passed (4 from Batch C1, 3 added in Batch C1b).
// WHEN SOMETHING GOES WRONG: a name or number from shop A appears for shop B, or a POST by B changes A's stock = a query used a
//   connection other than req.db, or a table lost its tenant_isolation policy. Fix that first; do not touch the test.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';
import { makeShopProduct, makeBareProduct, historyOf } from '../helpers/stockPageKit.js';

dotenv.config();

let shopA;
let shopB;
let aProduct;

beforeAll(async () => {
  shopA = await signupTestShop('IsoStockA');
  shopB = await signupTestShop('IsoStockB');
  aProduct = await makeShopProduct(shopA.cookie, 'Secret kanga', [{ label: null, stock: 6 }]);
});

describe('stock is private to each shop', () => {
  // REAL LIFE: shop B opens the Stock page and must not see Amina's products.
  test('1. shop B list never shows shop A products', async () => {
    const res = await request(app).get('/v1/stock').set('Cookie', shopB.cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.items.map((p) => p.name)).not.toContain('Secret kanga');
  });

  // REAL LIFE: shop B must not be able to read shop A's history by guessing the product id.
  test('2. shop B can not read shop A history (404)', async () => {
    const res = await historyOf(shopB.cookie, aProduct.productId);
    expect(res.status).toBe(404);
  });

  // REAL LIFE: shop B must not be able to add stock to shop A's size, and A's number must stay 6.
  test('3. shop B can not add stock to shop A size (404) and A is unchanged', async () => {
    const res = await request(app)
      .post(`/v1/stock/variants/${aProduct.variants[0].id}/add`)
      .set('Cookie', shopB.cookie)
      .send({ quantity: 50 });
    expect(res.status).toBe(404);
    const table = await request(app).get(`/v1/products/${aProduct.productId}/variants`).set('Cookie', shopA.cookie);
    expect(table.body.data.variants[0].stock).toBe(6);
  });

  // REAL LIFE: shop A still sees and can use its own product (the lock is not a wall around the owner).
  test('4. shop A still sees and can add stock to its own product', async () => {
    const list = await request(app).get('/v1/stock').set('Cookie', shopA.cookie);
    expect(list.body.data.items.map((p) => p.name)).toContain('Secret kanga');
    const add = await request(app)
      .post(`/v1/stock/variants/${aProduct.variants[0].id}/add`)
      .set('Cookie', shopA.cookie)
      .send({ quantity: 4 });
    expect(add.status).toBe(201);
    expect(add.body.data.stock).toBe(10);
  });

  // REAL LIFE (Batch C1b): shop B must not be able to start a stock count on shop A's never-counted product.
  test('5. shop B can not count shop A product (404) and A is still not counted', async () => {
    const bare = await makeBareProduct(shopA.cookie, 'Secret uncounted oil');
    const res = await request(app).post(`/v1/stock/products/${bare}/count`).set('Cookie', shopB.cookie).send({ quantity: 50 });
    expect(res.status).toBe(404);
    const mine = await request(app).get('/v1/stock?q=secret uncounted').set('Cookie', shopA.cookie);
    expect(mine.body.data.items[0]).toMatchObject({ name: 'Secret uncounted oil', stockLabel: 'not_counted' });
  });

  // REAL LIFE (Batch C1b): shop B's Recent changes strip must never show shop A's lines or product names.
  test('6. shop B recent changes never show shop A lines', async () => {
    await request(app).post(`/v1/stock/variants/${aProduct.variants[0].id}/add`).set('Cookie', shopA.cookie).send({ quantity: 1, note: 'A only' });
    const res = await request(app).get('/v1/stock/recent?limit=20').set('Cookie', shopB.cookie);
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body.data.items)).not.toContain('Secret kanga');
    expect(JSON.stringify(res.body.data.items)).not.toContain('A only');
  });

  // REAL LIFE (Batch C1b): shop B's category numbers and counts must only count shop B's own products.
  test('7. shop B pill numbers and category counts ignore shop A products', async () => {
    const before = await request(app).get('/v1/stock').set('Cookie', shopB.cookie);
    await makeBareProduct(shopA.cookie, 'Another A secret');
    const after = await request(app).get('/v1/stock').set('Cookie', shopB.cookie);
    expect(after.body.data.counts).toEqual(before.body.data.counts);
    expect(after.body.data.total).toBe(before.body.data.total);
  });
});
