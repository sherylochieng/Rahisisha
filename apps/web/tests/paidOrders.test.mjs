// =============================================================================
// FILE: apps/web/tests/paidOrders.test.mjs   (Week 30 Day 3, marketplace paid orders and delivery)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/paidOrders.test.md  (its guide, includes "how to use this when a test fails")
//   apps/web/src/lib/paidOrders.js  (the file under test)
//   apps/web/src/lib/baskets.js  (shopNameFor, also checked here)
//   apps/web/src/hooks/usePaidOrders.js  (the hook that uses the rules)
//
// WHY THIS FILE EXISTS
//   Pins the rules of the shopper's receipt list and the one delivery sentence sent to every shop.
//
// WHY IMPORTANT
//   A wrong rule means a receipt is lost, an order is listed twice, a shop gets no delivery details, or a too-long note is
//   refused by the API after the shopper pressed Save.
//
// DANGER
//   Without these checks, recording an order twice could undo a saved-delivery tick, or the note could grow past the API's
//   300-character limit and fail only in front of the shopper.
//
// WHAT IT SOLVES
//   13 one-sentence checks: recording once, repeat safety, newest first, the cap, broken data, recent only, pending only, ticking,
//   the sentence, the 300 limit, the form checks, the change signal, and the shop name helper.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure core with a plain fake storage (no browser, no network).
//
// RULES
//   Imports end in .js. Each test has a REAL LIFE comment; each fixture a WHAT THIS IS comment.
//
// DECISIONS
//   A tiny fake store (getItem, setItem) instead of a browser library: it is all the rules need.
//
// WHERE USED
//   `npm test` in apps/web and CI.
//
// TRADEOFFS
//   Fast and exact; the hook's listeners and the page drawing are checked by hand in the browser.
//
// EXPLAINED PIECE BY PIECE
//   fakeStore holds one text per key; order() makes a paid order; each test is one rule.
//
// HOW TO USE
//   cd apps/web && npm test
//
// REUSE IN FUTURE PROJECTS
//   Salon app or farm market: change the field names in order() and keep the tests. First one to run: "recording the same order
//   twice keeps one line".
//
// WHEN A TEST FAILS
//   Read the name as a sentence, find the REAL LIFE line, fix paidOrders.js first.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEDGER_KEY, MAX_ENTRIES, NOTE_MAX, PAID_ORDERS_CHANGED_EVENT, announcePaidOrdersChanged, buildDeliveryNote, checkDelivery, loadPaidOrders, markDeliverySaved, parseLedger, pendingDelivery, recentOrders, recordPaidOrder } from '../src/lib/paidOrders.js';
import { shopNameFor, META_PREFIX } from '../src/lib/baskets.js';

// WHAT THIS IS: a phone's storage with only the two calls the ledger uses (plus getItem for shop names).
function fakeStore(data = {}) {
  const d = { ...data };
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, dump: () => d };
}
// WHAT THIS IS: one paid order as the payment screen records it.
const order = (id, extra = {}) => ({ orderId: id, slug: `shop-${id}`, shopName: `Shop ${id}`, totalCents: 100000, itemCount: 2, receipt: `RCPT${id}`, ...extra });
const T0 = new Date('2026-11-30T09:00:00Z');
const minutesLater = (n) => new Date(T0.getTime() + n * 60000);

// REAL LIFE: the payment screen can run its "paid" step twice; Amina must not see her receipt twice or lose a saved tick.
test('recording the same order twice keeps one line and does not undo a saved delivery', () => {
  const store = fakeStore();
  recordPaidOrder(store, order('o1'), T0);
  markDeliverySaved(store, ['o1']);
  recordPaidOrder(store, order('o1'), minutesLater(5));
  const list = loadPaidOrders(store);
  assert.equal(list.length, 1);
  assert.equal(list[0].deliverySaved, true);
});

// REAL LIFE: the thank-you page lists the latest payment first.
test('orders come back newest first', () => {
  const store = fakeStore();
  recordPaidOrder(store, order('o1'), T0);
  recordPaidOrder(store, order('o2'), minutesLater(10));
  assert.deepEqual(loadPaidOrders(store).map((e) => e.orderId), ['o2', 'o1']);
});

// REAL LIFE: a phone that has been used for a year must not grow a huge list.
test('the list is capped at 30 orders', () => {
  const store = fakeStore();
  for (let i = 0; i < 40; i += 1) recordPaidOrder(store, order(`o${i}`), minutesLater(i));
  assert.equal(loadPaidOrders(store).length, MAX_ENTRIES);
});

// REAL LIFE: damaged or hand-edited storage must not crash the thank-you page or the payment screen.
test('broken or odd saved data gives an empty or cleaned list', () => {
  assert.deepEqual(parseLedger(null), []);
  assert.deepEqual(parseLedger('{{'), []);
  assert.deepEqual(parseLedger('{"a":1}'), []);
  const cleaned = parseLedger(JSON.stringify([{ orderId: 'x', slug: 's', totalCents: 5000, receipt: 42, deliverySaved: 'yes' }, { slug: 'no-id', totalCents: 1 }, { orderId: 'neg', slug: 's', totalCents: -5 }]));
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].receipt, '');
  assert.equal(cleaned[0].deliverySaved, false);
  assert.equal(loadPaidOrders(null).length, 0);
});

