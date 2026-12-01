# **orderFilters.test.mjs**

**FILE:** `apps/web/tests/orderFilters.test.mjs`

## RELATED FILES

- [tests/orderFilters.test.mjs](../../tests/orderFilters.test.mjs) : the code itself
- [src/lib/orderFilters.js](../../src/lib/orderFilters.js) : the file under test

## IF YOU ONLY READ THIS PART

Plain `node --test` tests. Run: `cd apps/web && npm test`.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/tests/orderFilters.test.mjs

### RELATED FILES

src/lib/orderFilters.js (tested here); docs/tests/orderFilters.test.md (guide)

### WHY THIS FILE EXISTS

pins which order belongs under which filter button and what the counts say.

### DANGER

a wrong rule hides an order the shopper must act on, such as one still missing delivery details.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { FILTERS, filterRows, filterCounts } from '../src/lib/orderFilters.js';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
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
```

In plain words: WHAT THIS IS: one row of each kind the orders page can hold.

```js
test('filters are in the agreed order', () => {
  assert.deepEqual(FILTERS.map((f) => f.key), ['all', 'pending', 'need', 'await', 'done']);
});
test('all returns every row', () => {
  assert.equal(filterRows(rows, 'all').length, 7);
  assert.equal(filterRows(rows, 'nonsense').length, 7);
});
test('pending holds waiting and failed payments', () => {
  assert.deepEqual(ids('pending'), ['w', 'f']);
});
test('need holds paid orders missing details that are not delivered', () => {
  assert.deepEqual(ids('need'), ['need']);
});
test('await and done are exclusive', () => {
  assert.deepEqual(ids('await'), ['need', 'sent', 'old']);
  assert.deepEqual(ids('done'), ['done', 'doneNeed']);
});
test('filterCounts matches filterRows', () => {
  assert.deepEqual(filterCounts(rows), { all: 7, pending: 2, need: 1, await: 3, done: 2 });
});
test('bad input gives empty results', () => {
  assert.deepEqual(filterRows(null, 'all'), []);
  assert.deepEqual(filterRows([null, undefined], 'all'), []);
  assert.deepEqual(filterCounts(undefined), { all: 0, pending: 0, need: 0, await: 0, done: 0 });
});
```

In plain words: REAL LIFE: the buttons appear in this order on the page. REAL LIFE: All shows everything. REAL LIFE: payments waiting or failed sit under Payment pending. REAL LIFE: the to-do list: paid, details missing, not delivered. REAL LIFE: delivered orders never wait; a row with no status counts as awaiting. REAL LIFE: the number on each button matches what opens. REAL LIFE: damaged data never crashes the page.

## HOW TO USE THIS WHEN A TEST FAILS

1. Read the failing test name as a sentence.
2. Find its block above and read the REAL LIFE line: that is who is hurt.
3. Decide urgency: money or wrong delivery status = fix now; wording = fix soon.
4. Open the code file named in RELATED FILES and fix the rule, never the test, unless the rule was changed on purpose.

## WHEN SOMETHING GOES WRONG

- A red test means the rule in src/lib/orderFilters.js changed. Read the test name, then its REAL LIFE line.
