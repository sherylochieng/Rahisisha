// =============================================================================
// FILE: apps/api/tests/isolation/stock.adjust.cross-tenant.test.js   (Week 30 Day 5, Batch C1c)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/isolation/stock.adjust.cross-tenant.test.md
//   Tests:    apps/api/src/routes/stock.routes.js (Reduce, Count), apps/api/src/services/stockMovements.service.js
//   Helpers:  apps/api/tests/helpers/stockPageKit.js, apps/api/tests/helpers/categoryKit.js (signupTestShop)
//   Siblings: apps/api/tests/isolation/stock.cross-tenant.test.js (the same proof for Add stock and the list)
//
// WHY THIS FILE EXISTS: proves one shop can never reduce or count another shop's stock, even with the right size id.
// WHY IMPORTANT / DANGER: Reduce and Count change numbers. If row level security or req.db were skipped, a stranger could zero your shelf.
// SYSTEM DESIGN: test layer. Two real shops, two real logins, the real database with row level security.
// WHERE USED: cd apps/api && npm test -- stock.adjust.cross      (also runs in the pre-push isolation set)   Expect: 3 passed.
// HOW TO USE: shop A makes a product; shop B tries every new address with A's ids; A's number and history must not move.
// REUSE IN FUTURE PROJECTS: for any new write endpoint, add the same "other shop, right id, must get 404" test.
// WHEN SOMETHING GOES WRONG: a test here failing is URGENT: it means one shop can change another shop's stock. Stop and fix before any push.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';
import { makeShopProduct, historyOf } from '../helpers/stockPageKit.js';

dotenv.config();

let shopA;
let shopB;
let aProduct;

beforeAll(async () => {
  shopA = await signupTestShop('IsoAdjA');
  shopB = await signupTestShop('IsoAdjB');
  aProduct = await makeShopProduct(shopA.cookie, 'Secret kanga', [{ label: null, stock: 6 }]);
});

// WHAT THIS IS: shop A's size number, as shop A sees it.
const aStock = async () => {
  const res = await request(app).get(`/v1/products/${aProduct.productId}/variants`).set('Cookie', shopA.cookie);
  return res.body.data.variants[0].stock;
};

describe('Reduce and Count are private to each shop', () => {
  // REAL LIFE: shop B must not be able to reduce shop A's stock, and A's number must stay 6.
  test('1. shop B can not reduce shop A size (404) and A is unchanged', async () => {
    const res = await request(app)
      .post(`/v1/stock/variants/${aProduct.variants[0].id}/reduce`)
      .set('Cookie', shopB.cookie)
      .send({ quantity: 6, reason: 'lost' });
    expect(res.status).toBe(404);
    expect(await aStock()).toBe(6);
  });

  // REAL LIFE: shop B must not be able to "count" shop A's shelf to zero.
  test('2. shop B can not count shop A size (404) and A is unchanged', async () => {
    const res = await request(app)
      .post(`/v1/stock/variants/${aProduct.variants[0].id}/recount`)
      .set('Cookie', shopB.cookie)
      .send({ quantity: 0 });
    expect(res.status).toBe(404);
    expect(await aStock()).toBe(6);
  });

  // REAL LIFE: after B's attempts A's history has no stray lines, and B's recent changes show nothing of A's.
  test('3. no stray history line is written and B recent changes never show A', async () => {
    const history = await historyOf(shopA.cookie, aProduct.productId);
    expect(history.body.data.items.every((i) => i.reason === null)).toBe(true);
    const recent = await request(app).get('/v1/stock/recent?limit=20').set('Cookie', shopB.cookie);
    expect(recent.body.data.items.map((i) => i.productName)).not.toContain('Secret kanga');
  });
});
