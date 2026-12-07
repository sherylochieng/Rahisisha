// =============================================================================
// FILE: apps/api/tests/isolation/profit.cross-tenant.test.js   (Week 30 Day 7, Batch C3: profit and best earners)
// =============================================================================
//
// RELATED FILES
//   - apps/api/docs/tests/isolation/profit.cross-tenant.test.md ... this file's guide
//   - apps/api/src/services/profit.service.js ..................... the query that must stay inside one shop
//   - apps/api/tests/isolation/sales.cross-tenant.test.js ......... the same idea for revenue
//   - apps/api/tests/helpers/orderKit.js, categoryKit.js .......... builders
//
// WHY THIS FILE EXISTS   Profit is the most private number a shop has. This test proves shop B never sees shop A's
//   profit, products or missing-cost counts, and that shop A still sees its own.
// WHY IMPORTANT   A leak here would show one shop another shop's margins.
// DANGER   Part of the pre-push isolation set. Never skip it.
// HOW TO USE   cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js --runInBand tests/isolation/profit.cross-tenant.test.js
// WHEN SOMETHING GOES WRONG   A failure here is URGENT: row-level security or the shop-scoped connection is broken. Stop and fix before any push.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';
import { makeOrder, asShop } from '../helpers/orderKit.js';

dotenv.config();

let shopA;
let shopB;

beforeAll(async () => {
  shopA = await signupTestShop('IsoProfitA');
  shopB = await signupTestShop('IsoProfitB');

  const o = await makeOrder(shopA.tenantId, { status: 'paid', items: [{ name: 'Secret dress', price: 200000, qty: 1 }] });
  await asShop(shopA.tenantId, 'UPDATE order_items SET cost_cents = 50000 WHERE order_id = $1', [o.orderId]);
});

describe('profit is private to each shop', () => {
  // REAL LIFE: shop B opens the Overview and must see nothing of shop A's margins.
  test('1. shop B sees no profit, products or missing-cost counts from shop A', async () => {
    const res = await request(app).get('/v1/sales/profit?period=30d').set('Cookie', shopB.cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.profitCents).toBe(0);
    expect(res.body.data.topEarners).toEqual([]);
    expect(res.body.data.missingCost).toEqual({ products: 0, units: 0 });
    expect(JSON.stringify(res.body)).not.toContain('Secret dress');
  });

  // REAL LIFE: the lock is not a wall: shop A still sees its own profit (200000 - 50000 = 150000, margin 75%).
  test('2. shop A still sees its own profit', async () => {
    const res = await request(app).get('/v1/sales/profit?period=30d').set('Cookie', shopA.cookie);
    expect(res.body.data.profitCents).toBe(150000);
    expect(res.body.data.marginPercent).toBe(75);
    expect(res.body.data.topEarners[0].name).toBe('Secret dress');
  });
});
