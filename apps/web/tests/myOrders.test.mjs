// =============================================================================
// FILE: apps/web/tests/myOrders.test.mjs   (Week 30 Day 3, tests for My orders rules)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/myOrders.test.md  (its guide)
//   apps/web/src/lib/myOrders.js  (the rules these tests check)
//   apps/web/src/lib/paidOrders.js  (the paid receipt list merged in buildOrderRows)
//
// WHY THIS FILE EXISTS
//   The My orders rules decide what a shopper sees about money: waiting, paid, or gone. They are pure functions, so a plain
//   `node --test` run proves each rule in milliseconds, without a browser or the network.
//
// WHY IMPORTANT
//   If these rules break, a shopper can lose a paid order (no delivery details) or pay twice for a waiting one.
//
// DANGER
//   A test that is deleted or loosened hides exactly the bugs this file exists to catch. A wrong "paid" classification is the worst.
//
// WHAT IT SOLVES
//   Each test below states one real-life promise, for example "an order paid after the shopper left the page is still found".
//
// SYSTEM DESIGN
//   Layer: test of the lib layer. Flow: node --test -> myOrders.js with a fake in-memory store -> assertions. Must never touch
//   the network, the real clock or real localStorage (a fake store and a fixed Date are passed in).
//
// SYSTEM DESIGN PRINCIPLE
//   Test the functional core with plain data (no mocks needed), deterministic time (now is passed in).
//
// RULES
//   One behaviour per test; the name reads as a sentence; every test has a REAL LIFE comment.
//
// DECISIONS
//   A tiny fake store (a Map with getItem/setItem) instead of a DOM library: it is all the rules need.
//
// WHERE USED
//   `npm test` in apps/web, and CI.
//
// TRADEOFFS
//   Does not test React drawing (MyOrdersView); that stays a thin shell over these rules.
//
// HOW TO USE
//   cd apps/web ; npm test   (or: node --test tests/myOrders.test.mjs)
//
// REUSE IN FUTURE PROJECTS
//   Salon bookings or school fees: copy the fake store and the "twice is once" test, rename orderId.
//   Copy checklist: this file, myOrders.js, the fake store. First test to run: "recording twice leaves one line".
//
// WHEN SOMETHING GOES WRONG
//   See the guide: read the failing test name as a sentence, find who is hurt, fix the rule not the test.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   fakeStore and brokenStore stand in for the phone's storage (working and blocked). order() builds a sample order. Each test
//   after them checks one promise from myOrders.js, from "record once" to "never call an odd answer paid".
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WAITING_KEY, MAX_WAITING, WAITING_MINUTES,
  basketKeyOf, parseWaiting, loadWaitingOrders, recordWaitingOrder, dropWaitingOrder, markWaitingFailed,
  activeWaiting, classifyOrderStatus, shouldClearBasket, buildOrderRows, agoWords,
} from '../src/lib/myOrders.js';

// WHAT THIS IS: a tiny stand-in for localStorage (getItem/setItem on a Map).
function fakeStore() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}
// WHAT THIS IS: a store whose writes fail, like a full or blocked browser store.
function brokenStore() {
  return { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } };
}
// WHAT THIS IS: one order as CheckoutFlow records it (override fields per test).
const order = (over = {}) => ({ orderId: 'o1', slug: 'zawadi', shopName: 'Zawadi', totalCents: 150000, itemCount: 2, basketKey: '[{"productId":"p1","quantity":2}]', ...over });
const NOW = new Date('2026-11-30T10:00:00.000Z');
const minutesAgo = (n) => new Date(NOW.getTime() - n * 60000);

// REAL LIFE: Amina starts paying, the page re-renders and calls record again; she must not get two lines.
test('recording the same waiting order twice leaves one line', () => {
  const s = fakeStore();
  recordWaitingOrder(s, order(), NOW);
  const list = recordWaitingOrder(s, order(), NOW);
  assert.equal(list.length, 1);
  assert.equal(loadWaitingOrders(s).length, 1);
});

// REAL LIFE: a half-written order (no id) must not become a ghost row she cannot open.
test('an order with no id is ignored', () => {
  const s = fakeStore();
  assert.deepEqual(recordWaitingOrder(s, order({ orderId: '' }), NOW), []);
  assert.equal(s.getItem(WAITING_KEY), null);
});

