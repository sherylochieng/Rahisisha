/**
 * FILE: apps/api/tests/stockValue.happy-path.test.js   (Week 31 Day 2, Stock report tab A)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/stockValue.happy-path.test.md : the guide for this file.
 *  - apps/api/src/services/stockValue.service.js, controllers/stockValue.controller.js, routes/reports.routes.js : the code under test.
 *  - apps/api/tests/helpers/orderKit.js, categoryKit.js : makeOrder, asShop, signupTestShop.
 *
 * WHY THIS FILE EXISTS: proves on a real database that the money in stock adds up, never invents a value, searches, sorts, filters,
 *      pages, and that totals ignore the search.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockValue.happy-path.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the matching part of stockValue.service.js.
 *
 * THE DATA (shop "StockValue"), cents:
 *   Floral dress (category A, price 260000): sizes S (stock 10, cost 120000) and M (stock 8, cost 120000, own price 300000). Sold 5 days ago.
 *   Kitenge top (category B, price 100000): size M (stock 10, cost 60000) and L (stock 5, no cost). Never sold.
 *   Gamma bag (no category, price 400000): size one (stock 2, no cost). Never sold.
 *   Empty shoes (price 50000): size 40 with stock 0 (not listed). Plain tee: no size rows (not counted).
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { makeOrder, asShop } from './helpers/orderKit.js';

dotenv.config();

let cookie;
let t;
let catA;
let catB;

const get = (query = '', c = cookie) => request(app).get(`/v1/reports/stock/value${query ? `?${query}` : ''}`).set('Cookie', c);
const names = (res) => res.body.data.items.map((i) => i.name);

// WHAT THIS IS: makes a product and its sizes quickly.
async function product(name, price, categoryId, sizes) {
  const p = await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status, category_id) VALUES ($1, $2, $3, 'active', $4) RETURNING id`, [t, name, price, categoryId]);
  for (const s of sizes) {
    await asShop(t, `INSERT INTO product_variants (tenant_id, product_id, option1_value, stock, cost_cents, price_cents) VALUES ($1, $2, $3, $4, $5, $6)`, [t, p.rows[0].id, s.size, s.stock, s.cost ?? null, s.price ?? null]);
  }
}

beforeAll(async () => {
  const shop = await signupTestShop('StockValue');
  cookie = shop.cookie;
  t = shop.tenantId;
  const list = (await request(app).get('/v1/categories')).body.data;
  catA = list[0];
  catB = list[1];

  await product('Floral dress', 260000, catA.id, [{ size: 'S', stock: 10, cost: 120000 }, { size: 'M', stock: 8, cost: 120000, price: 300000 }]);
  await product('Kitenge top', 100000, catB.id, [{ size: 'M', stock: 10, cost: 60000 }, { size: 'L', stock: 5 }]);
  await product('Gamma bag', 400000, null, [{ size: 'One', stock: 2 }]);
  await product('Empty shoes', 50000, null, [{ size: '40', stock: 0, cost: 30000 }]);
  await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status) VALUES ($1, 'Plain tee', 20000, 'active')`, [t]);

  const o = await makeOrder(t, { status: 'delivered', items: [{ name: 'Floral dress', price: 260000, qty: 1 }] });
  await asShop(t, `UPDATE orders SET created_at = now() - interval '5 days' WHERE id = $1`, [o.orderId]);
});

describe('GET /v1/reports/stock/value', () => {
  // REAL LIFE: the three big tiles must add up exactly: units x cost, units x price, units.
  test('1. totals add up for the whole shop', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    const totals = res.body.data.totals;
    expect(totals.units).toBe(35);
    expect(totals.costValueCents).toBe(18 * 120000 + 10 * 60000);
    expect(totals.retailValueCents).toBe(10 * 260000 + 8 * 300000 + 15 * 100000 + 2 * 400000);
    expect(totals.missingCostUnits).toBe(7);
  });

  // REAL LIFE: money that has not moved in 30 days is highlighted; Floral dress sold 5 days ago so only Kitenge top counts (its costed part).
  test('2. slow money is the cost value of products with no sale in 30 days', async () => {
    const res = await get();
    expect(res.body.data.totals.slowCostValueCents).toBe(10 * 60000);
  });

  // REAL LIFE: sold-out and not-counted products must not clutter the list.
  test('3. zero stock and no-size products are left out', async () => {
    const res = await get();
    expect(names(res).sort()).toEqual(['Floral dress', 'Gamma bag', 'Kitenge top']);
  });

  // REAL LIFE: the biggest money tied up is on top; a size with its own price uses it.
  test('4. sort by value puts the most money first and uses the size price', async () => {
    const res = await get();
    expect(names(res)).toEqual(['Floral dress', 'Kitenge top', 'Gamma bag']);
    const floral = res.body.data.items[0];
    expect(floral).toMatchObject({ units: 18, costValueCents: 2160000, retailValueCents: 10 * 260000 + 8 * 300000, missingCostUnits: 0 });
  });

  // REAL LIFE: no cost never looks free.
  test('5. a product with no cost says null and counts its units as missing', async () => {
    const bag = (await get()).body.data.items.find((i) => i.name === 'Gamma bag');
    expect(bag.costValueCents).toBeNull();
    expect(bag.missingCostUnits).toBe(2);
    const kitenge = (await get()).body.data.items.find((i) => i.name === 'Kitenge top');
    expect(kitenge).toMatchObject({ costValueCents: 600000, missingCostUnits: 5 });
  });

  // REAL LIFE: the owner sorts by most items and by name.
  test('6. sort by units and by name', async () => {
    expect(names(await get('sort=units'))).toEqual(['Floral dress', 'Kitenge top', 'Gamma bag']);
    expect(names(await get('sort=name'))).toEqual(['Floral dress', 'Gamma bag', 'Kitenge top']);
  });

  // REAL LIFE: search and category narrow the list but never the shop totals.
  test('7. search and category narrow the list, totals stay', async () => {
    const s = await get('q=kit');
    expect(names(s)).toEqual(['Kitenge top']);
    expect(s.body.data.totals.units).toBe(35);
    expect(names(await get(`category=${catA.slug}`))).toEqual(['Floral dress']);
    expect(names(await get('category=none'))).toEqual(['Gamma bag']);
  });

  // REAL LIFE: the category menu counts only products with stock.
  test('8. the category menu lists categories with stock plus No category', async () => {
    const cats = (await get()).body.data.categories;
    expect(cats.map((c) => c.slug).sort()).toEqual([catA.slug, catB.slug, 'none'].sort());
    expect(cats.find((c) => c.slug === 'none').count).toBe(1);
  });

  // REAL LIFE: a page past the end shows the last page, never an error.
  test('9. a page past the end moves to the last page', async () => {
    const res = await get('page=9');
    expect(res.status).toBe(200);
    expect(res.body.data.list).toMatchObject({ page: 1, pages: 1, total: 3, pageSize: 20 });
  });

  // REAL LIFE: a new shop sees zeros and an empty list.
  test('10. a shop with no stock gets zeros', async () => {
    const empty = await signupTestShop('StockValueEmpty');
    const res = await get('', empty.cookie);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.totals).toEqual({ units: 0, costValueCents: 0, retailValueCents: 0, missingCostUnits: 0, slowCostValueCents: 0 });
  });
});
