// =============================================================================
// FILE: apps/api/tests/today.happy-path.test.js   (Week 31 Day 1, the "Needs you today" page, API part)
// =============================================================================
//
// RELATED FILES
//   - apps/api/docs/tests/today.happy-path.test.md ... this file's guide
//   - apps/api/src/services/today.service.js .......... the SQL under test
//   - apps/api/src/controllers/today.controller.js, apps/api/src/routes/today.routes.js, apps/api/src/app.js
//   - apps/api/tests/helpers/orderKit.js (makeOrder, asShop) and categoryKit.js (signupTestShop): the shop builders
//   - apps/api/tests/today.shape.test.js ............... the pure rules
//
// WHY THIS FILE EXISTS   Runs GET /v1/today against a real database with a real signed-in shop, so the four SQL reads
//   are proven to pick the right rows and to agree with the numbers the Overview already shows.
// WHY IMPORTANT          The page is the owner's morning to-do list; a wrong row sends her to the wrong place.
// DANGER                 Needs the test database (DATABASE_URL) with migrations up to 043.
// HOW TO USE             cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/today.happy-path.test.js --runInBand
// WHEN SOMETHING GOES WRONG   See the guide. A count that disagrees with the Overview means a rule drifted in today.service.js.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { makeOrder, asShop } from './helpers/orderKit.js';

dotenv.config();

let cookie;
let emptyCookie;
let bigCookie;

// WHAT THIS IS: makes a customer for a shop and returns its id (conversations need one).
async function makeCustomer(tenantId, name, phone) {
  const r = await asShop(tenantId, `INSERT INTO customers (tenant_id, phone, name, channel) VALUES ($1, $2, $3, 'whatsapp') RETURNING id`, [tenantId, phone, name]);
  return r.rows[0].id;
}

// WHAT THIS IS: makes a chat with the given status and messages (oldest first). direction is 'inbound' or 'outbound'.
async function makeChat(tenantId, name, phone, status, messages) {
  const customerId = await makeCustomer(tenantId, name, phone);
  const c = await asShop(tenantId, `INSERT INTO conversations (tenant_id, customer_id, status) VALUES ($1, $2, $3) RETURNING id`, [tenantId, customerId, status]);
  const id = c.rows[0].id;
  let minutesAgo = 100;
  for (const m of messages) {
    await asShop(
      tenantId,
      `INSERT INTO messages (tenant_id, conversation_id, direction, body, sender, created_at)
       VALUES ($1, $2, $3, $4, $5, now() - ($6 || ' minutes')::interval)`,
      [tenantId, id, m.direction, m.body, m.direction === 'inbound' ? 'customer' : 'owner', String(minutesAgo)]
    );
    minutesAgo -= 10;
  }
  return id;
}

// WHAT THIS IS: makes a product with sizes (each size is a stock number). status defaults to active.
async function makeProduct(tenantId, name, stocks, status = 'active') {
  const p = await asShop(tenantId, `INSERT INTO products (tenant_id, name, price_cents, status) VALUES ($1, $2, 100000, $3) RETURNING id`, [tenantId, name, status]);
  // Each size needs its own name (the database refuses two identical sizes on one product): Size 1, Size 2, ...
  for (const [index, stock] of stocks.entries()) {
    await asShop(tenantId, `INSERT INTO product_variants (tenant_id, product_id, option1_value, stock) VALUES ($1, $2, $3, $4)`, [tenantId, p.rows[0].id, `Size ${index + 1}`, stock]);
  }
  return p.rows[0].id;
}

const get = (c = cookie) => request(app).get('/v1/today').set('Cookie', c);

beforeAll(async () => {
  const shop = await signupTestShop('TodayHP');
  cookie = shop.cookie;
  const t = shop.tenantId;

  // PACK: two paid orders (Mary older, John newer); packed, created and cancelled orders must NOT be listed.
  const mary = await makeOrder(t, { status: 'paid', name: 'Mary', items: [{ name: 'Dress', price: 150000, qty: 2 }] });
  await asShop(t, `UPDATE orders SET created_at = now() - interval '2 days' WHERE id = $1`, [mary.orderId]);
  await makeOrder(t, { status: 'paid', name: 'John', items: [{ name: 'Bag', price: 140000, qty: 1 }] });
  await makeOrder(t, { status: 'packed', name: 'Packed Pat', items: [{ name: 'Hat', price: 20000, qty: 1 }] });
  await makeOrder(t, { status: 'created', name: 'Unpaid Uma', items: [{ name: 'Ghost', price: 20000, qty: 1 }] });
  await makeOrder(t, { status: 'cancelled', name: 'Cancelled Cy', items: [{ name: 'Ghost', price: 20000, qty: 1 }] });

  // REPLY: Brian's last message is his (listed); Esther was answered (not listed); Rita's chat is resolved (not listed).
  await makeChat(t, 'Brian', '254700000001', 'open', [{ direction: 'inbound', body: 'Is the red dress still there?' }]);
  await makeChat(t, 'Esther', '254700000002', 'open', [{ direction: 'inbound', body: 'Hi' }, { direction: 'outbound', body: 'Yes, come by' }]);
  await makeChat(t, 'Rita', '254700000003', 'resolved', [{ direction: 'inbound', body: 'Thanks' }]);

  // LOW: Nearly gone (2 in total across sizes, listed), Gone (0, listed), Plenty (10), Draft gone (not on sale), No sizes (not counted).
  await makeProduct(t, 'Nearly gone', [1, 1]);
  await makeProduct(t, 'Gone', [0]);
  await makeProduct(t, 'Plenty', [10]);
  await makeProduct(t, 'Draft gone', [0], 'draft');
  await makeProduct(t, 'No sizes', []);

  // COST: Linen set sold 4 with no cost (listed); Costed dress has a cost (not listed); Old shoes sold 40 days ago (not listed).
  await makeOrder(t, { status: 'delivered', items: [{ name: 'Linen set', price: 90000, qty: 4 }] });
  const costed = await makeOrder(t, { status: 'delivered', items: [{ name: 'Costed dress', price: 90000, qty: 1 }] });
  await asShop(t, `UPDATE order_items SET cost_cents = 40000 WHERE order_id = $1`, [costed.orderId]);
  const old = await makeOrder(t, { status: 'delivered', items: [{ name: 'Old shoes', price: 90000, qty: 1 }] });
  await asShop(t, `UPDATE orders SET created_at = now() - interval '40 days' WHERE id = $1`, [old.orderId]);

  emptyCookie = (await signupTestShop('TodayEmpty')).cookie;

  // BIG: 22 paid orders, to prove the 20 row cap while the count stays exact.
  const big = await signupTestShop('TodayBig');
  bigCookie = big.cookie;
  for (let i = 0; i < 22; i += 1) {
    await makeOrder(big.tenantId, { status: 'paid', name: `Buyer ${i}`, items: [{ name: 'Sock', price: 1000, qty: 1 }] });
  }
}, 60000);

