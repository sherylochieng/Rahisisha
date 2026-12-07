/**
 * FILE: apps/api/tests/isolation/stockValue.cross-tenant.test.js   (Week 31 Day 2, Stock report tab A)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/isolation/stockValue.cross-tenant.test.md : the guide for this file.
 *  - apps/api/src/services/stockValue.service.js, routes/reports.routes.js : the code under test.
 *  - apps/api/tests/helpers/orderKit.js, categoryKit.js : asShop, signupTestShop.
 *
 * WHY THIS FILE EXISTS: proves shop B never sees shop A's stock or costs, and signed-out callers get 401.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/stockValue.cross-tenant.test.js --runInBand
 * WHEN A TEST FAILS: URGENT (data leak). Check the /v1/reports mount line in app.js and that req.db is used.
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';
import { asShop } from '../helpers/orderKit.js';

dotenv.config();

let a;
let b;

async function stockOne(shop, units) {
  const p = await asShop(shop.tenantId, `INSERT INTO products (tenant_id, name, price_cents, status) VALUES ($1, 'Secret dress', 100000, 'active') RETURNING id`, [shop.tenantId]);
  await asShop(shop.tenantId, `INSERT INTO product_variants (tenant_id, product_id, option1_value, stock, cost_cents) VALUES ($1, $2, 'M', $3, 50000)`, [shop.tenantId, p.rows[0].id, units]);
}

beforeAll(async () => {
  a = await signupTestShop('StockValueIsoA');
  b = await signupTestShop('StockValueIsoB');
  await stockOne(a, 100);
  await stockOne(b, 3);
});

// REAL LIFE: a competitor must never learn how much stock you hold.
test('1. each shop sees only its own stock and money', async () => {
  const resB = await request(app).get('/v1/reports/stock/value').set('Cookie', b.cookie);
  expect(resB.body.data.totals.units).toBe(3);
  expect(resB.body.data.totals.costValueCents).toBe(150000);
  const resA = await request(app).get('/v1/reports/stock/value').set('Cookie', a.cookie);
  expect(resA.body.data.totals.units).toBe(100);
});

// REAL LIFE: a signed-out visitor gets nothing.
test('2. no cookie gives 401', async () => {
  expect((await request(app).get('/v1/reports/stock/value')).status).toBe(401);
});
