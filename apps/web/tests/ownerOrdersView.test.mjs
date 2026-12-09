// FILE: apps/web/tests/ownerOrdersView.test.mjs
// RELATED FILES: src/lib/ownerOrdersView.js (tested here); src/lib/ownerMessages.js (cardNote, used by cardView); docs/tests/ownerOrdersView.test.md (guide)
// WHY THIS FILE EXISTS: pins what each chip and card asks the API, the numbers on them, the query string and how one order card looks.
// DANGER: a wrong filter shows the owner the wrong orders; a wrong query word makes the API answer 400.
// HOW TO USE: cd apps/web && node --test tests/ownerOrdersView.test.mjs
// WHEN SOMETHING GOES WRONG: read the test name as a sentence, find its REAL LIFE line, fix that rule in src/lib/ownerOrdersView.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OWNER_FILTERS,
  OWNER_CHIPS,
  listParams,
  toQueryString,
  filterCount,
  overviewCards,
  statusTag,
  cardView,
} from '../src/lib/ownerOrdersView.js';

// WHAT THIS IS: the overview answer the API sends, used by the count and card tests.
const OVERVIEW = {
  counts: { all: 24, paid: 2, packed: 5, sent: 4, delivered: 11, cancelled: 1 },
  newCount: 3,
  needsFeeMessage: 2,
  today: { orders: 4, totalCents: 640000 },
};

// REAL LIFE: the chips read All, New, Paid, Packed, Sent, Delivered, Cancelled, in that order, and every chip has a filter.
test('the chips are the seven the owner agreed, each with a filter', () => {
  assert.deepEqual(OWNER_CHIPS, ['all', 'new', 'waiting', 'paid', 'packed', 'sent', 'delivered', 'cancelled']); // (Week 31 Day 3) Waiting for payment added after New
  for (const key of OWNER_CHIPS) assert.ok(OWNER_FILTERS[key], key);
  assert.ok(OWNER_FILTERS.needs_fee, 'the Need fee message card has its own filter');
});

// REAL LIFE: the old Orders page and the new one both hide orders nobody paid for.
test('listParams always hides unpaid orders and sends nothing else by default', () => {
  assert.deepEqual(listParams(), { paidOnly: '1' });
  assert.deepEqual(listParams({ filter: 'all', search: '   ', sort: 'newest' }), { paidOnly: '1' });
});

// REAL LIFE: tapping a chip or a card must ask the API the exact question (words must match the API rules).
test('each filter sends the words the API accepts', () => {
  assert.deepEqual(listParams({ filter: 'new' }), { paidOnly: '1', view: 'new' });
  assert.deepEqual(listParams({ filter: 'needs_fee' }), { paidOnly: '1', view: 'needs_fee_message' });
  for (const s of ['paid', 'packed', 'sent', 'delivered', 'cancelled']) {
    assert.deepEqual(listParams({ filter: s }), { paidOnly: '1', status: s });
  }
});

// REAL LIFE: search and the oldest-first switch ride along with the chosen chip.
test('search and oldest first are added, newest first is not sent', () => {
  assert.deepEqual(listParams({ filter: 'packed', search: '  wanj ', sort: 'oldest' }), {
    paidOnly: '1',
    status: 'packed',
    q: 'wanj',
    sort: 'oldest',
  });
  assert.equal('sort' in listParams({ sort: 'newest' }), false);
});

// REAL LIFE: a broken bookmark or link must never crash the screen.
test('an unknown filter falls back to All, and search is cut to the API limit of 60', () => {
  assert.deepEqual(listParams({ filter: 'nonsense' }), { paidOnly: '1' });
  assert.equal(listParams({ search: 'x'.repeat(200) }).q.length, 60);
});

// REAL LIFE: the address on the envelope: spaces and symbols are written safely, blanks are left out.
test('toQueryString encodes values and skips empty ones', () => {
  assert.equal(toQueryString({}), '');
  assert.equal(toQueryString({ a: '', b: null, c: undefined }), '');
  assert.equal(toQueryString({ q: 'a b&c', limit: 20 }), '?q=a%20b%26c&limit=20');
});