// REAL LIFE: the newest payment is on top, where she looks first.
test('lines come back newest first', () => {
  const s = fakeStore();
  recordWaitingOrder(s, order({ orderId: 'old' }), minutesAgo(30));
  recordWaitingOrder(s, order({ orderId: 'new' }), minutesAgo(1));
  assert.deepEqual(loadWaitingOrders(s).map((e) => e.orderId), ['new', 'old']);
});

// REAL LIFE: nobody starts a dozen payments; the list stays small and never grows forever.
test('the list never holds more than the maximum', () => {
  const s = fakeStore();
  for (let i = 0; i < MAX_WAITING + 5; i += 1) recordWaitingOrder(s, order({ orderId: `o${i}` }), minutesAgo(MAX_WAITING + 5 - i));
  assert.equal(loadWaitingOrders(s).length, MAX_WAITING);
});

// REAL LIFE: damaged browser data must not crash the My orders page.
test('broken or odd stored text becomes an empty list', () => {
  assert.deepEqual(parseWaiting('{{'), []);
  assert.deepEqual(parseWaiting('{"a":1}'), []);
  assert.deepEqual(parseWaiting(null), []);
  assert.deepEqual(parseWaiting(JSON.stringify([{ orderId: 'x' }, null, 5])), []);
});

// REAL LIFE: a private tab that blocks storage must not break checkout.
test('a blocked or full store never throws', () => {
  const b = brokenStore();
  assert.deepEqual(loadWaitingOrders(b), []);
  assert.doesNotThrow(() => recordWaitingOrder(b, order(), NOW));
  assert.deepEqual(loadWaitingOrders(null), []);
});

// REAL LIFE: once paid, the waiting line is crossed out and does not linger.
test('dropping an order removes only that one', () => {
  const s = fakeStore();
  recordWaitingOrder(s, order({ orderId: 'a' }), minutesAgo(2));
  recordWaitingOrder(s, order({ orderId: 'b' }), minutesAgo(1));
  assert.deepEqual(dropWaitingOrder(s, 'a').map((e) => e.orderId), ['b']);
  assert.deepEqual(dropWaitingOrder(s, 'zzz').map((e) => e.orderId), ['b']);
});

// REAL LIFE: a failed payment shows "try again" rather than "waiting" forever.
test('marking failed changes the state of that order only', () => {
  const s = fakeStore();
  recordWaitingOrder(s, order({ orderId: 'a' }), minutesAgo(2));
  recordWaitingOrder(s, order({ orderId: 'b' }), minutesAgo(1));
  markWaitingFailed(s, 'a');
  const byId = Object.fromEntries(loadWaitingOrders(s).map((e) => [e.orderId, e.state]));
  assert.deepEqual(byId, { a: 'failed', b: 'waiting' });
});

// REAL LIFE: the shop released the held dress after two hours; an old line would mislead her.
test('lines older than the limit are hidden', () => {
  const list = [
    { ...order({ orderId: 'fresh' }), createdAt: minutesAgo(WAITING_MINUTES - 1).toISOString() },
    { ...order({ orderId: 'stale' }), createdAt: minutesAgo(WAITING_MINUTES + 1).toISOString() },
  ];
  assert.deepEqual(activeWaiting(list, NOW).map((e) => e.orderId), ['fresh']);
});

// REAL LIFE: money words. Paid only when the server says so; everything else is not paid.
test('classifyOrderStatus follows the server answer', () => {
  assert.equal(classifyOrderStatus({ orderStatus: 'created', payment: { status: 'paid' } }), 'paid');
  for (const s of ['paid', 'packed', 'sent', 'delivered']) assert.equal(classifyOrderStatus({ orderStatus: s }), 'paid');
  assert.equal(classifyOrderStatus({ orderStatus: 'cancelled' }), 'closed');
  assert.equal(classifyOrderStatus({ orderStatus: 'created', payment: { status: 'failed' } }), 'failed');
  assert.equal(classifyOrderStatus({ orderStatus: 'created', payment: { status: 'pending' } }), 'waiting');
});

