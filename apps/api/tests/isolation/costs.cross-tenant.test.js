/**
 * FILE: apps/api/tests/isolation/costs.cross-tenant.test.js   (Week 31 Day 2, "Add costs" quick list)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/isolation/costs.cross-tenant.test.md : the guide for this file.
 *  - apps/api/src/services/costs.service.js, routes/costs.routes.js : the code under test.
 *  - apps/api/tests/helpers/orderKit.js, categoryKit.js : makeOrder, asShop, signupTestShop.
 *
 * WHY THIS FILE EXISTS: proves shop B can neither see nor change shop A's costs, and that signed-out callers get 401.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/costs.cross-tenant.test.js --runInBand
 * WHEN A TEST FAILS: a failure here is URGENT (data leak). Check the /v1/costs mount line in app.js and that req.db is used.
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';
import { makeOrder, asShop } from '../helpers/orderKit.js';

dotenv.config();

let a;
let b;

beforeAll(async () => {
  a = await signupTestShop('CostsIsoA');
  b = await signupTestShop('CostsIsoB');
  await makeOrder(a.tenantId, { status: 'delivered', items: [{ name: 'Secret dress', price: 100000, qty: 1 }] });
  await makeOrder(b.tenantId, { status: 'delivered', items: [{ name: 'Secret dress', price: 100000, qty: 1 }] });
});

// REAL LIFE: a competitor shop must never see which of your products are missing costs.
test('1. shop B sees only its own list', async () => {
  const res = await request(app).get('/v1/costs').set('Cookie', b.cookie);
  expect(res.body.data.items).toHaveLength(1);
  expect(res.body.data.items[0].units).toBe(1);
});

// REAL LIFE: shop B saving a cost for the SAME product name must not touch shop A's sales.
test('2. shop B saving with backfill changes only shop B lines', async () => {
  const res = await request(app).post('/v1/costs').set('Cookie', b.cookie).send({ items: [{ name: 'Secret dress', costCents: 5000 }], backfill: true });
  expect(res.body.data.results[0].linesFilled).toBe(1);
  const aLines = await asShop(a.tenantId, `SELECT cost_cents FROM order_items WHERE product_name = 'Secret dress'`);
  expect(aLines.rows.map((r) => r.cost_cents)).toEqual([null]);
});

// REAL LIFE: a signed-out visitor must get nothing.
test('3. no cookie gives 401 on both endpoints', async () => {
  expect((await request(app).get('/v1/costs')).status).toBe(401);
  expect((await request(app).post('/v1/costs').send({ items: [{ name: 'A', costCents: 1 }] })).status).toBe(401);
});