// REAL LIFE: the number on each chip is the number in the list behind it.
test('filterCount reads the overview, and is null before the first answer', () => {
  assert.equal(filterCount('all', OVERVIEW), 24);
  assert.equal(filterCount('new', OVERVIEW), 3);
  assert.equal(filterCount('needs_fee', OVERVIEW), 2);
  assert.equal(filterCount('packed', OVERVIEW), 5);
  assert.equal(filterCount('cancelled', OVERVIEW), 1);
  assert.equal(filterCount('all', null), null);
  assert.equal(filterCount('all', {}), null);
});

// REAL LIFE: the four cards on top of the screen.
test('overviewCards gives the four cards the owner approved', () => {
  const cards = overviewCards(OVERVIEW);
  assert.deepEqual(cards.map((c) => c.id), ['new', 'fee', 'moving', 'today', 'waiting']); // (Week 31 Day 3) the fifth card is Waiting for payment
  assert.equal(cards[0].value, 3);
  assert.equal(cards[0].filter, 'new');
  assert.equal(cards[1].value, 2);
  assert.equal(cards[1].filter, 'needs_fee');
  assert.deepEqual(cards[2].parts.map((p) => [p.filter, p.value]), [['packed', 5], ['sent', 4]]);
  assert.equal(cards[3].kind, 'info');
  assert.match(cards[3].value, /6,400/);
  assert.equal(cards[3].hint, '4 orders paid');
});

// REAL LIFE: before the first answer the cards show dashes, not zeros that look like real numbers.
test('overviewCards has null numbers before the first answer', () => {
  const cards = overviewCards(null);
  assert.equal(cards[0].value, null);
  assert.equal(cards[2].parts[0].value, null);
  assert.equal(cards[3].value, null);
});

// REAL LIFE: "1 order paid", not "1 orders paid".
test('the today card says order for one', () => {
  const one = overviewCards({ ...OVERVIEW, today: { orders: 1, totalCents: 100000 } });
  assert.equal(one[3].hint, '1 order paid');
});

// REAL LIFE: the small status pill keeps the colours the old page used.
test('statusTag knows every status and survives an unknown one', () => {
  assert.equal(statusTag('paid').label, 'Paid');
  assert.equal(statusTag('delivered').label, 'Delivered');
  assert.equal(statusTag('weird').label, 'weird');
  assert.ok(statusTag('weird').classes.includes('gray'));
});

// REAL LIFE: the red New sticker is only on real orders the owner has not opened.
test('cardView marks an unopened real order New, and never an opened, unpaid or cancelled one', () => {
  const base = { id: '3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11', total_cents: 150000, created_at: '2026-12-02T07:00:00.000Z', customer_name: 'Wanjiru M.' };
  assert.equal(cardView({ ...base, status: 'paid', opened_at: null }).isNew, true);
  assert.equal(cardView({ ...base, status: 'paid', opened_at: '2026-12-02T08:00:00Z' }).isNew, false);
  assert.equal(cardView({ ...base, status: 'created', opened_at: null }).isNew, false);
  assert.equal(cardView({ ...base, status: 'cancelled', opened_at: null }).isNew, false);
});

// REAL LIFE: the card shows the short order number, the name, the amount and the Messaged note.
test('cardView carries the ref, name, amount and message note', () => {
  const c = cardView({
    id: '3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11',
    status: 'paid',
    total_cents: 150000,
    created_at: '2026-12-02T07:00:00.000Z',
    customer_name: 'Wanjiru M.',
    customer_phone: '254712345678',
    opened_at: null,
    messages_sent: [],
  });
  assert.equal(c.ref, '3F6C9B');
  assert.equal(c.name, 'Wanjiru M.');
  assert.match(c.amount, /1,500/);
  assert.equal(c.tag.label, 'Paid');
  assert.deepEqual(c.note, { kind: 'todo', text: 'Fee message not sent' });
});

// REAL LIFE: an order with no name shows the phone number, and a broken row never crashes the list.
test('cardView falls back to the phone, then to Customer, and survives a null row', () => {
  assert.equal(cardView({ id: '3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11', status: 'paid', customer_phone: '254712345678' }).name, '254712345678');
  assert.equal(cardView({ id: '3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11', status: 'paid' }).name, 'Customer');
  assert.doesNotThrow(() => cardView(null));
  assert.equal(cardView(null).isNew, false);
});
