// =============================================================================
// FILE: apps/api/tests/sales.slow-sellers.test.js   (Week 30 Day 5, Selling slowly)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/sales.slow-sellers.test.md
//   Tests:    apps/api/src/services/salesStats.service.js (readSlowSellers), apps/api/src/controllers/sales.controller.js
//   Helpers:  apps/api/tests/helpers/salesKit.js (the world with known orders), apps/api/tests/helpers/stockKit.js (makeProduct),
//             apps/api/tests/helpers/orderKit.js (asShop)
//   Siblings: apps/api/tests/sales.happy-path.test.js, apps/api/tests/isolation/sales.cross-tenant.test.js
//
// WHY THIS FILE EXISTS: the Sales page now has a "Selling slowly" list: the products that sold least in the period, products
//   with no sales first. This file proves the list is right and that drafts and deleted products stay out.
// WHY IMPORTANT / DANGER: a wrong list sends the owner to restock or discount the wrong product, or hides a product that
//   is gathering dust.
// SYSTEM DESIGN: test layer. test -> supertest -> app -> /v1/sales -> controller -> readSlowSellers -> Postgres (RLS).
// WHERE USED: cd apps/api && npm test -- sales.slow-sellers      Expect: 5 passed.
// HOW TO USE: the world is the sales world (Kitenge dress 3 sold, Handbag 2, Socks 1 this week; Old shoes 40 days ago)
//   plus real products with those names, two products nobody bought, a draft and a deleted one.
// REUSE IN FUTURE PROJECTS: build the products and the orders, then check the list order by hand.
// WHEN SOMETHING GOES WRONG
//   - Test 1 fails with Kitenge dress in the list: the limit of 5 or the order changed.
//   - Test 2 fails with Draft top or Gone item: the active / not deleted filter was lost.
//   - Test 3 fails: the period window is wrong (look at PERIOD_SQL).
//   - Test 4 fails: unpaid or cancelled orders were counted as sold (COUNTED_STATUSES).
//   - Test 5 fails with "Sample: ..." names: the SAMPLE- sku filter was lost in readSlowSellers or readNotSelling.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   beforeAll = builds the sales world, then adds the products to match its orders.
//   get(period) = GET /v1/sales as the owner; we read data.slowSellers.

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { buildSalesWorld } from './helpers/salesKit.js';
import { makeProduct } from './helpers/stockKit.js';
import { asShop } from './helpers/orderKit.js';
import { signupTestShop } from './helpers/categoryKit.js';

dotenv.config();

let cookie;
let tenantId;

// get(period): GET /v1/sales?period=... as the shop owner.
const get = (period) => request(app).get(`/v1/sales?period=${period}`).set('Cookie', cookie);

beforeAll(async () => {
  ({ cookie, tenantId } = await buildSalesWorld('SlowSellers'));
  // Six live products. The orders in the world were saved with these names.
  for (const name of ['Kitenge dress', 'Handbag', 'Socks', 'Denim jacket', 'Leather belt', 'Old shoes']) {
    await makeProduct(tenantId, { name });
  }
  // A draft (not on the shelf) and a deleted product: neither may ever appear.
  await makeProduct(tenantId, { name: 'Draft top' });
  await asShop(tenantId, `UPDATE products SET status = 'draft' WHERE name = 'Draft top'`);
  await makeProduct(tenantId, { name: 'Gone item' });
  await asShop(tenantId, `UPDATE products SET deleted_at = now() WHERE name = 'Gone item'`);
});

describe('Selling slowly', () => {
  // REAL LIFE: this week nobody bought Denim jacket, Leather belt or Old shoes (its sale was 40 days ago); then Socks 1,
  // Handbag 2. Kitenge dress (3) is the sixth product, so the list of five leaves it out. The order is the owner's to-do list.
  test('1. the least sold come first, products with no sales on top, at most five', async () => {
    const res = await get('7d');
    expect(res.status).toBe(200);
    const list = res.body.data.slowSellers;
    expect(list.map((p) => [p.name, p.sold])).toEqual([
      ['Denim jacket', 0], ['Leather belt', 0], ['Old shoes', 0], ['Socks', 1], ['Handbag', 2],
    ]);
    expect(list[0].id).toEqual(expect.any(String));
  });

  // REAL LIFE: a draft is not on the shelf and a deleted product is gone; neither can be "slow".
  test('2. drafts and deleted products are never listed', async () => {
    const res = await get('30d');
    const names = res.body.data.slowSellers.map((p) => p.name);
    expect(names).not.toContain('Draft top');
    expect(names).not.toContain('Gone item');
  });

  // REAL LIFE: on the Today tab only today's sales count: Handbag 1 (the other was yesterday), Socks 1.
  test('3. the period tab changes the counts', async () => {
    const res = await get('today');
    const list = res.body.data.slowSellers;
    expect(list.map((p) => [p.name, p.sold])).toEqual([
      ['Denim jacket', 0], ['Leather belt', 0], ['Old shoes', 0], ['Handbag', 1], ['Socks', 1],
    ]);
  });

  // REAL LIFE: unpaid and cancelled orders are not sales. Ghost item was ordered but never paid, so a product by that name
  // would still be at 0.
  test('4. unpaid and cancelled orders do not make a product look sold', async () => {
    await makeProduct(tenantId, { name: 'Ghost item' });
    const res = await get('7d');
    const ghost = res.body.data.slowSellers.find((p) => p.name === 'Ghost item');
    expect(ghost).toMatchObject({ sold: 0 });
  });

  // REAL LIFE: every new shop starts with three "Sample:" placeholder products. They must not be called slow sellers, and the
  // What to do count of products not sold in 30 days must not include them either. A brand new shop sees calm, empty answers.
  test('5. a brand new shop (only the starter samples) gets an empty list and no not-selling count', async () => {
    const fresh = await signupTestShop('SlowEmpty');
    const res = await request(app).get('/v1/sales?period=7d').set('Cookie', fresh.cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.slowSellers).toEqual([]);
    expect(res.body.data.attention.notSelling).toBe(0);
  });
});
