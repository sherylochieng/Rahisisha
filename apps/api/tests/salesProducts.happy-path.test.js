/**
 * FILE: apps/api/tests/salesProducts.happy-path.test.js   (Week 31 Day 1, Sales page: products table, All time and profit tile)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/salesProducts.happy-path.test.md : the guide for this file.
 *  - apps/api/src/services/salesProducts.service.js : the table query under test.
 *  - apps/api/src/services/salesProductsParams.js : the safe address words.
 *  - apps/api/src/services/salesPeriods.js, salesStats.service.js : the All time period.
 *  - apps/api/src/controllers/salesProducts.controller.js, sales.controller.js : the two endpoints.
 *  - apps/api/tests/helpers/orderKit.js, categoryKit.js : makeOrder, asShop, signupTestShop.
 *
 * WHY THIS FILE EXISTS: proves, on a real database, that the Sales products table adds up, shows an honest profit, searches, sorts,
 *      filters by category, pages, and that All time and the Profit tile on /v1/sales agree with it.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/salesProducts.happy-path.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, find its REAL LIFE comment, then the matching part of salesProducts.service.js.
 *
 * THE DATA (shop "SalesProducts"), amounts in cents:
 *   Alpha shoes (category A): order 1 = 2 x 100000 with cost 60000; order 2 = 1 x 100000 with no cost.   -> sold 3, sales 300000, profit 80000 (2 costed), 40%.
 *   Beta dress (category B): order 3 = 5 x 50000 cost 30000 (profit 100000, 40%); 10 days ago 1 x 50000 cost 30000.
 *   Gamma bag (no category): 1 x 400000, no cost.   Mystery (status created): not counted.   Old line: 40 days ago, 1 x 1000.
 */

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { makeOrder, asShop } from './helpers/orderKit.js';

dotenv.config();

let cookie;
let emptyCookie;
let pagingCookie;
let catA;
let catB;

// WHAT THIS IS: the products table call with a query string. Real life: getP('period=30d&sort=profit').
const getP = (query = '', c = cookie) => request(app).get(`/v1/sales/products${query ? `?${query}` : ''}`).set('Cookie', c);

// WHAT THIS IS: the Sales totals call. Real life: getS('period=all').
const getS = (query = '', c = cookie) => request(app).get(`/v1/sales${query ? `?${query}` : ''}`).set('Cookie', c);

// WHAT THIS IS: the names of the rows in the order the answer gave them.
const names = (res) => res.body.data.items.map((i) => i.name);

// WHAT THIS IS: the row of one product.
const row = (res, name) => res.body.data.items.find((i) => i.name === name);

// WHAT THIS IS: saves a cost price on the lines of one product in one order.
const setCost = (t, orderId, name, cost) =>
  asShop(t, 'UPDATE order_items SET cost_cents = $1 WHERE order_id = $2 AND product_name = $3', [cost, orderId, name]);

// WHAT THIS IS: moves an order back in time (sqlTime like "now() - interval '10 days'").
const moveOrder = (t, orderId, sqlTime) => asShop(t, `UPDATE orders SET created_at = ${sqlTime} WHERE id = $1`, [orderId]);