// REAL LIFE: the thank-you page is about THIS trip, not last month's order.
test('only the last 72 hours are shown', () => {
  const store = fakeStore();
  recordPaidOrder(store, order('old'), new Date('2026-11-20T09:00:00Z'));
  recordPaidOrder(store, order('new'), T0);
  assert.deepEqual(recentOrders(loadPaidOrders(store), minutesLater(60)).map((e) => e.orderId), ['new']);
});

// REAL LIFE: only shops still missing delivery details get a note sent.
test('pending delivery lists only the orders without delivery details', () => {
  const store = fakeStore();
  recordPaidOrder(store, order('o1'), T0);
  recordPaidOrder(store, order('o2'), minutesLater(1));
  markDeliverySaved(store, ['o1', 'unknown']);
  assert.deepEqual(pendingDelivery(loadPaidOrders(store)).map((e) => e.orderId), ['o2']);
});

// REAL LIFE: the shop reads one tidy line: "Name, area, details".
test('the delivery sentence joins name, area and details and skips blanks', () => {
  assert.equal(buildDeliveryNote({ name: 'Amina Wanjiru', area: 'Kilimani', details: 'gate 3' }), 'Amina Wanjiru, Kilimani, gate 3');
  assert.equal(buildDeliveryNote({ name: ' Amina ', area: 'Kilimani', details: '   ' }), 'Amina, Kilimani');
  assert.equal(buildDeliveryNote({ name: 'A', area: 'B', details: 'road   with   spaces' }), 'A, B, road with spaces');
  assert.equal(buildDeliveryNote(), '');
});

// REAL LIFE: the API refuses a note over 300 characters; the sentence is cut so it never reaches that refusal.
test('the delivery sentence never passes 300 characters', () => {
  assert.equal(NOTE_MAX, 300);
  assert.equal(buildDeliveryNote({ name: 'A', area: 'B', details: 'x'.repeat(500) }).length, NOTE_MAX);
});

// REAL LIFE: the form tells the shopper what is missing BEFORE any shop is contacted.
test('the delivery form needs a name and an area', () => {
  assert.deepEqual(checkDelivery({ name: '', area: 'Kilimani' }), { ok: false, errors: { name: 'Type your name' } });
  assert.deepEqual(checkDelivery({ name: 'Amina', area: ' ' }), { ok: false, errors: { area: 'Type the area or town' } });
  assert.equal(checkDelivery({ name: 'Amina', area: 'Kilimani' }).ok, true);
});

// REAL LIFE: a too-long form is caught on screen, with the count, and not as an API error after Save.
test('the delivery form warns when the sentence would pass 300 characters', () => {
  const r = checkDelivery({ name: 'Amina', area: 'Kilimani', details: 'y'.repeat(400) });
  assert.equal(r.ok, false);
  assert.match(r.errors.details, /Too long/);
});

// REAL LIFE: the blank-name shop note is skipped, the payment itself never depends on the ledger.
test('recording ignores bad input and a missing or full storage without crashing', () => {
  assert.deepEqual(recordPaidOrder(null, order('o1'), T0), []);
  assert.deepEqual(recordPaidOrder(fakeStore(), null, T0), []);
  assert.deepEqual(recordPaidOrder(fakeStore(), { orderId: '', slug: 's', totalCents: 1 }, T0), []);
  const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } };
  assert.doesNotThrow(() => recordPaidOrder(full, order('o1'), T0));
});

// REAL LIFE: the Next card in this tab hears about a new payment at once; outside a browser the signal does nothing.
test('the paid-orders change signal exists and does not crash without a window', () => {
  assert.equal(PAID_ORDERS_CHANGED_EVENT, 'rahisisha:paid-orders-changed');
  assert.doesNotThrow(() => announcePaidOrdersChanged());
  const seen = [];
  globalThis.window = { dispatchEvent: (e) => { seen.push(e.type); return true; } };
  try {
    announcePaidOrdersChanged();
    assert.deepEqual(seen, [PAID_ORDERS_CHANGED_EVENT]);
  } finally {
    delete globalThis.window;
  }
  assert.equal(LEDGER_KEY, 'rahisisha-paid-orders');
});

// REAL LIFE: the receipt says "Zawadi Fashions" when the shop page saved its name, and a readable word otherwise.
test('the shop name for a receipt is the saved one or a readable fallback', () => {
  const store = fakeStore({ [`${META_PREFIX}zawadi`]: JSON.stringify({ name: 'Zawadi Fashions' }) });
  assert.equal(shopNameFor(store, 'zawadi'), 'Zawadi Fashions');
  assert.equal(shopNameFor(store, 'mama-njeri'), 'Mama Njeri');
  assert.equal(shopNameFor(null, 'mama-njeri'), 'Mama Njeri');
});
