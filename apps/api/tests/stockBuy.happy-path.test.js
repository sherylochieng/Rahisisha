/**
 * FILE: apps/api/tests/stockBuy.happy-path.test.js   (Week 31 Day 2, Stock report tab C "What to buy")
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/stockBuy.happy-path.test.md : the guide for this file.
 *  - apps/api/src/services/stockBuy.service.js, controllers/stockBuy.controller.js, routes/reports.routes.js : the code under test.
 *  - apps/api/tests/helpers/orderKit.js, categoryKit.js : asShop, signupTestShop.
 *
 * WHY THIS FILE EXISTS: proves on a real database that only live sizes of active products that are low or sold out AND sold in the last
 *      30 days are listed, with the right suggested quantity, order, filter and totals.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockBuy.happy-path.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the matching part of stockBuy.service.js.
 *
 * THE DATA (shop "StockBuy"), stock = left, sold = units sold, days are "days ago":
 *   Floral dress M: left 0, sold 12 (3).        -> listed, sold out, buy 12.
 *   Floral dress L: left 20, sold 5 (3).        -> not listed (plenty left).
 *   Kitenge top L: left 2, sold 9 (5).          -> listed, low, buy 7.
 *   Gamma bag (no size words): left 1, sold 4 (2) and sold 50 (40 days ago, too old) -> listed, low, buy 3.
 *   Ankara skirt M: left 3, sold 3 (1).         -> listed, low, buy 1 (never below 1).
 *   Plain dress: left 0, never sold.            -> not listed.
 *   Draft top: status draft, left 0, sold 5.    -> not listed.
 *   Old size: deleted, left 0, sold 5.          -> not listed.
 *   Totals: needs 4, out 1, low 3, units 12 + 7 + 3 + 1 = 23.
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { asShop } from './helpers/orderKit.js';

dotenv.config();

let cookie;
let t;

const get = (query = '', c = cookie) => request(app).get(`/v1/reports/stock/buy${query ? `?${query}` : ''}`).set('Cookie', c);
const names = (res) => res.body.data.items.map((i) => `${i.productName}${i.sizeLabel ? ` ${i.sizeLabel}` : ''}`);

// WHAT THIS IS: makes a product with one size and returns the size id.
async function size(name, { option = 'M', stock = 0, status = 'active', deleted = false } = {}) {
  const p = await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status) VALUES ($1, $2, 100000, $3) RETURNING id`, [t, name, status]);
  const v = await asShop(
    t,
    `INSERT INTO product_variants (tenant_id, product_id, option1_value, stock, deleted_at) VALUES ($1, $2, $3, $4, ${deleted ? 'now()' : 'NULL'}) RETURNING id`,
    [t, p.rows[0].id, option, stock],
  );
  return { productId: p.rows[0].id, variantId: v.rows[0].id };
}

// WHAT THIS IS: writes one sale row (a negative quantity) dated "daysAgo" days back.
const sale = (variantId, units, daysAgo) =>
  asShop(t, `INSERT INTO inventory_movements (tenant_id, variant_id, type, quantity, created_at)
             VALUES ($1, $2, 'sale', $3, now() - ($4 || ' days')::interval)`, [t, variantId, -units, String(daysAgo)]);

beforeAll(async () => {
  const shop = await signupTestShop('StockBuy');
  cookie = shop.cookie;
  t = shop.tenantId;

  const floralM = await size('Floral dress', { option: 'M', stock: 0 });
  await sale(floralM.variantId, 12, 3);
  // Floral dress L: a second size of the SAME product with plenty left.
  const floralL = await asShop(t, `INSERT INTO product_variants (tenant_id, product_id, option1_value, stock) VALUES ($1, $2, 'L', 20) RETURNING id`, [t, floralM.productId]);
  await sale(floralL.rows[0].id, 5, 3);
  const kitenge = await size('Kitenge top', { option: 'L', stock: 2 });
  await sale(kitenge.variantId, 9, 5);
  const gamma = await size('Gamma bag', { option: null, stock: 1 });
  await sale(gamma.variantId, 4, 2);
  await sale(gamma.variantId, 50, 40);
  const skirt = await size('Ankara skirt', { option: 'M', stock: 3 });
  await sale(skirt.variantId, 3, 1);
  await size('Plain dress', { stock: 0 });
  const draft = await size('Draft top', { stock: 0, status: 'draft' });
  await sale(draft.variantId, 5, 2);
  const old = await size('Old size', { stock: 0, deleted: true });
  await sale(old.variantId, 5, 2);
});

describe('GET /v1/reports/stock/buy', () => {
  // REAL LIFE: the shopping list must show exactly the sizes that need buying, fastest sellers first.
  test('1. lists only low or sold out sizes that sold, fastest first', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.body.error).toBeNull();
    expect(names(res)).toEqual(['Floral dress M', 'Kitenge top L', 'Gamma bag', 'Ankara skirt M']);
  });

  // REAL LIFE: the numbers the owner will order must be right.
  test('2. left, sold and suggested quantities', async () => {
    const items = (await get()).body.data.items;
    expect(items.map((i) => [i.left, i.sold, i.suggested])).toEqual([[0, 12, 12], [2, 9, 7], [1, 4, 3], [3, 3, 1]]);
    expect(items.map((i) => i.status)).toEqual(['sold_out', 'low', 'low', 'low']);
  });

  // REAL LIFE: the big numbers cover the whole list.
  test('3. totals', async () => {
    expect((await get()).body.data.totals).toEqual({ needs: 4, out: 1, low: 3, units: 23 });
  });

  // REAL LIFE: sales older than 30 days must not inflate the suggestion.
  test('4. sales older than 30 days are not counted', async () => {
    const gamma = (await get()).body.data.items.find((i) => i.productName === 'Gamma bag');
    expect(gamma.sold).toBe(4);
    expect(gamma.sizeLabel).toBeNull();
  });

  // REAL LIFE: the Sold out and Running low pills narrow the list, but the totals stay.
  test('5. the filter narrows the rows and keeps the totals', async () => {
    const out = await get('filter=out');
    expect(names(out)).toEqual(['Floral dress M']);
    expect(out.body.data.totals.needs).toBe(4);
    expect(names(await get('filter=low'))).toEqual(['Kitenge top L', 'Gamma bag', 'Ankara skirt M']);
  });

  // REAL LIFE: plenty left, never sold, draft and deleted sizes must not be on a shopping list.
  test('6. sizes that should not be listed are not', async () => {
    const all = names(await get());
    ['Floral dress L', 'Plain dress', 'Draft top', 'Old size'].forEach((n) => expect(all).not.toContain(n));
  });

  // REAL LIFE: a made-up filter must not break the page.
  test('7. an unknown filter shows everything', async () => {
    expect((await get('filter=zzz')).body.data.items.length).toBe(4);
  });

  // REAL LIFE: a brand new shop sees an empty list, not an error.
  test('8. a shop with nothing to buy gets an empty list', async () => {
    const fresh = await signupTestShop('StockBuyEmpty');
    const res = await get('', fresh.cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.totals).toEqual({ needs: 0, out: 0, low: 0, units: 0 });
  });
});
