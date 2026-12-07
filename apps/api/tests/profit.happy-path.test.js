// =============================================================================
// FILE: apps/api/tests/profit.happy-path.test.js   (Week 30 Day 7, Batch C3: profit and best earners)
// =============================================================================
//
// RELATED FILES
//   - apps/api/docs/tests/profit.happy-path.test.md ... this file's guide
//   - apps/api/src/services/profit.service.js ......... readProfit (the SQL) and shapeProfit
//   - apps/api/src/controllers/profit.controller.js ... period and limit checks
//   - apps/api/src/routes/sales.routes.js ............. GET /v1/sales/profit
//   - apps/api/tests/helpers/orderKit.js .............. makeOrder, asShop (build orders for one shop)
//   - apps/api/tests/helpers/categoryKit.js ........... signupTestShop (a real shop and its cookie)
//   - apps/api/tests/profit.shape.test.js ............. the pure arithmetic tests
//   - apps/api/tests/isolation/profit.cross-tenant.test.js ... the two-shops test
//
// WHY THIS FILE EXISTS   It runs the real route against a real database with a small shop whose sales have known costs,
//   so the SQL (statuses, dates, cost filters) is proven, not only the arithmetic.
// WHY IMPORTANT   If this passes, "Best earners" on the owner's Overview shows true numbers.
// DANGER   Needs the test database with migration 043 (order_items.cost_cents). Without it every test fails with a 500.
// HOW TO USE   cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js --runInBand tests/profit.happy-path.test.js
// REUSE IN FUTURE PROJECTS   Same world idea for any profit report: a few orders, known costs, exact expected numbers.
// WHEN SOMETHING GOES WRONG   See the guide. A 500 usually means migration 043 is missing in the test database.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { makeOrder, asShop } from './helpers/orderKit.js';

dotenv.config();

let cookie;
let emptyCookie;

// WHAT THIS IS: sets the cost snapshot on the lines of one product in one order (makeOrder does not take a cost).
async function setCost(tenantId, orderId, productName, costCents) {
  await asShop(
    tenantId,
    'UPDATE order_items SET cost_cents = $1 WHERE order_id = $2 AND product_name = $3',
    [costCents, orderId, productName]
  );
}

// WHAT THIS IS: moves an order back in time (so it falls outside the window).
async function moveOrder(tenantId, orderId, sqlTime) {
  await asShop(tenantId, `UPDATE orders SET created_at = ${sqlTime} WHERE id = $1`, [orderId]);
}

const get = (query = '') => request(app).get(`/v1/sales/profit${query ? `?${query}` : ''}`).set('Cookie', cookie);

beforeAll(async () => {
  const shop = await signupTestShop('ProfitHP');
  cookie = shop.cookie;
  const t = shop.tenantId;

  // Dress: 2 x 150000 cost 90000 (paid) + 1 x 150000 cost 90000 (delivered). Profit 60000 each = 180000, sales 450000.
  const a = await makeOrder(t, { status: 'paid', items: [{ name: 'Dress', price: 150000, qty: 2 }] });
  await setCost(t, a.orderId, 'Dress', 90000);
  const b = await makeOrder(t, { status: 'delivered', items: [{ name: 'Dress', price: 150000, qty: 1 }, { name: 'Bag', price: 140000, qty: 1 }] });
  await setCost(t, b.orderId, 'Dress', 90000);
  await setCost(t, b.orderId, 'Bag', 100000);       // Bag profit 40000 on sales 140000

  // Socks: sold but NO cost set (NULL). Must be left out of profit and counted as missing.
  await makeOrder(t, { status: 'sent', items: [{ name: 'Socks', price: 50000, qty: 1 }] });

  // Hat: 2 units with a cost (20000 price, 5000 cost = 30000 profit on 40000) and 1 unit with no cost.
  const h1 = await makeOrder(t, { status: 'paid', items: [{ name: 'Hat', price: 20000, qty: 2 }] });
  await setCost(t, h1.orderId, 'Hat', 5000);
  await makeOrder(t, { status: 'paid', items: [{ name: 'Hat', price: 20000, qty: 1 }] });

  // An unpaid and a cancelled order WITH costs: must never count.
  const g = await makeOrder(t, { status: 'created', items: [{ name: 'Ghost', price: 999900, qty: 1 }] });
  await setCost(t, g.orderId, 'Ghost', 1);
  const c = await makeOrder(t, { status: 'cancelled', items: [{ name: 'Ghost', price: 888800, qty: 1 }] });
  await setCost(t, c.orderId, 'Ghost', 1);

  // An old costed sale 40 days ago: outside today, 7 days and 30 days.
  const old = await makeOrder(t, { status: 'delivered', items: [{ name: 'Old shoes', price: 100000, qty: 1 }] });
  await setCost(t, old.orderId, 'Old shoes', 20000);
  await moveOrder(t, old.orderId, `now() - interval '40 days'`);

  emptyCookie = (await signupTestShop('ProfitEmpty')).cookie;
});

