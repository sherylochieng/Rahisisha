/**
 * FILE: apps/api/tests/isolation/stockBuy.cross-tenant.test.js   (Week 31 Day 2, Stock report tab C "What to buy")
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/isolation/stockBuy.cross-tenant.test.md : the guide for this file.
 *  - apps/api/src/services/stockBuy.service.js : the code under test.
 *  - apps/api/src/routes/reports.routes.js : the route; app.js mounts it behind requireAuth and withTenant.
 *
 * WHY THIS FILE EXISTS: proves one shop can never see another shop's shopping list, and that signed-out visitors get 401.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/stockBuy.cross-tenant.test.js --runInBand
 * WHEN A TEST FAILS: any failure here is a data leak; check the /v1/reports mount in app.js, then that the service uses req.db.
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';
import { asShop } from '../helpers/orderKit.js';

dotenv.config();

let a;
let b;

// WHAT THIS IS: gives a shop a "Secret dress" with 0 left that sold `units` units.
async function soldOut(shop, units) {
  const p = await asShop(shop.tenantId, `INSERT INTO products (tenant_id, name, price_cents, status) VALUES ($1, 'Secret dress', 100000, 'active') RETURNING id`, [shop.tenantId]);
  const v = await asShop(shop.tenantId, `INSERT INTO product_variants (tenant_id, product_id, option1_value, stock) VALUES ($1, $2, 'M', 0) RETURNING id`, [shop.tenantId, p.rows[0].id]);
  await asShop(shop.tenantId, `INSERT INTO inventory_movements (tenant_id, variant_id, type, quantity) VALUES ($1, $2, 'sale', $3)`, [shop.tenantId, v.rows[0].id, -units]);
}

beforeAll(async () => {
  a = await signupTestShop('StockBuyIsoA');
  b = await signupTestShop('StockBuyIsoB');
  await soldOut(a, 40);
  await soldOut(b, 3);
});

// REAL LIFE: a competitor must never learn what you are about to reorder or how fast you sell.
test('1. each shop sees only its own list', async () => {
  const resB = await request(app).get('/v1/reports/stock/buy').set('Cookie', b.cookie);
  expect(resB.body.data.items.map((i) => i.sold)).toEqual([3]);
  const resA = await request(app).get('/v1/reports/stock/buy').set('Cookie', a.cookie);
  expect(resA.body.data.items.map((i) => i.sold)).toEqual([40]);
});

// REAL LIFE: a signed-out visitor gets nothing.
test('2. no cookie gives 401', async () => {
  expect((await request(app).get('/v1/reports/stock/buy')).status).toBe(401);
});
