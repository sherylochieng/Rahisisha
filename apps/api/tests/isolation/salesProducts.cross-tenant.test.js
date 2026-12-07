/**
 * FILE: apps/api/tests/isolation/salesProducts.cross-tenant.test.js   (Week 31 Day 1, Sales page)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/isolation/salesProducts.cross-tenant.test.md : the guide for this file.
 *  - apps/api/src/services/salesProducts.service.js, orderLineSql.js : the queries that must stay inside one shop.
 *  - apps/api/tests/helpers/orderKit.js, categoryKit.js : makeOrder, asShop, signupTestShop.
 *
 * WHY THIS FILE EXISTS: one shop must never see another shop's products, sales or profit through the table, the search, All time or the Profit tile.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/salesProducts.cross-tenant.test.js --runInBand
 * WHEN A TEST FAILS: URGENT. A new query lost its tenant scope. Check the route is behind withTenant and the service uses req.db.
 */

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';
import { makeOrder } from '../helpers/orderKit.js';

dotenv.config();

let shopA;
let shopB;

beforeAll(async () => {
  shopA = await signupTestShop('IsoSalesA');
  shopB = await signupTestShop('IsoSalesB');
  await makeOrder(shopA.tenantId, { status: 'delivered', items: [{ name: 'Secret kanga', price: 300000, qty: 2 }] });
  await makeOrder(shopB.tenantId, { status: 'delivered', items: [{ name: 'Plain mug', price: 10000, qty: 1 }] });
}, 60000);

const get = (path, shop) => request(app).get(path).set('Cookie', shop.cookie);

describe('Sales isolation', () => {
  // REAL LIFE: Mary in shop B must not see shop A's best product or money.
  test('1. each shop sees only its own products in the table', async () => {
    const a = await get('/v1/sales/products?period=all', shopA);
    const b = await get('/v1/sales/products?period=all', shopB);
    expect(a.body.data.items.map((i) => i.name)).toEqual(['Secret kanga']);
    expect(b.body.data.items.map((i) => i.name)).toEqual(['Plain mug']);
  });

  // REAL LIFE: searching for a competitor's product name finds nothing.
  test('2. shop B searching for shop A product words finds nothing, and its menu is its own', async () => {
    const res = await get('/v1/sales/products?period=all&q=kanga', shopB);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.list.total).toBe(0);
    expect(res.body.data.categories.map((c) => c.count)).toEqual([1]);
  });

  // REAL LIFE: All time totals and profit must be this shop's only.
  test('3. All time totals on /v1/sales are per shop', async () => {
    const a = await get('/v1/sales?period=all', shopA);
    const b = await get('/v1/sales?period=all', shopB);
    expect(a.body.data.salesCents).toBe(600000);
    expect(b.body.data.salesCents).toBe(10000);
    expect(b.body.data.bestSellers.map((s) => s.name)).toEqual(['Plain mug']);
  });
});