beforeAll(async () => {
  const shop = await signupTestShop('SalesProducts');
  cookie = shop.cookie;
  const t = shop.tenantId;

  const list = (await request(app).get('/v1/categories')).body.data;
  catA = list[0];
  catB = list[1];

  // Products exist only to carry a category (order lines are found by NAME).
  const alpha = await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status, category_id) VALUES ($1, 'Alpha shoes', 100000, 'active', $2) RETURNING id`, [t, catA.id]);
  const beta = await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status, category_id) VALUES ($1, 'Beta dress', 50000, 'active', $2) RETURNING id`, [t, catB.id]);
  expect(alpha.rows[0].id && beta.rows[0].id).toBeTruthy();
  await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status) VALUES ($1, 'Gamma bag', 400000, 'active')`, [t]);

  const o1 = await makeOrder(t, { status: 'delivered', items: [{ name: 'Alpha shoes', price: 100000, qty: 2 }] });
  await setCost(t, o1.orderId, 'Alpha shoes', 60000);
  await makeOrder(t, { status: 'paid', items: [{ name: 'Alpha shoes', price: 100000, qty: 1 }] });
  const o3 = await makeOrder(t, { status: 'delivered', items: [{ name: 'Beta dress', price: 50000, qty: 5 }] });
  await setCost(t, o3.orderId, 'Beta dress', 30000);
  await makeOrder(t, { status: 'delivered', items: [{ name: 'Gamma bag', price: 400000, qty: 1 }] });
  await makeOrder(t, { status: 'created', items: [{ name: 'Mystery', price: 10000, qty: 1 }] });
  const o6 = await makeOrder(t, { status: 'delivered', items: [{ name: 'Beta dress', price: 50000, qty: 1 }] });
  await setCost(t, o6.orderId, 'Beta dress', 30000);
  await moveOrder(t, o6.orderId, "now() - interval '10 days'");
  const o7 = await makeOrder(t, { status: 'delivered', items: [{ name: 'Old line', price: 1000, qty: 1 }] });
  await moveOrder(t, o7.orderId, "now() - interval '40 days'");

  emptyCookie = (await signupTestShop('SalesProductsEmpty')).cookie;

  // A third shop with 25 products sold today, for the page numbers.
  const paging = await signupTestShop('SalesProductsPaging');
  pagingCookie = paging.cookie;
  for (let n = 1; n <= 25; n += 1) {
    await makeOrder(paging.tenantId, { status: 'delivered', items: [{ name: `Item ${String(n).padStart(2, '0')}`, price: 1000 * n, qty: 1 }] });
  }
}, 120000);

describe('GET /v1/sales/products', () => {
  // REAL LIFE: the owner opens the table: most money first, only counted sales, nothing from last month.
  test('1. the default is the last 7 days, most sales first, counted orders only', async () => {
    const res = await getP();
    expect(res.status).toBe(200);
    expect(res.body.data.period).toBe('7d');
    expect(names(res)).toEqual(['Gamma bag', 'Alpha shoes', 'Beta dress']);
    expect(row(res, 'Beta dress')).toMatchObject({ sold: 5, salesCents: 250000 });
  });

  // REAL LIFE: the table must never disagree with the Sales total she sees above it.
  test('2. the table adds up to the Sales total for the same period', async () => {
    const table = await getP('period=7d');
    const total = table.body.data.items.reduce((sum, i) => sum + i.salesCents, 0);
    const sales = await getS('period=7d');
    expect(total).toBe(sales.body.data.salesCents);
    expect(total).toBe(950000);
  });

  // REAL LIFE: profit is only what we can prove: lines without a cost price are left out and counted as missing.
  test('3. profit uses only costed lines; a product with no cost says null', async () => {
    const res = await getP();
    expect(row(res, 'Alpha shoes')).toMatchObject({ sold: 3, profitCents: 80000, marginPercent: 40, countedUnits: 2, missingUnits: 1 });
    expect(row(res, 'Beta dress')).toMatchObject({ profitCents: 100000, marginPercent: 40, missingUnits: 0 });
    expect(row(res, 'Gamma bag')).toMatchObject({ profitCents: null, marginPercent: null, missingUnits: 1 });
  });

  // REAL LIFE: "what sells most", "what earns most", "A to Z".
  test('4. sort by units, profit (no-cost products last) and name', async () => {
    expect(names(await getP('sort=sold'))).toEqual(['Beta dress', 'Alpha shoes', 'Gamma bag']);
    expect(names(await getP('sort=profit'))).toEqual(['Beta dress', 'Alpha shoes', 'Gamma bag']);
    expect(names(await getP('sort=name'))).toEqual(['Alpha shoes', 'Beta dress', 'Gamma bag']);
  });

  // REAL LIFE: a made-up sort word is never run; it falls back to the default.
  test('5. a made-up sort falls back to sales', async () => {
    const res = await getP('sort=name%3B%20drop%20table%20orders');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Gamma bag', 'Alpha shoes', 'Beta dress']);
  });

  // REAL LIFE: finding one product; typed % and _ are plain letters.
  test('6. search finds by name ignoring capitals, and % or _ are plain letters', async () => {
    expect(names(await getP('q=ALPHA'))).toEqual(['Alpha shoes']);
    expect(names(await getP('q=dress'))).toEqual(['Beta dress']);
    expect(names(await getP('q=%25'))).toEqual([]);
    expect(names(await getP('q=_'))).toEqual([]);
  });

  // REAL LIFE: "show me the shoes only"; none means no category.
  test('7. a category narrows the table; none means no category', async () => {
    expect(names(await getP(`category=${catA.slug}`))).toEqual(['Alpha shoes']);
    expect(names(await getP(`category=${catB.slug}`))).toEqual(['Beta dress']);
    expect(names(await getP('category=none'))).toEqual(['Gamma bag']);
  });

  // REAL LIFE: the category menu shows how many products sold in each category, with No category last, and ignores the search word.
  test('8. the category menu counts products per category and does not change with the search', async () => {
    const menu = (await getP()).body.data.categories;
    expect(menu).toHaveLength(3);
    expect(menu.map((m) => m.slug)).toEqual(expect.arrayContaining([catA.slug, catB.slug, 'none']));
    expect(menu[2]).toEqual({ slug: 'none', name: 'No category', count: 1 });
    expect(menu.every((m) => m.count === 1)).toBe(true);
    const searched = (await getP('q=alpha')).body.data.categories;
    expect(searched).toHaveLength(3);
  });

  // REAL LIFE: each tab changes the window: 30 days adds the 10-day-old sale, All time adds the 40-day-old one.
  test('9. the periods change the window: 7d, 30d and all', async () => {
    expect(row(await getP('period=7d'), 'Beta dress').sold).toBe(5);
    expect(row(await getP('period=30d'), 'Beta dress').sold).toBe(6);
    expect(names(await getP('period=30d'))).not.toContain('Old line');
    const all = await getP('period=all');
    expect(names(all)).toContain('Old line');
    expect(all.body.data.period).toBe('all');
  });

  // REAL LIFE: the owner with 25 products sees 20, then 5; the page numbers add up.
  test('10. pages hold 20 rows, say how many there are, and a page past the end moves to the last page', async () => {
    const first = await getP('sort=name', pagingCookie);
    expect(first.body.data.items).toHaveLength(20);
    expect(first.body.data.list).toEqual({ total: 25, page: 1, pages: 2, pageSize: 20 });
    const second = await getP('sort=name&page=2', pagingCookie);
    expect(second.body.data.items).toHaveLength(5);
    const past = await getP('sort=name&page=9', pagingCookie);
    expect(past.body.data.list.page).toBe(2);
    expect(past.body.data.items).toHaveLength(5);
    const together = [...first.body.data.items, ...second.body.data.items].map((i) => i.name);
    expect(new Set(together).size).toBe(25);
  });

  // REAL LIFE: a shop with no sales opens the page and sees an empty table, not an error.
  test('11. a shop with no sales gets an empty table and no categories', async () => {
    const res = await getP('', emptyCookie);
    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.list).toEqual({ total: 0, page: 1, pages: 1, pageSize: 20 });
    expect(res.body.data.categories).toEqual([]);
  });

  // REAL LIFE: a mistyped period is refused like it is on /v1/sales; no cookie means no data.
  test('12. a bad period is a 400 and no login is a 401', async () => {
    const bad = await getP('period=year');
    expect(bad.status).toBe(400);
    expect(bad.body.error.details.period).toContain('all');
    const anon = await request(app).get('/v1/sales/products');
    expect(anon.status).toBe(401);
  });
});

describe('GET /v1/sales with All time and the Profit tile', () => {
  // REAL LIFE: "All time" shows what the shop has sold since the first sale, with the bars for the last 30 days.
  test('13. period all adds every counted order and shows 30 bars', async () => {
    const res = await getS('period=all');
    expect(res.status).toBe(200);
    expect(res.body.data.period).toBe('all');
    expect(res.body.data.salesCents).toBe(950000 + 50000 + 1000);
    // six counted orders (the 'created' one is not a sale)
    expect(res.body.data.orders).toBe(6);
    expect(res.body.data.days).toHaveLength(30);
    expect(res.body.data.previousSalesCents).toBe(0);
  });

  // REAL LIFE: the Profit tile must match the table: the same profit, only costed lines, and how many products lack a cost.
  test('14. the Profit tile shows profit, margin and the products missing a cost', async () => {
    const res = await getS('period=7d');
    expect(res.body.data.profit).toEqual({
      profitCents: 180000,
      marginPercent: 40,
      missingCost: { products: 2, units: 2 },
    });
    const table = await getP('period=7d');
    const tableProfit = table.body.data.items.reduce((sum, i) => sum + (i.profitCents ?? 0), 0);
    expect(tableProfit).toBe(res.body.data.profit.profitCents);
  });

  // REAL LIFE: the older periods and totals are unchanged by the new word.
  test('15. the four old periods still work', async () => {
    for (const period of ['today', '7d', '30d', 'month']) {
      expect((await getS(`period=${period}`)).status).toBe(200);
    }
    expect((await getS('period=year')).status).toBe(400);
  });
});
