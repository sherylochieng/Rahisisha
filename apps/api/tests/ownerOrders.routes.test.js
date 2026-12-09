// =============================================================================
// FILE: apps/api/tests/ownerOrders.routes.test.js   (Week 30 Day 4, owner orders screen)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/ownerOrders.routes.test.md   its guide
//   apps/api/src/controllers/ownerOrders.controller.js   overview, "opened" and "message sent" (under test)
//   apps/api/src/controllers/orders.controller.js   the filtered list and the courier on Sent (under test)
//   apps/api/src/controllers/orderDelivery.controller.js   the detail now carries openedAt, courier and messagesSent (under test)
//   apps/api/src/utils/orderOwnerRules.js   the rules the routes use (tested alone in orderOwnerRules.test.js)
//   apps/api/tests/helpers/orderKit.js   makeOrder / asShop: builds orders in a known status
//   apps/api/tests/helpers/categoryKit.js   signupTestShop: a real signed-up shop with a login cookie
//
// WHY THIS FILE EXISTS: proves the owner Orders screen's API through the real HTTP door with real logins: filters, search, sort, overview numbers, the New label, the Messaged tick and the courier, and that one shop can never see or change another shop's orders.
// WHY IMPORTANT: this is the screen the owner uses all day. A wrong count, a missing order or a leak of another shop's customer would hurt trust at once.
// DANGER: 1. It writes real rows to the test database; every shop and order it creates belongs to throw-away test shops. 2. Never use "now" for the order times that decide order: the oldest/newest tests set FIXED created_at values. 3. Never change a count in a test to make it pass without finding out why it moved.
// WHAT IT SOLVES: Real life: Amina taps "New", types "wanj", picks oldest first, taps a card, ticks a message, marks Sent with a courier; Brian, owner of another shop, sees none of it.
// SYSTEM DESIGN: test layer, integration tests. Jest -> supertest -> app.js (login, shop lock) -> controller -> Postgres with row-level security.
// SYSTEM DESIGN PRINCIPLE: test through the real door so login, the shop lock and the controller are exercised together; two shops in one file prove isolation.
// RULES: 1. Fixed timestamps where order matters. 2. Each test makes the orders it needs. 3. Names never look like hex words (so a name search does not also match order numbers by accident).
// HOW TO USE: npm test -- tests/ownerOrders.routes   (from apps/api, test database running with migration 041 or the new SCHEMA.sql)
// REUSE IN FUTURE PROJECTS: copy the two-shop beforeAll and the small wrappers for any list screen that needs filters and a per-shop overview.
// WHEN SOMETHING GOES WRONG: see the guide. Most likely: 500 "column opened_at does not exist" = the test database does not have migration 041.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  two shops, A and B, and small wrappers so each test reads like a sentence.
//   PIECE 2  tune()  sets a customer name and a fixed time on an order, so the tests know exactly what to expect.
//   PIECE 3  the list tests (filters, search, sort, paging)  the owner's questions.
//   PIECE 4  the overview tests  the tally sheet for the cards and chips.
//   PIECE 5  the opened, message and courier tests  the small actions on one order.
//   PIECE 6  the isolation tests  shop B must never see or change shop A.

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { makeOrder, asShop } from './helpers/orderKit.js';

dotenv.config();

// WHAT THIS IS: the two throw-away shops (cookie + shop id each).
let A;
let B;

// WHAT THIS IS: wrappers so each test reads like a sentence.
const list = (shop, qs = '') => request(app).get(`/v1/orders${qs ? `?${qs}` : ''}`).set('Cookie', shop.cookie);
const overview = (shop) => request(app).get('/v1/orders/overview').set('Cookie', shop.cookie);
const opened = (shop, id) => request(app).patch(`/v1/orders/${id}/opened`).set('Cookie', shop.cookie);
const tick = (shop, id, body) => request(app).patch(`/v1/orders/${id}/messages`).set('Cookie', shop.cookie).send(body);
const setStatus = (shop, id, body) => request(app).patch(`/v1/orders/${id}`).set('Cookie', shop.cookie).send(body);
const detail = (shop, id) => request(app).get(`/v1/orders/${id}/detail`).set('Cookie', shop.cookie);
const ids = (res) => res.body.data.map((o) => o.id);

