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
async function makeChat(tenantId, name, phone, status, messages, startMinutes = 100) {
  const customerId = await makeCustomer(tenantId, name, phone);
  const c = await asShop(tenantId, `INSERT INTO conversations (tenant_id, customer_id, status) VALUES ($1, $2, $3) RETURNING id`, [tenantId, customerId, status]);
  const id = c.rows[0].id;
  let minutesAgo = startMinutes;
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
    expect(res.body.data).toEqual({
      counts: { all: 0, pack: 0, reply: 0, low: 0, cost: 0 },
      items: [],
      // (Week 31 Day 1) the answer also carries the list block and the (empty) category menu
      list: { filter: 'all', total: null, page: 1, pages: 1, pageSize: 20 },
      categories: [],
    });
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

// =============================================================================
// (Week 31 Day 1, Today page: search, sort, pills, category and pages) tests 11 to 26
// =============================================================================
// A SECOND shop ("TodayFilters") with its own hand-made data, so the first shop's counts above are not disturbed.
//   Orders to pack: Mary (3 days old, KES 6,000 shoes), John (today, a dress), Zed (today, a thing no product matches).
//   Chats: Carol (2 hours), Dan (3 days), Eve (5 minutes). Products: Alpha shoes (category A, 1 left), Beta dress (category B, 0 left),
//   Gamma bag (no category, 2 left). Sold without a cost: Alpha shoes, Beta dress, Mystery thing (1 each), Gamma bag (3), Old line (10 days ago).
let fCookie;
let catA;
let catB;

// WHAT THIS IS: the same call as get(), with a query string. Real life: getQ(fCookie, 'filter=pack&sort=newest').
const getQ = (c, query) => request(app).get(`/v1/today?${query}`).set('Cookie', c);

// WHAT THIS IS: the names of the rows of one kind, in the order the answer gave them.
const names = (res, kind) =>
  res.body.data.items.filter((i) => i.kind === kind).map((i) => i.customerName ?? i.name);

beforeAll(async () => {
  const shop = await signupTestShop('TodayFilters');
  fCookie = shop.cookie;
  const t = shop.tenantId;

  // Two real categories (the app's own list). Real life: Womens fashion and Shoes.
  const list = (await request(app).get('/v1/categories')).body.data;
  catA = list[0];
  catB = list[1];

  // Products and stock.
  const alpha = await makeProduct(t, 'Alpha shoes', [1]);
  const beta = await makeProduct(t, 'Beta dress', [0]);
  await makeProduct(t, 'Gamma bag', [2]);
  await asShop(t, 'UPDATE products SET category_id = $1 WHERE id = $2', [catA.id, alpha]);
  await asShop(t, 'UPDATE products SET category_id = $1 WHERE id = $2', [catB.id, beta]);

  // Orders to pack.
  const mary = await makeOrder(t, { status: 'paid', name: 'Mary', items: [{ name: 'Alpha shoes', price: 600000, qty: 1 }] });
  await asShop(t, `UPDATE orders SET created_at = now() - interval '3 days' WHERE id = $1`, [mary.orderId]);
  await makeOrder(t, { status: 'paid', name: 'John', items: [{ name: 'Beta dress', price: 100000, qty: 1 }] });
  await new Promise((resolve) => setTimeout(resolve, 20)); // so Zed is clearly newer than John
  await makeOrder(t, { status: 'paid', name: 'Zed', items: [{ name: 'Mystery thing', price: 100000, qty: 1 }] });

  // Sold without a cost.
  await makeOrder(t, { status: 'delivered', items: [{ name: 'Gamma bag', price: 50000, qty: 3 }] });
  const oldLine = await makeOrder(t, { status: 'delivered', items: [{ name: 'Old line', price: 50000, qty: 1 }] });
  await asShop(t, `UPDATE orders SET created_at = now() - interval '10 days' WHERE id = $1`, [oldLine.orderId]);

  // Chats (startMinutes = how long ago the message was written).
  await makeChat(t, 'Carol', '254700000011', 'open', [{ direction: 'inbound', body: 'Do you have size 8?' }], 120);
  await makeChat(t, 'Dan', '254700000012', 'open', [{ direction: 'inbound', body: 'hello' }], 4320);
  await makeChat(t, 'Eve', '254700000013', 'open', [{ direction: 'inbound', body: 'Price please' }], 5);
}, 60000);

describe('GET /v1/today with search, sort, pills, category and pages', () => {
  // REAL LIFE: looking for one customer's parcel.
  test('11. searching orders finds a customer name or an item name, ignoring capital letters', async () => {
    expect(names(await getQ(fCookie, 'filter=pack&q=mary'), 'pack')).toEqual(['Mary']);
    expect(names(await getQ(fCookie, 'filter=pack&q=BETA'), 'pack')).toEqual(['John']);
    const none = await getQ(fCookie, 'filter=pack&q=zzz');
    expect(none.body.data.items).toEqual([]);
    expect(none.body.data.list.total).toBe(0);
  });

  // REAL LIFE: the tiles must not change while you search.
  test('12. searching never changes the tile counts', async () => {
    const res = await getQ(fCookie, 'filter=pack&q=zzz');
    // pack 3 (Mary, John, Zed), reply 3 (Carol, Dan, Eve), low 3 (Beta 0, Alpha 1, Gamma 2 left), cost 5 (Alpha, Beta, Mystery, Gamma, Old line)
    expect(res.body.data.counts).toEqual({ all: 14, pack: 3, reply: 3, low: 3, cost: 5 });
  });

  // REAL LIFE: "who asked about size 8?"
  test('13. searching chats looks at the name and the last message', async () => {
    expect(names(await getQ(fCookie, 'filter=reply&q=size 8'), 'reply')).toEqual(['Carol']);
    expect(names(await getQ(fCookie, 'filter=reply&q=dan'), 'reply')).toEqual(['Dan']);
  });

  // REAL LIFE: "which bag is low?"
  test('14. searching low stock and costs looks at the product name', async () => {
    expect(names(await getQ(fCookie, 'filter=low&q=gamma'), 'low')).toEqual(['Gamma bag']);
    expect(names(await getQ(fCookie, 'filter=cost&q=bag'), 'cost')).toEqual(['Gamma bag']);
  });

  // REAL LIFE: typing a percent sign must not match everything.
  test('15. a percent sign or underscore in the search is a plain letter', async () => {
    expect((await getQ(fCookie, 'filter=pack&q=%25')).body.data.items).toEqual([]);
    expect((await getQ(fCookie, 'filter=pack&q=_')).body.data.items).toEqual([]);
  });

  // REAL LIFE: "newest first" and "A to Z" for orders.
  test('16. orders sort oldest first by default, newest first, or by name', async () => {
    expect(names(await getQ(fCookie, 'filter=pack'), 'pack')).toEqual(['Mary', 'John', 'Zed']);
    expect(names(await getQ(fCookie, 'filter=pack&sort=newest'), 'pack')).toEqual(['Zed', 'John', 'Mary']);
    expect(names(await getQ(fCookie, 'filter=pack&sort=name'), 'pack')).toEqual(['John', 'Mary', 'Zed']);
  });

  // REAL LIFE: stock sorts emptiest first, or A to Z. Costs: most units first, or A to Z.
  test('17. low stock and costs sort by their own words', async () => {
    // Emptiest first: Beta dress (0), Alpha shoes (1), Gamma bag (2).
    expect(names(await getQ(fCookie, 'filter=low'), 'low')).toEqual(['Beta dress', 'Alpha shoes', 'Gamma bag']);
    expect(names(await getQ(fCookie, 'filter=low&sort=name'), 'low')).toEqual(['Alpha shoes', 'Beta dress', 'Gamma bag']);
    expect(names(await getQ(fCookie, 'filter=cost'), 'cost')[0]).toBe('Gamma bag');
    expect(names(await getQ(fCookie, 'filter=cost&sort=name'), 'cost')[0]).toBe('Alpha shoes');
  });

  // REAL LIFE: a hacker types SQL in the sort. The page must still open with the normal order.
  test('18. a made-up or dangerous sort word falls back to the default and is never run', async () => {
    const res = await getQ(fCookie, 'filter=pack&sort=created_at;DROP TABLE orders');
    expect(res.status).toBe(200);
    expect(names(res, 'pack')).toEqual(['Mary', 'John', 'Zed']);
  });

  // REAL LIFE: the orders pills.
  test('19. order pills: waiting 2+ days, paid today, big orders', async () => {
    expect(names(await getQ(fCookie, 'filter=pack&pill=old'), 'pack')).toEqual(['Mary']);
    const today = names(await getQ(fCookie, 'filter=pack&pill=today'), 'pack');
    expect(today).toEqual(expect.arrayContaining(['John', 'Zed']));
    expect(today).not.toContain('Mary');
    expect(names(await getQ(fCookie, 'filter=pack&pill=big'), 'pack')).toEqual(['Mary']);
  });

  // REAL LIFE: the message pills.
  test('20. message pills: over an hour, wrote today, over a day', async () => {
    const hour = names(await getQ(fCookie, 'filter=reply&pill=hour'), 'reply');
    expect(hour).toEqual(expect.arrayContaining(['Carol', 'Dan']));
    expect(hour).not.toContain('Eve');
    expect(names(await getQ(fCookie, 'filter=reply&pill=old'), 'reply')).toEqual(['Dan']);
    const today = names(await getQ(fCookie, 'filter=reply&pill=today'), 'reply');
    expect(today).toContain('Eve');
    expect(today).not.toContain('Dan');
  });

  // REAL LIFE: the stock and cost pills.
  test('21. stock pills: sold out, running low, last one; cost pills: 3 or more, this week', async () => {
    expect(names(await getQ(fCookie, 'filter=low&pill=out'), 'low')).toEqual(['Beta dress']);
    expect(names(await getQ(fCookie, 'filter=low&pill=low'), 'low')).toEqual(['Alpha shoes', 'Gamma bag']);
    expect(names(await getQ(fCookie, 'filter=low&pill=last'), 'low')).toEqual(['Alpha shoes']);
    expect(names(await getQ(fCookie, 'filter=cost&pill=many'), 'cost')).toEqual(['Gamma bag']);
    const week = names(await getQ(fCookie, 'filter=cost&pill=week'), 'cost');
    expect(week).toContain('Gamma bag');
    expect(week).not.toContain('Old line');
  });

  // REAL LIFE: "today I attend to shoes."
  test('22. a category narrows orders, low stock and costs; "none" means no category', async () => {
    expect(names(await getQ(fCookie, `filter=pack&category=${catA.slug}`), 'pack')).toEqual(['Mary']);
    expect(names(await getQ(fCookie, `filter=low&category=${catB.slug}`), 'low')).toEqual(['Beta dress']);
    expect(names(await getQ(fCookie, 'filter=low&category=none'), 'low')).toEqual(['Gamma bag']);
    const noneCost = names(await getQ(fCookie, 'filter=cost&category=none'), 'cost');
    expect(noneCost).toEqual(expect.arrayContaining(['Gamma bag', 'Mystery thing', 'Old line']));
    expect(noneCost).not.toContain('Alpha shoes');
    // an order matches when ANY of its items is in the category: John's dress is category B
    expect(names(await getQ(fCookie, `filter=pack&category=${catB.slug}`), 'pack')).toEqual(['John']);
  });

  // REAL LIFE: a chat has no product, so choosing a category must not hide chats.
  test('23. a category is ignored for chats', async () => {
    const res = await getQ(fCookie, `filter=reply&category=${catA.slug}`);
    expect(names(res, 'reply')).toHaveLength(3);
  });

  // REAL LIFE: the category menu shows how many jobs each category has, "No category" last.
  test('24. categories lists each category with its count for orders, low stock and costs, and nothing for chats', async () => {
    const low = (await getQ(fCookie, 'filter=low')).body.data.categories;
    expect(low).toHaveLength(3);
    expect(low[low.length - 1]).toEqual({ slug: 'none', name: 'No category', count: 1 });
    expect(low.find((c) => c.slug === catA.slug).count).toBe(1);
    expect(low.find((c) => c.slug === catB.slug).count).toBe(1);
    const pack = (await getQ(fCookie, 'filter=pack')).body.data.categories;
    expect(pack.find((c) => c.slug === 'none').count).toBe(1); // Zed's Mystery thing
    expect((await getQ(fCookie, 'filter=reply')).body.data.categories).toEqual([]);
    expect((await getQ(fCookie, 'filter=all')).body.data.categories).toEqual([]);
  });

  // REAL LIFE: 22 paid orders make two pages of 20 and 2.
  test('25. pages hold 20 rows, say how many there are, and a page past the end moves to the last page', async () => {
    const one = await getQ(bigCookie, 'filter=pack');
    expect(one.body.data.items).toHaveLength(20);
    expect(one.body.data.list).toEqual({ filter: 'pack', total: 22, page: 1, pages: 2, pageSize: 20 });
    const two = await getQ(bigCookie, 'filter=pack&page=2');
    expect(two.body.data.items).toHaveLength(2);
    expect(two.body.data.list.page).toBe(2);
    const far = await getQ(bigCookie, 'filter=pack&page=99');
    expect(far.body.data.list.page).toBe(2);
    expect(far.body.data.items).toHaveLength(2);
    const bad = await getQ(bigCookie, 'filter=pack&page=abc');
    expect(bad.body.data.list.page).toBe(1);
  });

  // REAL LIFE: pages 1 and 2 must not repeat or skip an order.
  test('26. two pages together hold every order exactly once', async () => {
    const a = (await getQ(bigCookie, 'filter=pack&page=1')).body.data.items.map((i) => i.id);
    const b = (await getQ(bigCookie, 'filter=pack&page=2')).body.data.items.map((i) => i.id);
    expect(new Set([...a, ...b]).size).toBe(22);
  });

  // REAL LIFE: "All" mixes the kinds, so it cannot page; search still works across all kinds.
  test('27. all shows each kind\'s first rows, a search narrows every kind, and the list has no total', async () => {
    const res = await getQ(fCookie, 'q=alpha');
    expect(res.body.data.list).toEqual({ filter: 'all', total: null, page: 1, pages: 1, pageSize: 20 });
    expect(names(res, 'pack')).toEqual(['Mary']);
    expect(names(res, 'low')).toEqual(['Alpha shoes']);
    expect(names(res, 'cost')).toEqual(['Alpha shoes']);
    expect(names(res, 'reply')).toEqual([]);
  });

  // REAL LIFE: no change to the first version: no query words still returns the list block and an empty category list.
  test('28. with no query words the answer still has counts, items, a list block and no categories', async () => {
    const res = await get();
    expect(res.body.data.list).toEqual({ filter: 'all', total: null, page: 1, pages: 1, pageSize: 20 });
    expect(res.body.data.categories).toEqual([]);
  });

  // =========================================================================
  // (Week 31 Day 1, All tile) tests 29 to 33
  // =========================================================================
  // WHAT THIS IS: the kinds of the rows in the order the answer gave them. Real life: ['pack','pack','reply','low'].
  const kindsOf = (res) => res.body.data.items.map((i) => i.kind);

  // REAL LIFE: "what is new today" across orders and messages.
  test('29. All pill "today": orders and messages from today; stock and costs hide', async () => {
    const res = await getQ(fCookie, 'pill=today');
    expect(names(res, 'pack')).toEqual(expect.arrayContaining(['John', 'Zed']));
    expect(names(res, 'pack')).not.toContain('Mary');
    expect(names(res, 'reply')).toContain('Eve');
    expect(names(res, 'reply')).not.toContain('Dan');
    expect(names(res, 'low')).toEqual([]);
    expect(names(res, 'cost')).toEqual([]);
  });

  // REAL LIFE: one tap shows everything that is late.
  test('30. All pill "overdue": orders 2+ days, messages over a day, sold-out stock', async () => {
    const res = await getQ(fCookie, 'pill=overdue');
    expect(names(res, 'pack')).toEqual(['Mary']);
    expect(names(res, 'reply')).toEqual(['Dan']);
    expect(names(res, 'low')).toEqual(['Beta dress']);
    expect(names(res, 'cost')).toEqual([]);
  });

  // REAL LIFE: the parcels worth packing first.
  test('31. All pill "big": only orders of KES 5,000 or more', async () => {
    const res = await getQ(fCookie, 'pill=big');
    expect(names(res, 'pack')).toEqual(['Mary']);
    expect(kindsOf(res)).toEqual(['pack']);
  });

  // REAL LIFE: "newest first" must put the latest message or order on top, and "oldest" the one waiting longest.
  test('32. All sort: newest and oldest mix orders and messages by time; stock and costs go last', async () => {
    const newest = await getQ(fCookie, 'sort=newest');
    const timed = newest.body.data.items.filter((i) => i.kind === 'pack' || i.kind === 'reply');
    expect(timed[0].customerName).toBe('Zed');
    const labels = timed.map((i) => i.customerName);
    expect(labels.indexOf('Eve')).toBeLessThan(labels.indexOf('Carol'));
    expect(labels.slice(-2).sort()).toEqual(['Dan', 'Mary']);
    // after the last timed row only low and cost rows remain
    const kinds = kindsOf(newest);
    expect(kinds.slice(timed.length).every((k) => k === 'low' || k === 'cost')).toBe(true);
    const oldest = await getQ(fCookie, 'sort=oldest');
    const oldTimed = oldest.body.data.items.filter((i) => i.kind === 'pack' || i.kind === 'reply');
    expect(oldTimed.slice(0, 2).map((i) => i.customerName).sort()).toEqual(['Dan', 'Mary']);
    expect(oldTimed[oldTimed.length - 1].customerName).toBe('Zed');
  });

  // REAL LIFE: the default is still the old order, and a made-up word is never run.
  test('33. All with no sort keeps the old order by kind, and a made-up sort or pill falls back', async () => {
    const kinds = kindsOf(await getQ(fCookie, 'sort=drop%20table&pill=x'));
    expect(kinds).toEqual([...kinds].sort((a, b) => ['pack', 'reply', 'low', 'cost'].indexOf(a) - ['pack', 'reply', 'low', 'cost'].indexOf(b)));
    expect((await getQ(fCookie, 'pill=today')).body.data.counts.all).toBe(14);
  });
});
