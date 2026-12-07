/**
 * FILE: apps/api/tests/costs.happy-path.test.js   (Week 31 Day 2, "Add costs" quick list)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/costs.happy-path.test.md : the guide for this file.
 *  - apps/api/src/services/costs.service.js : the list and the save under test.
 *  - apps/api/src/controllers/costs.controller.js, routes/costs.routes.js : the two endpoints.
 *  - apps/api/tests/helpers/orderKit.js, categoryKit.js : makeOrder, asShop, signupTestShop.
 *  - apps/api/src/services/salesStats.service.js : the Sales profit that must change after a backfill.
 *
 * WHY THIS FILE EXISTS: proves on a real database that the list is right, a save fills only blanks, the backfill touches only counted
 *      past sales, nothing is overwritten, saving twice is harmless, and Sales profit appears afterwards.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/costs.happy-path.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the matching function in costs.service.js.
 *
 * THE DATA (shop "CostsHappy"), cents:
 *   Floral dress (product with sizes S and M, both no cost): delivered 2 x 260000, paid 1 x 260000 (no cost); a created order 5 x 260000 (not counted).
 *   Kitenge top (product with a size that already costs 90000): delivered 3 x 100000 with cost 90000 (never listed); 1 x 100000 no cost.
 *   Gamma bag (no product at all): delivered 1 x 400000, no cost.
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { makeOrder, asShop } from './helpers/orderKit.js';

dotenv.config();

let cookie;
let t;
let floralId;
let tenantCost;

const getList = (query = '', c = cookie) => request(app).get(`/v1/costs${query ? `?${query}` : ''}`).set('Cookie', c);
const post = (body, c = cookie) => request(app).post('/v1/costs').set('Cookie', c).send(body);
const lineCosts = async (name) => (await asShop(t, 'SELECT cost_cents FROM order_items WHERE product_name = $1 ORDER BY id', [name])).rows.map((r) => r.cost_cents);

beforeAll(async () => {
  const shop = await signupTestShop('CostsHappy');
  cookie = shop.cookie;
  t = shop.tenantId;

  const floral = await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status) VALUES ($1, 'Floral dress', 260000, 'active') RETURNING id`, [t]);
  floralId = floral.rows[0].id;
  await asShop(t, `INSERT INTO product_variants (tenant_id, product_id, option1_value, stock) VALUES ($1, $2, 'S', 5), ($1, $2, 'M', 5)`, [t, floralId]);
  const kitenge = await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status) VALUES ($1, 'Kitenge top', 100000, 'active') RETURNING id`, [t]);
  await asShop(t, `INSERT INTO product_variants (tenant_id, product_id, option1_value, cost_cents, stock) VALUES ($1, $2, 'M', 90000, 5)`, [t, kitenge.rows[0].id]);

  await makeOrder(t, { status: 'delivered', items: [{ name: 'Floral dress', price: 260000, qty: 2 }] });
  await makeOrder(t, { status: 'paid', items: [{ name: 'Floral dress', price: 260000, qty: 1 }] });
  await makeOrder(t, { status: 'created', items: [{ name: 'Floral dress', price: 260000, qty: 5 }] });
  const k1 = await makeOrder(t, { status: 'delivered', items: [{ name: 'Kitenge top', price: 100000, qty: 3 }] });
  await asShop(t, 'UPDATE order_items SET cost_cents = 90000 WHERE order_id = $1', [k1.orderId]);
  await makeOrder(t, { status: 'delivered', items: [{ name: 'Kitenge top', price: 100000, qty: 1 }] });
  await makeOrder(t, { status: 'delivered', items: [{ name: 'Gamma bag', price: 400000, qty: 1 }] });
  tenantCost = 120000;
});

describe('GET /v1/costs', () => {
  // REAL LIFE: the owner opens Add costs and sees exactly the products that hurt her profit, biggest sellers first.
  test('1. lists counted lines without a cost, grouped by name, biggest first', async () => {
    const res = await getList();
    expect(res.status).toBe(200);
    const { items, list } = res.body.data;
    expect(items.map((i) => i.name)).toEqual(['Floral dress', 'Gamma bag', 'Kitenge top']);
    expect(items[0]).toMatchObject({ name: 'Floral dress', units: 3, priceCents: 260000, futureReady: true });
    expect(items[1]).toMatchObject({ units: 1, futureReady: false });
    expect(items[2]).toMatchObject({ units: 1 });
    expect(list).toMatchObject({ total: 3, page: 1, pages: 1, pageSize: 20 });
  });
  // REAL LIFE: an unpaid order must not make a product look like it needs a cost (the 5 created dresses are not counted).
  test('2. the unpaid order is not counted in units', async () => {
    const res = await getList();
    expect(res.body.data.items[0].units).toBe(3);
  });
  // REAL LIFE: a page past the end after filling the last product must still show a page, not an error.
  test('3. a page past the end moves to the last page', async () => {
    const res = await getList('page=9');
    expect(res.status).toBe(200);
    expect(res.body.data.list.page).toBe(1);
  });
  // REAL LIFE: a shop with nothing missing sees an empty, calm list.
  test('4. a shop with no sales gets an empty list', async () => {
    const empty = await signupTestShop('CostsEmpty');
    const res = await getList('', empty.cookie);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.list).toMatchObject({ total: 0, page: 1, pages: 1 });
  });
});

describe('POST /v1/costs', () => {
  // REAL LIFE: the owner types nothing valid; she gets a clear 400, nothing is saved.
  test('5. a bad body gives 400 validation with details', async () => {
    const res = await post({ items: [{ name: 'Floral dress', costCents: -5 }] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation');
    expect(res.body.error.details['items.0.costCents']).toBeTruthy();
  });
  // REAL LIFE: the owner chooses "future sales only": sizes get the cost, past sales stay blank.
  test('6. backfill false fills the sizes only', async () => {
    const res = await post({ items: [{ name: 'Floral dress', costCents: tenantCost }], backfill: false });
    expect(res.status).toBe(200);
    expect(res.body.data.results[0]).toEqual({ name: 'Floral dress', variantsUpdated: 2, linesFilled: 0, futureReady: true });
    expect(await lineCosts('Floral dress')).toEqual([null, null, null]);
    const sizes = await asShop(t, 'SELECT cost_cents FROM product_variants WHERE product_id = $1', [floralId]);
    expect(sizes.rows.map((r) => r.cost_cents)).toEqual([tenantCost, tenantCost]);
  });
  // REAL LIFE: "Also fill in my past sales" ON: counted past sales get the cost, the unpaid order does not, and profit shows.
  test('7. backfill true fills counted lines only and Sales profit appears', async () => {
    const res = await post({ items: [{ name: 'Floral dress', costCents: tenantCost }, { name: 'Gamma bag', costCents: 300000 }], backfill: true });
    expect(res.status).toBe(200);
    expect(res.body.data.results.find((r) => r.name === 'Floral dress').linesFilled).toBe(2);
    expect(res.body.data.results.find((r) => r.name === 'Gamma bag')).toMatchObject({ linesFilled: 1, variantsUpdated: 0, futureReady: false });
    const costs = (await asShop(t, `SELECT o.status, oi.cost_cents FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.product_name = 'Floral dress' ORDER BY o.status`)).rows;
    expect(costs.find((r) => r.status === 'created').cost_cents).toBeNull();
    expect(costs.filter((r) => r.status !== 'created').every((r) => r.cost_cents === tenantCost)).toBe(true);
    const sales = await request(app).get('/v1/sales?period=all').set('Cookie', cookie);
    expect(sales.body.data.profit.profitCents).toBeGreaterThan(0);
  });
  // REAL LIFE: a cost the owner typed carefully long ago must never be overwritten by a quick list.
  test('8. existing costs are never overwritten', async () => {
    await post({ items: [{ name: 'Kitenge top', costCents: 1 }], backfill: true });
    const lines = (await asShop(t, `SELECT quantity, cost_cents FROM order_items WHERE product_name = 'Kitenge top' ORDER BY quantity DESC`)).rows;
    expect(lines.map((l) => l.cost_cents)).toEqual([90000, 1]);
    const size = await asShop(t, `SELECT cost_cents FROM product_variants v JOIN products p ON p.id = v.product_id WHERE p.name = 'Kitenge top'`);
    expect(size.rows[0].cost_cents).toBe(90000);
  });
  // REAL LIFE: tapping Save twice (slow phone) must not change anything the second time.
  test('9. saving the same list again changes nothing', async () => {
    const res = await post({ items: [{ name: 'Floral dress', costCents: 5 }], backfill: true });
    expect(res.body.data.results[0]).toMatchObject({ variantsUpdated: 0, linesFilled: 0 });
    expect(await lineCosts('Floral dress')).not.toContain(5);
  });
  // REAL LIFE: once every product has a cost (Kitenge top's blank line was filled in test 8), the list is empty.
  test('10. the filled products are gone from the list afterwards', async () => {
    const res = await getList();
    expect(res.body.data.items.map((i) => i.name)).toEqual([]);
  });
  // REAL LIFE: a name that matches nothing must not break the whole save.
  test('11. an unknown name saves quietly with zeros', async () => {
    const res = await post({ items: [{ name: 'Nothing like this', costCents: 5 }], backfill: true });
    expect(res.status).toBe(200);
    expect(res.body.data.results[0]).toEqual({ name: 'Nothing like this', variantsUpdated: 0, linesFilled: 0, futureReady: false });
  });
});