// WHAT THIS IS: tune(shop, orderId, { name, createdAt, opened }) sets the customer name, a fixed time and optionally "already opened".
// Real life: writing a known name and date on a practice order slip so the test knows what must come back.
async function tune(shop, orderId, { name, createdAt, opened: isOpened } = {}) {
  if (name) {
    await asShop(
      shop.tenantId,
      `UPDATE customers SET name = $2 WHERE id = (SELECT customer_id FROM orders WHERE id = $1)`,
      [orderId, name]
    );
  }
  if (createdAt) {
    await asShop(shop.tenantId, `UPDATE orders SET created_at = $2 WHERE id = $1`, [orderId, createdAt]);
  }
  if (isOpened) {
    await asShop(shop.tenantId, `UPDATE orders SET opened_at = NOW() WHERE id = $1`, [orderId]);
  }
}

beforeAll(async () => {
  A = await signupTestShop('OO Shop A');
  B = await signupTestShop('OO Shop B');
});

afterAll(async () => {
  await pool.end();
});

// PIECE 3 -----------------------------------------------------------------
describe('the filtered list: GET /v1/orders', () => {
  let shop;
  let paid; let packed; let created; let cancelled;

  beforeAll(async () => {
    shop = await signupTestShop('OO List');
    paid = await makeOrder(shop.tenantId, { status: 'paid', name: 'Wanjiru Kamau' });
    packed = await makeOrder(shop.tenantId, { status: 'packed', name: 'Brian Otieno' });
    created = await makeOrder(shop.tenantId, { status: 'created', name: 'Zuri Unpaid' });
    cancelled = await makeOrder(shop.tenantId, { status: 'cancelled', name: 'Mercy Gone' });
    await tune(shop, paid.orderId, { createdAt: '2026-03-03T10:00:00Z' });
    await tune(shop, packed.orderId, { createdAt: '2026-03-02T10:00:00Z' });
    await tune(shop, created.orderId, { createdAt: '2026-03-04T10:00:00Z' });
    await tune(shop, cancelled.orderId, { createdAt: '2026-03-01T10:00:00Z' });
  });

  // REAL LIFE: the old Orders page sends no options; it must still get every order, unpaid ones too, newest first.
  test('1. no options: every order, newest first, with the new fields', async () => {
    const res = await list(shop);
    expect(res.status).toBe(200);
    expect(ids(res)).toEqual([created.orderId, paid.orderId, packed.orderId, cancelled.orderId]);
    const row = res.body.data[1];
    expect(row.opened_at).toBeNull();
    expect(row.messages_sent).toEqual([]);
    expect(row.courier_name).toBeNull();
  });

  // REAL LIFE: the owner never wants to see an order that was never paid in her All list.
  test('2. paidOnly=1 hides unpaid orders', async () => {
    const res = await list(shop, 'paidOnly=1');
    expect(ids(res)).toEqual([paid.orderId, packed.orderId, cancelled.orderId]);
  });

  // REAL LIFE: tapping the "Packed" chip shows only packed orders.
  test('3. status filter shows only that status', async () => {
    const res = await list(shop, 'status=packed');
    expect(ids(res)).toEqual([packed.orderId]);
  });

  // REAL LIFE: a typo in the web app must be a clear error, not a quietly wrong list.
  test('4. a bad status, view, sort or search is a 400 that names the field', async () => {
    for (const [qs, field] of [
      ['status=shipped', 'status'],
      ['view=old', 'view'],
      ['sort=random', 'sort'],
      [`q=${'x'.repeat(61)}`, 'q'],
    ]) {
      const res = await list(shop, qs);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('validation');
      expect(res.body.error.details[field]).toEqual(expect.any(String));
    }
  });

  // REAL LIFE: the red "New" sticker is on orders not opened yet, never on unpaid or cancelled ones.
  test('5. view=new shows unopened real orders only, and opening one removes it', async () => {
    let res = await list(shop, 'view=new');
    expect(ids(res).sort()).toEqual([paid.orderId, packed.orderId].sort());
    expect((await opened(shop, paid.orderId)).status).toBe(200);
    res = await list(shop, 'view=new');
    expect(ids(res)).toEqual([packed.orderId]);
  });

  // REAL LIFE: the "Need fee message" card lists paid and packed orders where the fee message was not opened yet.
  test('6. view=needs_fee_message follows the fee tick', async () => {
    let res = await list(shop, 'view=needs_fee_message');
    expect(ids(res).sort()).toEqual([paid.orderId, packed.orderId].sort());
    expect((await tick(shop, paid.orderId, { step: 'fee' })).status).toBe(200);
    res = await list(shop, 'view=needs_fee_message');
    expect(ids(res)).toEqual([packed.orderId]);
  });

  // REAL LIFE: the owner types part of a name, in any letter case.
  test('7. search finds a customer by part of the name, ignoring letter case', async () => {
    expect(ids(await list(shop, 'q=wanj'))).toEqual([paid.orderId]);
    expect(ids(await list(shop, 'q=OTIENO'))).toEqual([packed.orderId]);
    expect(ids(await list(shop, 'q=nobody-called-this'))).toEqual([]);
  });

  // REAL LIFE: the owner types the number the way she reads it, with or without the spaces.
  test('8. search finds a customer by phone number', async () => {
    const typed = `0${paid.customerPhone.slice(3, 6)} ${paid.customerPhone.slice(6)}`;
    expect(ids(await list(shop, `q=${encodeURIComponent(typed)}`))).toContain(paid.orderId);
    expect(ids(await list(shop, `q=${paid.customerPhone}`))).toEqual([paid.orderId]);
  });

  // REAL LIFE: the owner reads the short order number off the card and types it.
  test('9. search finds an order by its short number, with or without #', async () => {
    const ref = paid.orderId.replace(/-/g, '').slice(0, 6);
    expect(ids(await list(shop, `q=${ref}`))).toContain(paid.orderId);
    expect(ids(await list(shop, `q=${encodeURIComponent(`#${ref.toUpperCase()}`)}`))).toContain(paid.orderId);
  });

  // REAL LIFE: (follow-up) the customer quotes the M-Pesa code from their phone; the owner types it in any letter case, and only the exact code finds the order.
  test('9b. search finds an order by its exact M-Pesa code, in any letter case, but not by part of it', async () => {
    expect(paid.receipt).toBeTruthy();
    expect(ids(await list(shop, `q=${paid.receipt}`))).toEqual([paid.orderId]);
    expect(ids(await list(shop, `q=${paid.receipt.toLowerCase()}`))).toEqual([paid.orderId]);
    expect(ids(await list(shop, `q=${encodeURIComponent(` ${paid.receipt} `)}`))).toEqual([paid.orderId]);
    expect(ids(await list(shop, `q=${paid.receipt.slice(0, 7)}`))).toEqual([]);
  });

  // REAL LIFE: typing "%" must find nothing special; it must not turn into "match everything".
  test('10. a % in the search does not match everything', async () => {
    const res = await list(shop, `q=${encodeURIComponent('%')}`);
    expect(res.status).toBe(200);
    expect(ids(res)).toEqual([]);
    expect(ids(await list(shop, `q=${encodeURIComponent('_')}`))).toEqual([]);
  });

  // REAL LIFE: chip + search together, as the owner uses the screen.
  test('11. status and search work together', async () => {
    expect(ids(await list(shop, 'status=packed&q=brian'))).toEqual([packed.orderId]);
    expect(ids(await list(shop, 'status=paid&q=brian'))).toEqual([]);
  });

  // REAL LIFE: the "Oldest first" switch.
  test('12. sort=oldest reverses the order', async () => {
    const res = await list(shop, 'sort=oldest');
    expect(ids(res)).toEqual([cancelled.orderId, packed.orderId, paid.orderId, created.orderId]);
  });

  // REAL LIFE: paging through oldest-first must not skip or repeat an order.
  test('13. paging works in both directions with no skips or repeats', async () => {
    for (const sort of ['newest', 'oldest']) {
      const seen = [];
      let cursor = null;
      for (let guard = 0; guard < 6; guard += 1) {
        const qs = `limit=1&sort=${sort}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
        const res = await list(shop, qs);
        expect(res.status).toBe(200);
        seen.push(...ids(res));
        cursor = res.body.nextCursor;
        if (!cursor) break;
      }
      const expected = (await list(shop, `sort=${sort}`)).body.data.map((o) => o.id);
      expect(seen).toEqual(expected);
      expect(new Set(seen).size).toBe(seen.length);
    }
  });
});

// PIECE 4 -----------------------------------------------------------------
describe('the overview: GET /v1/orders/overview', () => {
  let shop;

  beforeAll(async () => {
    shop = await signupTestShop('OO Overview');
    const todayPaid1 = await makeOrder(shop.tenantId, { status: 'paid', items: [{ name: 'A', price: 100000, qty: 1 }] });
    const todayPaid2 = await makeOrder(shop.tenantId, { status: 'packed', items: [{ name: 'B', price: 250000, qty: 1 }] });
    const todaySent = await makeOrder(shop.tenantId, { status: 'sent', items: [{ name: 'C', price: 50000, qty: 1 }] });
    const unpaid = await makeOrder(shop.tenantId, { status: 'created' });
    const oldDelivered = await makeOrder(shop.tenantId, { status: 'delivered', items: [{ name: 'D', price: 999900, qty: 1 }] });
    const cancelled = await makeOrder(shop.tenantId, { status: 'cancelled' });
    await tune(shop, oldDelivered.orderId, { createdAt: '2026-01-01T10:00:00Z', opened: true });
    await tune(shop, todaySent.orderId, { opened: true });
    await tune(shop, unpaid.orderId, {});
    await tune(shop, cancelled.orderId, {});
    await tick(shop, todayPaid2.orderId, { step: 'fee' });
    void todayPaid1;
  });

  // REAL LIFE: the cards and chips on the screen show these numbers.
  test('14. counts, new, needs fee message and today are right', async () => {
    const res = await overview(shop);
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.data).toEqual({
      // all = every order except the unpaid one
      counts: { all: 5, paid: 1, packed: 1, sent: 1, delivered: 1, cancelled: 1 },
      // new = paid + packed (sent and delivered were set as opened; unpaid and cancelled never count)
      newCount: 2,
      // needs fee message = paid (no fee tick) ; the packed one has its fee tick
      needsFeeMessage: 1,
      // (Week 31 Day 3) nobody was shown a Pay to card here, so nothing is waiting for payment
      waiting: { count: 0, totalCents: 0 },
      // today = paid, packed, sent made today: 100000 + 250000 + 50000 (the old delivered one is from January)
      today: { orders: 3, totalCents: 400000 },
    });
    expect(res.body.error).toBeNull();
  });

  // REAL LIFE: a brand new shop sees zeros, not an error.
  test('15. a shop with no orders gets all zeros', async () => {
    const empty = await signupTestShop('OO Empty');
    const res = await overview(empty);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      counts: { all: 0, paid: 0, packed: 0, sent: 0, delivered: 0, cancelled: 0 },
      newCount: 0,
      needsFeeMessage: 0,
      waiting: { count: 0, totalCents: 0 }, // (Week 31 Day 3)
      today: { orders: 0, totalCents: 0 },
    });
  });

  // REAL LIFE: the word "overview" must reach the overview, not be read as an order number.
  test('16. refuses a request with no login, and /overview is not read as an order id', async () => {
    expect((await request(app).get('/v1/orders/overview')).status).toBe(401);
    expect((await overview(shop)).status).toBe(200);
  });
});

// PIECE 5 -----------------------------------------------------------------
describe('opened, messages and courier on one order', () => {
  // REAL LIFE: the first time the owner reads an order the sticker goes; reading again must not move the time.
  test('17. opened sets the time once and keeps the first time', async () => {
    const { orderId } = await makeOrder(A.tenantId);
    const first = await opened(A, orderId);
    expect(first.status).toBe(200);
    expect(first.body.data.openedAt).toEqual(expect.any(String));
    await new Promise((r) => setTimeout(r, 20));
    const second = await opened(A, orderId);
    expect(second.body.data.openedAt).toBe(first.body.data.openedAt);
    expect((await detail(A, orderId)).body.data.openedAt).toBe(first.body.data.openedAt);
  });

  // REAL LIFE: opening an order is not a change to the order; the shopper's tracking reads updated_at.
  test('18. opening and ticking do not change updated_at', async () => {
    const { orderId } = await makeOrder(A.tenantId);
    const before = (await detail(A, orderId)).body.data.updatedAt;
    await opened(A, orderId);
    await tick(A, orderId, { step: 'ask_place' });
    expect((await detail(A, orderId)).body.data.updatedAt).toBe(before);
  });

  // REAL LIFE: the tick appears once, in the order the owner sent, even if she taps twice.
  test('19. a message step is added once and never twice', async () => {
    const { orderId } = await makeOrder(A.tenantId);
    expect((await tick(A, orderId, { step: 'ask_place' })).body.data.messagesSent).toEqual(['ask_place']);
    expect((await tick(A, orderId, { step: 'fee' })).body.data.messagesSent).toEqual(['ask_place', 'fee']);
    expect((await tick(A, orderId, { step: 'ask_place' })).body.data.messagesSent).toEqual(['ask_place', 'fee']);
    expect((await detail(A, orderId)).body.data.messagesSent).toEqual(['ask_place', 'fee']);
  });

  // REAL LIFE: only the six real steps can be ticked.
  test('20. a bad step is a 400 and saves nothing', async () => {
    const { orderId } = await makeOrder(A.tenantId);
    for (const body of [{ step: 'hello' }, {}, { step: 5 }]) {
      const res = await tick(A, orderId, body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('validation');
    }
    expect((await detail(A, orderId)).body.data.messagesSent).toEqual([]);
  });

  // REAL LIFE: a bad id and an unknown id are the same plain 404.
  test('21. bad and unknown ids are 404 for opened and messages', async () => {
    for (const id of ['not-a-uuid', '3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11']) {
      expect((await opened(A, id)).status).toBe(404);
      expect((await tick(A, id, { step: 'fee' })).status).toBe(404);
    }
  });

  // REAL LIFE: Amina marks the parcel Sent and writes who carries it; the shopper and owner can chase it.
  test('22. marking Sent saves the courier, and the detail shows it', async () => {
    const { orderId } = await makeOrder(A.tenantId, { status: 'packed' });
    const res = await setStatus(A, orderId, { status: 'sent', courierName: '  G4S ', courierRef: '0700 111 222' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('sent');
    const d = (await detail(A, orderId)).body.data;
    expect(d.courierName).toBe('G4S');
    expect(d.courierRef).toBe('0700 111 222');
  });

  // REAL LIFE: Sent with no courier typed is fine (the owner is her own rider).
  test('23. Sent with no courier works, and a later status keeps an earlier courier', async () => {
    const a = await makeOrder(A.tenantId, { status: 'packed' });
    expect((await setStatus(A, a.orderId, { status: 'sent' })).status).toBe(200);
    expect((await detail(A, a.orderId)).body.data.courierName).toBeNull();

    const b = await makeOrder(A.tenantId, { status: 'packed' });
    await setStatus(A, b.orderId, { status: 'sent', courierName: 'Wells Fargo Rider' });
    await setStatus(A, b.orderId, { status: 'delivered' });
    expect((await detail(A, b.orderId)).body.data.courierName).toBe('Wells Fargo Rider');
  });

  // REAL LIFE: a courier typed on a step that is not Sent is ignored, so Packed can never carry a courier by accident.
  test('24. courier text is ignored unless the order moves to sent', async () => {
    const { orderId } = await makeOrder(A.tenantId, { status: 'paid' });
    expect((await setStatus(A, orderId, { status: 'packed', courierName: 'Nope' })).status).toBe(200);
    expect((await detail(A, orderId)).body.data.courierName).toBeNull();
  });

  // REAL LIFE: a 10,000-character courier text must be refused before the status changes.
  test('25. a too-long courier is a 400 and the status does not move', async () => {
    const { orderId } = await makeOrder(A.tenantId, { status: 'packed' });
    const res = await setStatus(A, orderId, { status: 'sent', courierName: 'x'.repeat(81) });
    expect(res.status).toBe(400);
    expect(res.body.error.details.courierName).toEqual(expect.any(String));
    expect((await detail(A, orderId)).body.data.status).toBe('packed');
  });

  // REAL LIFE: changing an order's status means the owner has seen it, so it can no longer be New.
  test('26. changing the status also clears the New label', async () => {
    const { orderId } = await makeOrder(A.tenantId, { status: 'paid' });
    expect((await detail(A, orderId)).body.data.openedAt).toBeNull();
    await setStatus(A, orderId, { status: 'packed' });
    expect((await detail(A, orderId)).body.data.openedAt).toEqual(expect.any(String));
  });
});

// PIECE 6 -----------------------------------------------------------------
describe('shop isolation: shop B can never see or change shop A', () => {
  // REAL LIFE: another shop's customer name and phone is a privacy breach.
  test('27. shop B cannot find shop A orders by list, search, name or phone', async () => {
    const a = await makeOrder(A.tenantId, { status: 'paid', name: 'Secretiva Aphiwe' });
    const b = await makeOrder(B.tenantId, { status: 'paid', name: 'Bonface Own' });
    expect(ids(await list(B))).toContain(b.orderId);
    expect(ids(await list(B))).not.toContain(a.orderId);
    expect(ids(await list(B, 'q=Secretiva'))).toEqual([]);
    expect(ids(await list(B, `q=${a.customerPhone}`))).toEqual([]);
    expect(ids(await list(B, `q=${a.orderId.replace(/-/g, '').slice(0, 8)}`))).toEqual([]);
  });

  // REAL LIFE: (follow-up) shop B typing a code that belongs to shop A must find nothing: a code is private to the shop that was paid.
  test('27b. shop B cannot find shop A orders by M-Pesa code', async () => {
    const a = await makeOrder(A.tenantId, { status: 'paid', name: 'Quentin Aphiwe' });
    expect(ids(await list(A, `q=${a.receipt}`))).toContain(a.orderId);
    expect(ids(await list(B, `q=${a.receipt}`))).toEqual([]);
  });

  // REAL LIFE: the overview numbers belong to one shop only.
  test('28. each shop gets its own overview numbers', async () => {
    const before = (await overview(B)).body.data.counts.paid;
    await makeOrder(A.tenantId, { status: 'paid' });
    expect((await overview(B)).body.data.counts.paid).toBe(before);
  });

  // REAL LIFE: shop B must not be able to clear shop A's New label or tick its messages.
  test('29. shop B gets 404 and changes nothing on shop A orders', async () => {
    const { orderId } = await makeOrder(A.tenantId, { status: 'packed' });
    expect((await opened(B, orderId)).status).toBe(404);
    expect((await tick(B, orderId, { step: 'fee' })).status).toBe(404);
    expect((await setStatus(B, orderId, { status: 'sent', courierName: 'Thief' })).status).toBe(404);
    const d = (await detail(A, orderId)).body.data;
    expect(d.openedAt).toBeNull();
    expect(d.messagesSent).toEqual([]);
    expect(d.courierName).toBeNull();
    expect(d.status).toBe('packed');
  });
});
