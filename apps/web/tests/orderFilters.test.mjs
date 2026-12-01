// FILE: apps/web/tests/orderFilters.test.mjs
// RELATED FILES: src/lib/orderFilters.js (tested here); docs/tests/orderFilters.test.md (guide)
// WHY THIS FILE EXISTS: pins which order belongs under which filter button and what the counts say.
// DANGER: a wrong rule hides an order the shopper must act on, such as one still missing delivery details.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FILTERS, filterRows, filterCounts } from '../src/lib/orderFilters.js';

// WHAT THIS IS: one row of each kind the orders page can hold.
const rows = [
  { orderId: 'w', state: 'waiting' },
  { orderId: 'f', state: 'failed' },
  { orderId: 'need', state: 'paid', needsDelivery: true, orderStatus: 'paid' },
  { orderId: 'sent', state: 'paid', needsDelivery: false, orderStatus: 'sent' },
  { orderId: 'done', state: 'paid', needsDelivery: false, orderStatus: 'delivered' },
  { orderId: 'doneNeed', state: 'paid', needsDelivery: true, orderStatus: 'delivered' },
  { orderId: 'old', state: 'paid', needsDelivery: false },
];
const ids = (key) => filterRows(rows, key).map((r) => r.orderId);

// REAL LIFE: the buttons appear in this order on the page.
test('filters are in the agreed order', () => {
  assert.deepEqual(FILTERS.map((f) => f.key), ['all', 'pending', 'need', 'await', 'done']);
});
// REAL LIFE: All shows everything.
test('all returns every row', () => {
  assert.equal(filterRows(rows, 'all').length, 7);
  assert.equal(filterRows(rows, 'nonsense').length, 7);
});
// REAL LIFE: payments waiting or failed sit under Payment pending.
test('pending holds waiting and failed payments', () => {
  assert.deepEqual(ids('pending'), ['w', 'f']);
});
// REAL LIFE: the to-do list: paid, details missing, not delivered.
test('need holds paid orders missing details that are not delivered', () => {
  assert.deepEqual(ids('need'), ['need']);
});
// REAL LIFE: delivered orders never wait; a row with no status counts as awaiting.
test('await and done are exclusive', () => {
  assert.deepEqual(ids('await'), ['need', 'sent', 'old']);
  assert.deepEqual(ids('done'), ['done', 'doneNeed']);
});
// REAL LIFE: the number on each button matches what opens.
test('filterCounts matches filterRows', () => {
  assert.deepEqual(filterCounts(rows), { all: 7, pending: 2, need: 1, await: 3, done: 2 });
});
// REAL LIFE: damaged data never crashes the page.
test('bad input gives empty results', () => {
  assert.deepEqual(filterRows(null, 'all'), []);
  assert.deepEqual(filterRows([null, undefined], 'all'), []);
  assert.deepEqual(filterCounts(undefined), { all: 0, pending: 0, need: 0, await: 0, done: 0 });
});
