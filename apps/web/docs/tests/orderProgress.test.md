# **orderProgress.test.mjs**

**FILE:** `apps/web/tests/orderProgress.test.mjs`

## RELATED FILES

- [tests/orderProgress.test.mjs](../../tests/orderProgress.test.mjs) : the code itself
- [src/lib/orderProgress.js](../../src/lib/orderProgress.js) : the file under test

## IF YOU ONLY READ THIS PART

Plain `node --test` tests for the grouping rules. Run: `cd apps/web && npm test`.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/tests/orderProgress.test.mjs

### RELATED FILES

src/lib/orderProgress.js (tested here); docs/tests/orderProgress.test.md (guide)

### WHY THIS FILE EXISTS

pins how remembered orders get fresh statuses and are sorted into page sections.

### DANGER

a bug here hides a waiting payment or leaves a delivered order looking unpaid.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { idsBySlug, applyAnswers, groupOrderRows, LOOKUP_CHUNK } from '../src/lib/orderProgress.js';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
const row = (orderId, extra = {}) => ({ orderId, slug: 'aminas', state: 'paid', whenIso: '2026-01-01T00:00:00Z', ...extra });
```

In plain words: WHAT THIS IS: tiny row builder for the tests.

```js
test('idsBySlug groups paid ids per shop and skips others', () => {
  const jobs = idsBySlug([row('a'), row('b'), row('c', { state: 'waiting' }), row('d', { slug: 'hardware' })]);
  assert.deepEqual(jobs, { aminas: [['a', 'b']], hardware: [['d']] });
});
test('idsBySlug splits into groups of 20', () => {
  const many = Array.from({ length: 45 }, (_, i) => row('id' + i));
  const groups = idsBySlug(many).aminas;
  assert.equal(LOOKUP_CHUNK, 20);
  assert.deepEqual(groups.map((g) => g.length), [20, 20, 5]);
});
test('idsBySlug drops duplicates and bad input', () => {
  assert.deepEqual(idsBySlug([row('a'), row('a')]), { aminas: [['a']] });
  assert.deepEqual(idsBySlug(null), {});
  assert.deepEqual(idsBySlug([null, {}]), {});
});
test('applyAnswers writes status and fee on paid rows only', () => {
  const rows = [row('a'), row('b', { state: 'waiting' })];
  const out = applyAnswers(rows, { a: { orderStatus: 'sent', deliveryFeeCents: 20000 }, b: { orderStatus: 'sent' } });
  assert.equal(out[0].orderStatus, 'sent');
  assert.equal(out[0].deliveryFeeCents, 20000);
  assert.equal(out[1].orderStatus, undefined);
});
test('applyAnswers falls back to paid and does not edit the input', () => {
  const rows = [row('a')];
  const out = applyAnswers(rows, {});
  assert.equal(out[0].orderStatus, 'paid');
  assert.equal(out[0].deliveryFeeCents, null);
  assert.equal(rows[0].orderStatus, undefined);
  assert.deepEqual(applyAnswers(undefined, {}), []);
});
test('applyAnswers ignores a bad fee', () => {
  const out = applyAnswers([row('a')], { a: { orderStatus: 'paid', deliveryFeeCents: -5 } });
  assert.equal(out[0].deliveryFeeCents, null);
});
test('groupOrderRows makes three sections', () => {
  const rows = applyAnswers(
    [
      row('old', { whenIso: '2026-01-01' }),
      row('new', { whenIso: '2026-02-01' }),
      row('done', { whenIso: '2026-03-01' }),
      row('wait', { state: 'waiting' }),
      row('fail', { state: 'failed' }),
      row('gone'),
    ],
    { old: { orderStatus: 'packed' }, new: { orderStatus: 'paid' }, done: { orderStatus: 'delivered' }, gone: { orderStatus: 'cancelled' } }
  );
  const g = groupOrderRows(rows);
  assert.deepEqual(g.attention.map((r) => r.orderId).sort(), ['fail', 'wait']);
  assert.deepEqual(g.awaiting.map((r) => r.orderId), ['new', 'old']);
  assert.deepEqual(g.delivered.map((r) => r.orderId), ['done']);
});
test('groupOrderRows treats a row without status as awaiting', () => {
  assert.equal(groupOrderRows([row('a')]).awaiting.length, 1);
  assert.deepEqual(groupOrderRows(null), { attention: [], awaiting: [], delivered: [] });
});
```

In plain words: REAL LIFE: only paid orders are asked about, grouped per shop. REAL LIFE: the API refuses more than 20 ids, so we split. REAL LIFE: the same order twice must not be asked twice. REAL LIFE: the shop packed the order; the shopper sees it. REAL LIFE: the shop is offline; the shopper still sees "Paid", no crash. REAL LIFE: a negative or fractional fee from damaged data is never shown. REAL LIFE: waiting payments stay on top, deliveries are split, newest first. REAL LIFE: before the first answer arrives, a stored paid row is "awaiting".

## HOW TO USE THIS WHEN A TEST FAILS

1. Read the failing test name as a sentence.
2. Find its block above and read the REAL LIFE line: that is who is hurt.
3. Decide urgency: money or wrong delivery status = fix now; wording = fix soon.
4. Open the code file named in RELATED FILES and fix the rule, never the test, unless the rule was changed on purpose.

## WHEN SOMETHING GOES WRONG

- A red test means the rule in src/lib/orderProgress.js changed. Read the test name, then the REAL LIFE line above it.
