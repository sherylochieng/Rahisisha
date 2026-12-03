// =============================================================================
// FILE: apps/api/tests/sales.happy-path.test.js   (Week 30 Day 5, Sales page)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/sales.happy-path.test.md
//   Tests:    apps/api/src/controllers/sales.controller.js, apps/api/src/services/salesStats.service.js,
//             apps/api/src/services/salesPeriods.js, apps/api/src/routes/sales.routes.js
//   Helpers:  apps/api/tests/helpers/salesKit.js (the world with known orders), apps/api/tests/helpers/categoryKit.js
//   Siblings: apps/api/tests/isolation/sales.cross-tenant.test.js (two shops), apps/api/tests/dashboard.overview.test.js
//
// WHY THIS FILE EXISTS: the Sales page shows money. This file proves the numbers are right against the real database,
//   and that unpaid and cancelled orders never count.
// WHY IMPORTANT / DANGER: a wrong total makes the owner think she earned money she did not (or hides money she did).
// SYSTEM DESIGN: test layer. test -> supertest -> app -> /v1/sales -> controller -> salesStats.service -> Postgres.
// WHERE USED: cd apps/api && npm test -- sales.happy-path      Expect: 11 passed.
// HOW TO USE: change a number only together with the table in tests/helpers/salesKit.js.
// REUSE IN FUTURE PROJECTS: build one world with known numbers, ask the endpoint, compare with sums you did by hand.
// WHEN SOMETHING GOES WRONG
//   - Test 1 fails with Ghost item money in the total: COUNTED_STATUSES lets an unpaid or cancelled order in.
//   - Totals one order short: the order's created_at is outside the window (check the Nairobi day).
//   - Test 9 fails: the best sellers list or its order changed.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   world = the shop built by buildSalesWorld (see its table).
//   get(period) = one GET of /v1/sales with the login cookie.

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { buildSalesWorld } from './helpers/salesKit.js';
import { signupTestShop } from './helpers/categoryKit.js';

dotenv.config();

let cookie;

// get(query): GET /v1/sales as the shop owner. query like 'period=7d' or ''.
const get = (query = '') => request(app).get(`/v1/sales${query ? `?${query}` : ''}`).set('Cookie', cookie);

beforeAll(async () => {
  ({ cookie } = await buildSalesWorld('SalesHP'));
});

describe('Sales page numbers', () => {
  // REAL LIFE: today's till total. A + B + G = 300000 + 290000 + 50000. The unpaid and cancelled orders are NOT in it.
  test('1. today: only paid orders count', async () => {
    const res = await get('period=today');
    expect(res.status).toBe(200);
    expect(res.body.data.salesCents).toBe(640000);
    expect(res.body.data.orders).toBe(3);
  });

  // REAL LIFE: "average order" = what one buyer spends. 640000 / 3, rounded.
  test('2. today: the average order is the total divided by the orders', async () => {
    const res = await get('period=today');
    expect(res.body.data.averageCents).toBe(213333);
  });

  // REAL LIFE: "+KES x more than yesterday" needs yesterday's total (order E, 140000).
  test('3. today: the period before is yesterday', async () => {
    const res = await get('period=today');
    expect(res.body.data.previousSalesCents).toBe(140000);
  });

  // REAL LIFE: the bars on the Sales page: seven days, yesterday 140000 and today 640000, the rest zero.
  test('4. last 7 days: seven bars, zero-filled, with the right days', async () => {
    const res = await get('period=7d');
    const days = res.body.data.days;
    expect(days).toHaveLength(7);
    expect(days[6].salesCents).toBe(640000);
    expect(days[5].salesCents).toBe(140000);
    expect(days.slice(0, 5).every((d) => d.salesCents === 0 && d.orders === 0)).toBe(true);
    expect(res.body.data.salesCents).toBe(780000);
    expect(res.body.data.orders).toBe(4);
  });

  // REAL LIFE: opening the page with no tab chosen shows the same as the 7 day tab.
  test('5. no period means the last 7 days', async () => {
    const res = await get();
    expect(res.body.data.period).toBe('7d');
    expect(res.body.data.salesCents).toBe(780000);
  });

  // REAL LIFE: an order from 40 days ago must NOT appear in "last 30 days".
  test('6. last 30 days: thirty bars, and the 40 day old order stays out', async () => {
    const res = await get('period=30d');
    expect(res.body.data.days).toHaveLength(30);
    expect(res.body.data.salesCents).toBe(780000);
  });

  // REAL LIFE: "This month" must answer, and must include at least today's sales.
  test('7. this month answers with at least today in it', async () => {
    const res = await get('period=month');
    expect(res.status).toBe(200);
    expect(res.body.data.days.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.salesCents).toBeGreaterThanOrEqual(640000);
  });

  // REAL LIFE: a mistyped address must say what is wrong.
  test('8. a bad period is refused (400) naming period', async () => {
    const res = await get('period=year');
    expect(res.status).toBe(400);
    expect(res.body.error.details.period).toBeDefined();
  });

  // REAL LIFE: best sellers: Kitenge dress 3 sold (450000), Handbag 2 (280000), Socks 1. Ghost item and Old shoes are out.
  test('9. best sellers are ranked, and unpaid or old items are not in them', async () => {
    const res = await get('period=7d');
    const best = res.body.data.bestSellers;
    expect(best.map((b) => b.name)).toEqual(['Kitenge dress', 'Handbag', 'Socks']);
    expect(best[0]).toMatchObject({ sold: 3, salesCents: 450000 });
    expect(best[1]).toMatchObject({ sold: 2, salesCents: 280000 });
  });

  // REAL LIFE: a brand new shop must see zeros, not a crash and not a divide by zero.
  test('10. a shop with no sales gets zeros', async () => {
    const fresh = await signupTestShop('SalesEmpty');
    const res = await request(app).get('/v1/sales?period=7d').set('Cookie', fresh.cookie);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ salesCents: 0, orders: 0, averageCents: 0, bestSellers: [] });
    expect(res.body.data.days).toHaveLength(7);
  });

  // REAL LIFE: money numbers are private; no login means no answer.
  test('11. no login is refused (401)', async () => {
    const res = await request(app).get('/v1/sales');
    expect(res.status).toBe(401);
  });
});