describe('profit and best earners', () => {
  // REAL LIFE: the total profit and margin on the card: 180000 + 40000 + 30000 = 250000 on costed sales 630000 = 40%.
  test('1. totals: profit and margin of the costed sales only', async () => {
    const res = await get('period=7d');
    expect(res.status).toBe(200);
    expect(res.body.error).toBeNull();
    expect(res.body.data.period).toBe('7d');
    expect(res.body.data.profitCents).toBe(250000);
    expect(res.body.data.countedSalesCents).toBe(630000);
    expect(res.body.data.marginPercent).toBe(40);
  });

  // REAL LIFE: the list the owner reads: biggest profit first.
  test('2. best earners are ranked by profit with each margin', async () => {
    const res = await get('period=7d');
    expect(res.body.data.topEarners).toEqual([
      { name: 'Dress', sold: 3, countedUnits: 3, profitCents: 180000, marginPercent: 40 },
      { name: 'Bag', sold: 1, countedUnits: 1, profitCents: 40000, marginPercent: 29 },
      { name: 'Hat', sold: 3, countedUnits: 2, profitCents: 30000, marginPercent: 75 },
    ]);
  });

  // REAL LIFE: the orange note: Socks (no cost at all) and the Hat (1 unit without a cost).
  test('3. products with sales but no cost are reported, not counted as free', async () => {
    const res = await get('period=7d');
    expect(res.body.data.missingCost).toEqual({ products: 2, units: 2 });
    expect(res.body.data.topEarners.some((p) => p.name === 'Socks')).toBe(false);
  });

  // REAL LIFE: unpaid and cancelled orders are not money in the till, so they are not profit either.
  test('4. unpaid and cancelled orders never count', async () => {
    const res = await get('period=30d');
    expect(res.body.data.topEarners.some((p) => p.name === 'Ghost')).toBe(false);
    expect(res.body.data.profitCents).toBe(250000);
  });

  // REAL LIFE: "this month" must not include a sale from 40 days ago.
  test('5. a sale from 40 days ago is outside every period', async () => {
    for (const period of ['today', '7d', '30d', 'month']) {
      const res = await get(`period=${period}`);
      expect(res.body.data.topEarners.some((p) => p.name === 'Old shoes')).toBe(false);
    }
  });

  // REAL LIFE: the Overview asks for ?period=month&limit=5; the Sales page may ask for more later.
  test('6. limit cuts the list but not the totals', async () => {
    const res = await get('period=7d&limit=1');
    expect(res.body.data.topEarners).toHaveLength(1);
    expect(res.body.data.topEarners[0].name).toBe('Dress');
    expect(res.body.data.profitCents).toBe(250000);
  });

  // REAL LIFE: opening it with no period shows the same as the Sales page default (last 7 days).
  test('7. no period means the last 7 days', async () => {
    const res = await get();
    expect(res.body.data.period).toBe('7d');
  });

  // REAL LIFE: a typo in the address gets a clear message, not a crash.
  test('8. a bad period or limit is refused with 400', async () => {
    expect((await get('period=week')).status).toBe(400);
    for (const bad of ['0', '51', '-1', '2.5', 'abc']) {
      const res = await get(`limit=${bad}`);
      expect(res.status).toBe(400);
      expect(res.body.error.details.limit).toBeTruthy();
    }
  });

  // REAL LIFE: a brand new shop sees "nothing yet", with a null margin, not a fake 0%.
  test('9. a shop with no sales gets zeros and a null margin', async () => {
    const res = await request(app).get('/v1/sales/profit?period=30d').set('Cookie', emptyCookie);
    expect(res.status).toBe(200);
    expect(res.body.data.profitCents).toBe(0);
    expect(res.body.data.marginPercent).toBeNull();
    expect(res.body.data.topEarners).toEqual([]);
    expect(res.body.data.missingCost).toEqual({ products: 0, units: 0 });
  });

  // REAL LIFE: money numbers are for the signed-in owner only.
  test('10. you must be signed in', async () => {
    const res = await request(app).get('/v1/sales/profit');
    expect(res.status).toBe(401);
  });
});