// REAL LIFE: offline or a strange answer must never be read as "paid".
test('a missing or odd answer is never paid', () => {
  for (const a of [null, undefined, {}, 'paid', { orderStatus: 7 }, { payment: 'paid' }]) assert.equal(classifyOrderStatus(a), 'waiting');
});

// REAL LIFE: she added a second dress while paying for the first; emptying the basket would lose it.
test('the basket is cleared only when it is still what was paid for', () => {
  const k = basketKeyOf([{ productId: 'p1', quantity: 2, priceCents: 8000 }]);
  assert.equal(shouldClearBasket(k, k), true);
  const more = basketKeyOf([{ productId: 'p1', quantity: 2, priceCents: 8000 }, { productId: 'p2', quantity: 1, priceCents: 5000 }]);
  assert.equal(shouldClearBasket(k, more), false);
  assert.equal(shouldClearBasket('', '[]'), false);
  assert.equal(shouldClearBasket('[]', '[]'), false);
  assert.equal(shouldClearBasket(undefined, undefined), false);
});

// REAL LIFE: the same basket gives the same key no matter the stored prices (prices are for showing only).
test('basketKeyOf ignores prices and survives odd input', () => {
  const a = basketKeyOf([{ productId: 'p1', quantity: 2, priceCents: 100 }]);
  const b = basketKeyOf([{ productId: 'p1', quantity: 2, priceCents: 999 }]);
  assert.equal(a, b);
  assert.equal(basketKeyOf(null), '[]');
});

// REAL LIFE: an order paid after she left the page is still found, once, as paid.
test('an order in both lists shows once, as paid', () => {
  const waiting = [{ ...order({ orderId: 'o1' }), createdAt: minutesAgo(10).toISOString(), state: 'waiting' }];
  const paid = [{ orderId: 'o1', slug: 'zawadi', shopName: 'Zawadi', totalCents: 150000, itemCount: 2, paidAt: minutesAgo(5).toISOString(), receipt: 'ABC123', deliverySaved: false }];
  const rows = buildOrderRows(waiting, paid);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].state, 'paid');
  assert.equal(rows[0].needsDelivery, true);
  assert.equal(rows[0].receipt, 'ABC123');
});

// REAL LIFE: the shopper sees what to do: waiting rows need payment, paid rows need an address until saved.
test('rows are newest first and delivery is needed only until saved', () => {
  const waiting = [{ ...order({ orderId: 'w' }), createdAt: minutesAgo(1).toISOString(), state: 'failed' }];
  const paid = [
    { orderId: 'p1', slug: 'a', shopName: 'A', totalCents: 1, itemCount: 1, paidAt: minutesAgo(50).toISOString(), receipt: '', deliverySaved: true },
    { orderId: 'p2', slug: 'b', shopName: 'B', totalCents: 1, itemCount: 1, paidAt: minutesAgo(20).toISOString(), receipt: '', deliverySaved: false },
  ];
  const rows = buildOrderRows(waiting, paid);
  assert.deepEqual(rows.map((r) => r.orderId), ['w', 'p2', 'p1']);
  assert.equal(rows[0].state, 'failed');
  assert.equal(rows[1].needsDelivery, true);
  assert.equal(rows[2].needsDelivery, false);
});

// REAL LIFE: "5 min ago" is easier to read than a clock time.
test('agoWords gives short readable times', () => {
  assert.equal(agoWords(NOW.toISOString(), NOW), 'just now');
  assert.equal(agoWords(minutesAgo(1).toISOString(), NOW), '1 min ago');
  assert.equal(agoWords(minutesAgo(59).toISOString(), NOW), '59 min ago');
  assert.equal(agoWords(minutesAgo(60).toISOString(), NOW), '1 hour ago');
  assert.equal(agoWords(minutesAgo(180).toISOString(), NOW), '3 hours ago');
  assert.equal(agoWords(minutesAgo(60 * 24 * 2).toISOString(), NOW), '2 days ago');
  assert.equal(agoWords('nonsense', NOW), 'just now');
  assert.equal(agoWords(new Date(NOW.getTime() + 60000).toISOString(), NOW), 'just now');
});