describe('GET /v1/today', () => {
  // REAL LIFE: the owner sees exactly the paid orders waiting, oldest first, with who and how much.
  test('1. pack lists only paid orders, the one that waited longest first', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.body.error).toBeNull();
    const pack = res.body.data.items.filter((i) => i.kind === 'pack');
    expect(pack.map((p) => p.customerName)).toEqual(['Mary', 'John']);
    expect(pack[0].totalCents).toBe(300000);
    expect(pack[0].itemCount).toBe(2);
    expect(res.body.data.counts.pack).toBe(2);
  });

  // REAL LIFE: a customer who was already answered must not show as waiting.
  test('2. reply lists only open chats where the customer spoke last', async () => {
    const res = await get();
    const reply = res.body.data.items.filter((i) => i.kind === 'reply');
    expect(reply).toHaveLength(1);
    expect(reply[0].customerName).toBe('Brian');
    expect(reply[0].lastMessage).toBe('Is the red dress still there?');
    expect(res.body.data.counts.reply).toBe(1);
  });

  // REAL LIFE: only products on sale that you count, judged on the total across sizes, emptiest first.
  test('3. low lists active counted products at 0 to 3 in total, emptiest first', async () => {
    const res = await get();
    const low = res.body.data.items.filter((i) => i.kind === 'low');
    expect(low.map((l) => [l.name, l.stock, l.state])).toEqual([['Gone', 0, 'out'], ['Nearly gone', 2, 'low']]);
    expect(res.body.data.counts.low).toBe(2);
  });

  // REAL LIFE: profit is unknown only for sales without a cost, in the last 30 days.
  test('4. cost lists items sold in 30 days with no cost saved, with the units', async () => {
    const res = await get();
    const cost = res.body.data.items.filter((i) => i.kind === 'cost');
    // Every real sale with no cost counts: Linen set (4), Dress (2), then Bag and Hat (1 each, by name). Unpaid, cancelled,
    // costed (Costed dress) and old (Old shoes) sales never appear.
    expect(cost.map((c) => [c.name, c.units])).toEqual([['Linen set', 4], ['Dress', 2], ['Bag', 1], ['Hat', 1]]);
    expect(res.body.data.counts.cost).toBe(4);
  });

  // REAL LIFE: the owner must never see "3 waiting" on the Overview and 2 rows here.
  test('5. the counts agree with the numbers the Overview already shows', async () => {
    const today = (await get()).body.data;
    const overview = (await request(app).get('/v1/dashboard').set('Cookie', cookie)).body.data;
    expect(today.counts.pack).toBe(overview.ordersWaiting);
    expect(today.counts.reply).toBe(overview.waitingReplies);
    expect(today.counts.low).toBe(overview.stockAttention.low + overview.stockAttention.soldOut);
  });

  // REAL LIFE: the All tile adds up.
  test('6. counts.all is the four counts added together', async () => {
    const { counts } = (await get()).body.data;
    expect(counts.all).toBe(counts.pack + counts.reply + counts.low + counts.cost);
    expect(counts.all).toBe(9); // 2 to pack + 1 reply + 2 low + 4 sold without a cost
  });

  // REAL LIFE: a customer's phone number never travels to the page.
  test('7. no phone numbers are in the answer', async () => {
    const text = JSON.stringify((await get()).body);
    expect(text).not.toContain('2547000000');
  });

  // REAL LIFE: a new shop sees a calm "nothing needs you".
  test('8. a shop with nothing waiting gets zeros and no items', async () => {
    const res = await get(emptyCookie);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ counts: { all: 0, pack: 0, reply: 0, low: 0, cost: 0 }, items: [] });
  });

  // REAL LIFE: a busy shop gets a small answer and the true number.
  test('9. each kind is capped at 20 rows while the count stays exact', async () => {
    const res = await get(bigCookie);
    expect(res.body.data.items.filter((i) => i.kind === 'pack')).toHaveLength(20);
    expect(res.body.data.counts.pack).toBe(22);
  });

  // REAL LIFE: a logged-out visitor must learn nothing.
  test('10. no login cookie gives 401 and no data', async () => {
    const res = await request(app).get('/v1/today');
    expect(res.status).toBe(401);
    expect(res.body.data ?? null).toBeNull();
  });
});
