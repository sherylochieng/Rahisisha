// =============================================================================
// FILE: apps/api/tests/isolation/sales.cross-tenant.test.js   (Week 30 Day 5, two shops)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/isolation/sales.cross-tenant.test.md
//   Tests:    apps/api/src/services/salesStats.service.js, apps/api/src/controllers/sales.controller.js,
//             apps/api/src/controllers/dashboard.controller.js
//   Helpers:  apps/api/tests/helpers/salesKit.js, apps/api/tests/helpers/categoryKit.js
//
// WHY THIS FILE EXISTS: money numbers are the most private thing a shop has. This proves shop B, with no orders, sees
//   only zeros while shop A has sales; and that shop A still sees its own.
// WHY IMPORTANT / DANGER: if any query skipped row level security, one shop could see another shop's sales. That would
//   end trust in the platform.
// WHERE USED: cd apps/api && npm test -- sales.cross-tenant      Expect: 5 passed.
// WHEN SOMETHING GOES WRONG: a number from shop A shows in shop B = a query used a connection other than req.db, or a
//   table lost its tenant_isolation policy. Fix that first; do not touch the test.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { buildSalesWorld } from '../helpers/salesKit.js';
import { signupTestShop } from '../helpers/categoryKit.js';
import { makeProduct } from '../helpers/stockKit.js';

dotenv.config();

let shopA;
let shopB;

beforeAll(async () => {
  shopA = await buildSalesWorld('IsoSalesA');
  shopB = await signupTestShop('IsoSalesB'); // a shop with no orders at all
});

describe('sales are private to each shop', () => {
  // REAL LIFE: Shop B opens Sales and must see zeros, not Amina's money.
  test('1. shop B sees no sales from shop A', async () => {
    const res = await request(app).get('/v1/sales?period=30d').set('Cookie', shopB.cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.salesCents).toBe(0);
    expect(res.body.data.orders).toBe(0);
    expect(res.body.data.bestSellers).toEqual([]);
  });

  // REAL LIFE: shop A still sees its own money (the lock is not a wall).
  test('2. shop A sees its own sales', async () => {
    const res = await request(app).get('/v1/sales?period=30d').set('Cookie', shopA.cookie);
    expect(res.body.data.salesCents).toBe(780000);
  });

  // REAL LIFE: the Overview must be private too: customers, waiting orders and chats of shop A stay out of shop B.
  test('3. shop B Overview shows no customers, waiting orders or chats from shop A', async () => {
    const res = await request(app).get('/v1/dashboard').set('Cookie', shopB.cookie);
    expect(res.body.data.customers).toEqual({ total: 0, newThisWeek: 0, boughtAgain: 0 });
    expect(res.body.data.ordersWaiting).toBe(0);
    expect(res.body.data.waitingReplies).toBe(0);
    expect(res.body.data.salesToday.salesCents).toBe(0);
  });

  // REAL LIFE: shop A's Overview is not emptied by shop B existing.
  test('4. shop A Overview still shows its own customers', async () => {
    const res = await request(app).get('/v1/dashboard').set('Cookie', shopA.cookie);
    expect(res.body.data.customers.total).toBe(4);
  });

  // REAL LIFE (Week 30 Day 5, Selling slowly): shop A has products; shop B, which only has the starter samples (not listed),
  // must not see their names in its Selling slowly list. A product name is private to its shop.
  test('5. shop B Selling slowly list is empty, shop A products never leak', async () => {
    await makeProduct(shopA.tenantId, { name: 'Secret denim jacket' });
    const res = await request(app).get('/v1/sales?period=30d').set('Cookie', shopB.cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.slowSellers).toEqual([]);
  });
});
