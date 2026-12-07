/**
 * FILE: apps/api/tests/customers.happy-path.test.js   (Week 31 Day 2, Customers page)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/customers.happy-path.test.md : the guide for this file.
 *  - apps/api/src/services/customers.service.js, controllers/customers.controller.js, routes/customers.routes.js : the code under test.
 *  - apps/api/tests/helpers/orderKit.js, categoryKit.js : asShop, signupTestShop.
 *
 * WHY THIS FILE EXISTS: proves on a real database that only customers with a paid order are listed, the totals, the new, repeat and gone quiet
 *      flags, the sorts, search, filters and the customer page are right.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/customers.happy-path.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the matching part of customers.service.js.
 *
 * THE DATA (shop "Customers"), money in cents, days are "days ago":
 *   Wanjiru Kamau 254712345678: paid orders 100000 (90), 150000 (20), 200000 (2) -> 3 orders, 450000, repeat, not new, not quiet.
 *   Achieng Otieno 254722198450: paid 300000 (100) and delivered 100000 (80) -> 2 orders, 400000, repeat, quiet.
 *   Faith Njeri 254733504112: delivered 45000 (3), plus an unpaid cart 999999 (1) and a cancelled 500000 (1) that must NOT count -> new only.
 *   Mercy Atieno 254701886230: paid 93000 (70) -> quiet only.
 *   Ghost 254700000001: only an unpaid cart -> not listed. Chatter 254700000002: no orders -> not listed.
 *   Totals: all 4, new 1, repeat 2, quiet 2.
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { asShop } from './helpers/orderKit.js';

dotenv.config();

let cookie;
let t;
const ids = {};

const get = (path = '', c = cookie) => request(app).get(`/v1/customers${path}`).set('Cookie', c);
const names = (res) => res.body.data.items.map((i) => i.name);

// WHAT THIS IS: makes a customer and returns the id.
async function customer(name, phone) {
  const r = await asShop(t, `INSERT INTO customers (tenant_id, phone, name) VALUES ($1, $2, $3) RETURNING id`, [t, phone, name]);
  return r.rows[0].id;
}

// WHAT THIS IS: writes one order dated "daysAgo" days back, with one item, and returns the order id.
async function order(customerId, status, totalCents, daysAgo, product = 'Floral dress') {
  const o = await asShop(
    t,
    `INSERT INTO orders (tenant_id, customer_id, status, total_cents, created_at)
     VALUES ($1, $2, $3, $4, now() - ($5 || ' days')::interval) RETURNING id`,
    [t, customerId, status, totalCents, String(daysAgo)],
  );
  await asShop(
    t,
    `INSERT INTO order_items (tenant_id, order_id, product_name, variant_label, unit_price_cents, quantity) VALUES ($1, $2, $3, 'M', $4, 1)`,
    [t, o.rows[0].id, product, totalCents],
  );
  return o.rows[0].id;
}

beforeAll(async () => {
  const shop = await signupTestShop('Customers');
  cookie = shop.cookie;
  t = shop.tenantId;

  ids.wanjiru = await customer('Wanjiru Kamau', '254712345678');
  await order(ids.wanjiru, 'paid', 100000, 90);
  await order(ids.wanjiru, 'sent', 150000, 20, 'Kitenge top');
  await order(ids.wanjiru, 'packed', 200000, 2, 'Gamma bag');

  ids.achieng = await customer('Achieng Otieno', '254722198450');
  await order(ids.achieng, 'paid', 300000, 100);
  await order(ids.achieng, 'delivered', 100000, 80);

  ids.faith = await customer('Faith Njeri', '254733504112');
  await order(ids.faith, 'delivered', 45000, 3);
  await order(ids.faith, 'created', 999999, 1);
  await order(ids.faith, 'cancelled', 500000, 1);

  ids.mercy = await customer('Mercy Atieno', '254701886230');
  await order(ids.mercy, 'paid', 93000, 70);

  ids.ghost = await customer('Ghost', '254700000001');
  await order(ids.ghost, 'created', 12345, 5);
  ids.chatter = await customer('Chatter', '254700000002');
});

describe('GET /v1/customers', () => {
  // REAL LIFE: only people who really paid are customers, biggest spenders first.
  test('1. lists customers with a paid order, biggest spenders first', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.body.error).toBeNull();
    expect(names(res)).toEqual(['Wanjiru Kamau', 'Achieng Otieno', 'Mercy Atieno', 'Faith Njeri']);
  });

  // REAL LIFE: the money and counts must be right, and unpaid or cancelled orders must not count.
  test('2. orders and spent count only paid orders', async () => {
    const items = (await get()).body.data.items;
    const by = (n) => items.find((i) => i.name === n);
    expect(by('Wanjiru Kamau')).toMatchObject({ orders: 3, spentCents: 450000 });
    expect(by('Achieng Otieno')).toMatchObject({ orders: 2, spentCents: 400000 });
    expect(by('Faith Njeri')).toMatchObject({ orders: 1, spentCents: 45000 });
    expect(by('Mercy Atieno')).toMatchObject({ orders: 1, spentCents: 93000 });
  });

  // REAL LIFE: the four tiles on the page.
  test('3. the tile numbers', async () => {
    expect((await get()).body.data.totals).toEqual({ all: 4, new: 1, repeat: 2, quiet: 2 });
  });

  // REAL LIFE: the flags decide the badges and the Gone quiet list the owner will message.
  test('4. new, repeat and gone quiet flags', async () => {
    const items = (await get()).body.data.items;
    const flags = (n) => { const i = items.find((x) => x.name === n); return [i.isNew, i.isRepeat, i.isQuiet]; };
    expect(flags('Wanjiru Kamau')).toEqual([false, true, false]);
    expect(flags('Achieng Otieno')).toEqual([false, true, true]);
    expect(flags('Faith Njeri')).toEqual([true, false, false]);
    expect(flags('Mercy Atieno')).toEqual([false, false, true]);
  });

  // REAL LIFE: tapping a tile narrows the list; the tile numbers do not change.
  test('5. the filters', async () => {
    expect(names(await get('?filter=new'))).toEqual(['Faith Njeri']);
    expect(names(await get('?filter=repeat'))).toEqual(['Wanjiru Kamau', 'Achieng Otieno']);
    const quiet = await get('?filter=quiet');
    expect(names(quiet)).toEqual(['Achieng Otieno', 'Mercy Atieno']);
    expect(quiet.body.data.totals.all).toBe(4);
    expect(quiet.body.data.list.total).toBe(2);
  });

  // REAL LIFE: the sort box.
  test('6. the sorts', async () => {
    expect(names(await get('?sort=orders'))).toEqual(['Wanjiru Kamau', 'Achieng Otieno', 'Mercy Atieno', 'Faith Njeri']);
    expect(names(await get('?sort=recent'))).toEqual(['Wanjiru Kamau', 'Faith Njeri', 'Mercy Atieno', 'Achieng Otieno']);
    expect(names(await get('?sort=name'))).toEqual(['Achieng Otieno', 'Faith Njeri', 'Mercy Atieno', 'Wanjiru Kamau']);
  });

  // REAL LIFE: search by name or by the phone the owner types (0712...), and the tiles stay the same.
  test('7. search by name or phone keeps the tile numbers', async () => {
    const byName = await get('?q=wanj');
    expect(names(byName)).toEqual(['Wanjiru Kamau']);
    expect(byName.body.data.totals.all).toBe(4);
    expect(names(await get('?q=0712%20345'))).toEqual(['Wanjiru Kamau']);
    expect(names(await get('?q=254722'))).toEqual(['Achieng Otieno']);
    expect(names(await get('?q=zzzz'))).toEqual([]);
    expect(names(await get('?q=%25'))).toEqual([]);
  });

  // REAL LIFE: a made-up word or a page past the end must not break the page.
  test('8. unknown words and a page past the end', async () => {
    expect((await get('?filter=zzz&sort=zzz')).body.data.items.length).toBe(4);
    const far = await get('?page=99');
    expect(far.status).toBe(200);
    expect(far.body.data.list).toMatchObject({ page: 1, pages: 1, total: 4, pageSize: 20 });
  });

  // REAL LIFE: (WhatsApp message) the button on a row can name the customer's last order: its number, date and items.
  test('10. each list item carries the last paid order', async () => {
    const items = (await get()).body.data.items;
    const by = (n) => items.find((i) => i.name === n);
    // Wanjiru's newest is the packed order of 2 days ago, bought as Gamma bag (M); Faith's cancelled and unpaid orders are not counted.
    expect(by('Wanjiru Kamau').lastOrder).toMatchObject({ items: 'Gamma bag (M)' });
    expect(by('Wanjiru Kamau').lastOrder.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(new Date(by('Wanjiru Kamau').lastOrder.createdAt).getTime()).toBe(new Date(by('Wanjiru Kamau').lastOrderAt).getTime());
    expect(by('Faith Njeri').lastOrder.items).toMatch(/\(M\)$/);
    expect(by('Mercy Atieno').lastOrder).not.toBeNull();
  });

  // REAL LIFE: a new shop sees an empty list, not an error.
  test('9. a shop with no customers gets an empty list', async () => {
    const fresh = await signupTestShop('CustomersEmpty');
    const res = await get('', fresh.cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.totals).toEqual({ all: 0, new: 0, repeat: 0, quiet: 0 });
  });
});

describe('GET /v1/customers/:id', () => {
  // REAL LIFE: the customer page: who they are, their numbers and their newest orders first.
  test('10. one customer with stats and orders, newest first', async () => {
    const res = await get(`/${ids.wanjiru}`);
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.customer).toMatchObject({ name: 'Wanjiru Kamau', phone: '254712345678' });
    expect(d.stats).toMatchObject({ orders: 3, spentCents: 450000, isRepeat: true, isQuiet: false });
    expect(d.orders.map((o) => o.totalCents)).toEqual([200000, 150000, 100000]);
    expect(d.orders[0].items).toBe('Gamma bag (M)');
  });

  // REAL LIFE: the page shows real orders (including a cancelled one) but never an unpaid cart.
  test('11. unpaid carts are not shown, cancelled orders are, and they do not count', async () => {
    const d = (await get(`/${ids.faith}`)).body.data;
    expect(d.orders.map((o) => o.status)).toEqual(['cancelled', 'delivered']);
    expect(d.stats).toMatchObject({ orders: 1, spentCents: 45000, isNew: true });
  });

  // REAL LIFE: someone who never paid has a page with zeros.
  test('12. a customer who never paid has zero stats and no orders', async () => {
    const d = (await get(`/${ids.chatter}`)).body.data;
    expect(d.stats).toMatchObject({ orders: 0, spentCents: 0, isNew: false, isRepeat: false, isQuiet: false });
    expect(d.orders).toEqual([]);
    expect((await get(`/${ids.ghost}`)).body.data.orders).toEqual([]);
  });

  // REAL LIFE: a mistyped or made-up id is a calm 404.
  test('13. a bad or unknown id is 404', async () => {
    const bad = await get('/not-a-uuid');
    expect(bad.status).toBe(404);
    expect(bad.body).toEqual({ data: null, error: { code: 'not_found', message: 'That customer was not found' } });
    expect((await get('/7f8d2c1e-4a5b-4c6d-8e9f-0a1b2c3d4e5f')).status).toBe(404);
  });
});
