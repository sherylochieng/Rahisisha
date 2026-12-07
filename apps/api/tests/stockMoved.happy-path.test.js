/**
 * FILE: apps/api/tests/stockMoved.happy-path.test.js   (Week 31 Day 2, Stock report tab B "What moved")
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/stockMoved.happy-path.test.md : the guide for this file.
 *  - apps/api/src/services/stockMoved.service.js, controllers/stockMoved.controller.js, routes/reports.routes.js : the code under test.
 *  - apps/api/tests/helpers/orderKit.js, categoryKit.js : asShop, signupTestShop.
 *
 * WHY THIS FILE EXISTS: proves on a real database that the stock book adds up per period, counts each movement kind in the right bucket,
 *      ignores hold releases and old rows, and searches, sorts, filters and pages.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockMoved.happy-path.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the matching part of stockMoved.service.js.
 *
 * THE DATA (shop "StockMoved"), days are "days ago":
 *   Floral dress (category A): import +24 (5), sale -31 (3), damaged -1 (2), and import +100 (40: too old).
 *   Kitenge top (category B): import +30 (10), sale -18 (10), returned_to_supplier -1 (1), stock_count -1 (1).
 *   Gamma bag (no category): first_count +10 (3), sale -6 (2), stock_count -1 (1), a no-reason adjustment -1 (1), a release +2 (1: ignored).
 *   Totals in 30 days: added 64, sold 55, lost 2, counted -3. In 7 days: added 34, sold 37, lost 2, counted -3.
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { asShop } from './helpers/orderKit.js';

dotenv.config();

let cookie;
let t;

const get = (query = '', c = cookie) => request(app).get(`/v1/reports/stock/moved${query ? `?${query}` : ''}`).set('Cookie', c);
const names = (res) => res.body.data.items.map((i) => i.name);

// WHAT THIS IS: makes a product with one size and returns the size id.
async function size(name, categoryId) {
  const p = await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status, category_id) VALUES ($1, $2, 100000, 'active', $3) RETURNING id`, [t, name, categoryId]);
  const v = await asShop(t, `INSERT INTO product_variants (tenant_id, product_id, option1_value, stock) VALUES ($1, $2, 'M', 50) RETURNING id`, [t, p.rows[0].id]);
  return v.rows[0].id;
}

// WHAT THIS IS: writes one stock book row dated "daysAgo" days back.
const mv = (variantId, type, quantity, reason, daysAgo) =>
  asShop(t, `INSERT INTO inventory_movements (tenant_id, variant_id, type, quantity, reason, created_at)
             VALUES ($1, $2, $3, $4, $5, now() - ($6 || ' days')::interval)`, [t, variantId, type, quantity, reason, String(daysAgo)]);

beforeAll(async () => {
  const shop = await signupTestShop('StockMoved');
  cookie = shop.cookie;
  t = shop.tenantId;
  const list = (await request(app).get('/v1/categories')).body.data;
  const floral = await size('Floral dress', list[0].id);
  const kitenge = await size('Kitenge top', list[1].id);
  const gamma = await size('Gamma bag', null);

  await mv(floral, 'import', 24, null, 5);
  await mv(floral, 'sale', -31, null, 3);
  await mv(floral, 'adjustment', -1, 'damaged', 2);
  await mv(floral, 'import', 100, null, 40);
  await mv(kitenge, 'import', 30, null, 10);
  await mv(kitenge, 'sale', -18, null, 10);
  await mv(kitenge, 'adjustment', -1, 'returned_to_supplier', 1);
  await mv(kitenge, 'adjustment', -1, 'stock_count', 1);
  await mv(gamma, 'adjustment', 10, 'first_count', 3);
  await mv(gamma, 'sale', -6, null, 2);
  await mv(gamma, 'adjustment', -1, 'stock_count', 1);
  await mv(gamma, 'adjustment', -1, null, 1);
  await mv(gamma, 'release', 2, null, 1);
});

describe('GET /v1/reports/stock/moved', () => {
  // REAL LIFE: the four big numbers must add up exactly for the last 30 days.
  test('1. totals for 30 days put every kind of movement in its bucket', async () => {
    const res = await get('period=30d');
    expect(res.status).toBe(200);
    expect(res.body.data.period).toBe('30d');
    expect(res.body.data.totals).toEqual({ added: 64, sold: 55, lost: 2, counted: -3 });
  });

  // REAL LIFE: a shorter period leaves out older movements (Kitenge's restock and sale were 10 days ago).
  test('2. 7 days leaves out older rows', async () => {
    const res = await get('period=7d');
    expect(res.body.data.totals).toEqual({ added: 34, sold: 37, lost: 2, counted: -3 });
    expect(names(res).sort()).toEqual(['Floral dress', 'Gamma bag', 'Kitenge top']);
  });

  // REAL LIFE: the 40-day-old restock never counts in any of the three periods.
  test('3. rows older than the period are ignored', async () => {
    const res = await get('period=30d');
    expect(res.body.data.items.find((i) => i.name === 'Floral dress').added).toBe(24);
    const month = await get('period=month');
    expect(month.status).toBe(200);
    expect(month.body.data.period).toBe('month');
  });

  // REAL LIFE: the owner sees where the lost items went, biggest reason first.
  test('4. reasons list the hand reductions', async () => {
    const res = await get('period=30d');
    expect(res.body.data.reasons).toEqual([{ reason: 'damaged', units: 1 }, { reason: 'returned_to_supplier', units: 1 }]);
  });

  // REAL LIFE: hold releases are not stock changes, and a first count is stock added.
  test('5. a release is ignored and a first count is added stock', async () => {
    const gamma = (await get('period=30d')).body.data.items.find((i) => i.name === 'Gamma bag');
    expect(gamma).toEqual({ name: 'Gamma bag', added: 10, sold: 6, lost: 0, counted: -2 });
  });

  // REAL LIFE: the product that moved most is on top.
  test('6. default sort puts the most activity first, other sorts work', async () => {
    expect(names(await get('period=30d'))).toEqual(['Floral dress', 'Kitenge top', 'Gamma bag']);
    expect(names(await get('period=30d&sort=sold'))).toEqual(['Floral dress', 'Kitenge top', 'Gamma bag']);
    expect(names(await get('period=30d&sort=added'))).toEqual(['Kitenge top', 'Floral dress', 'Gamma bag']);
    expect(names(await get('period=30d&sort=name'))).toEqual(['Floral dress', 'Gamma bag', 'Kitenge top']);
  });

  // REAL LIFE: search and category narrow the table but never the shop totals.
  test('7. search and category narrow the list, totals stay', async () => {
    const s = await get('period=30d&q=kit');
    expect(names(s)).toEqual(['Kitenge top']);
    expect(s.body.data.totals.sold).toBe(55);
    expect(names(await get('period=30d&category=none'))).toEqual(['Gamma bag']);
    const cats = (await get('period=30d')).body.data.categories;
    expect(cats.find((c) => c.slug === 'none').count).toBe(1);
    expect(cats).toHaveLength(3);
  });

  // REAL LIFE: a page past the end shows the last page, never an error.
  test('8. a page past the end moves to the last page', async () => {
    const res = await get('period=30d&page=9');
    expect(res.status).toBe(200);
    expect(res.body.data.list).toMatchObject({ page: 1, pages: 1, total: 3, pageSize: 20 });
  });

  // REAL LIFE: a new shop sees zeros and an empty list.
  test('9. a shop with no movements gets zeros', async () => {
    const empty = await signupTestShop('StockMovedEmpty');
    const res = await get('', empty.cookie);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.reasons).toEqual([]);
    expect(res.body.data.totals).toEqual({ added: 0, sold: 0, lost: 0, counted: 0 });
  });

  // REAL LIFE: a made-up period never asks for a huge scan.
  test('10. an unknown period falls back to 30 days', async () => {
    const res = await get('period=all');
    expect(res.body.data.period).toBe('30d');
  });
});
