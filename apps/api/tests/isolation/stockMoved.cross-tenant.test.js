/**
 * FILE: apps/api/tests/isolation/stockMoved.cross-tenant.test.js   (Week 31 Day 2, Stock report tab B)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/isolation/stockMoved.cross-tenant.test.md : the guide for this file.
 *  - apps/api/src/services/stockMoved.service.js, routes/reports.routes.js : the code under test.
 *  - apps/api/tests/helpers/orderKit.js, categoryKit.js : asShop, signupTestShop.
 *
 * WHY THIS FILE EXISTS: proves shop B never sees shop A's stock book, and signed-out callers get 401.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/stockMoved.cross-tenant.test.js --runInBand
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

async function sold(shop, units) {
  const p = await asShop(shop.tenantId, `INSERT INTO products (tenant_id, name, price_cents, status) VALUES ($1, 'Secret dress', 100000, 'active') RETURNING id`, [shop.tenantId]);
  const v = await asShop(shop.tenantId, `INSERT INTO product_variants (tenant_id, product_id, option1_value, stock) VALUES ($1, $2, 'M', 50) RETURNING id`, [shop.tenantId, p.rows[0].id]);
  await asShop(shop.tenantId, `INSERT INTO inventory_movements (tenant_id, variant_id, type, quantity) VALUES ($1, $2, 'sale', $3)`, [shop.tenantId, v.rows[0].id, -units]);
}

beforeAll(async () => {
  a = await signupTestShop('StockMovedIsoA');
  b = await signupTestShop('StockMovedIsoB');
  await sold(a, 40);
  await sold(b, 3);
});

// REAL LIFE: a competitor must never learn how much you sell.
test('1. each shop sees only its own movements', async () => {
  const resB = await request(app).get('/v1/reports/stock/moved').set('Cookie', b.cookie);
  expect(resB.body.data.totals.sold).toBe(3);
  const resA = await request(app).get('/v1/reports/stock/moved').set('Cookie', a.cookie);
  expect(resA.body.data.totals.sold).toBe(40);
});

// REAL LIFE: a signed-out visitor gets nothing.
test('2. no cookie gives 401', async () => {
  expect((await request(app).get('/v1/reports/stock/moved')).status).toBe(401);
});
