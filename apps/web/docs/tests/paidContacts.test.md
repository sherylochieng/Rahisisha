**FILE: apps/web/tests/paidContacts.test.mjs**

## RELATED FILES

- [apps/web/tests/paidContacts.test.mjs](../../tests/paidContacts.test.mjs) the file itself
- [src/lib/paidOrders.js](../../src/lib/paidOrders.js)
- [src/lib/myOrders.js](../../src/lib/myOrders.js) (tested here); docs/tests/paidContacts.test.md (guide)

## WHY THIS FILE EXISTS

pins how a shop's contacts are kept with a paid order and passed to the order card.

## DANGER

bad numbers kept from the network, or old receipts (no contacts) breaking.

## LINE BY LINE

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLedger } from '../src/lib/paidOrders.js';
import { buildOrderRows } from '../src/lib/myOrders.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
const base = { orderId: 'o1', slug: 'aminas', shopName: 'Amina', totalCents: 1000, paidAt: '2026-12-01T10:00:00.000Z' };
```
WHAT THIS IS: one paid entry as it would be stored.

```js
test('an old receipt has no contacts key at all', () => {
  const [line] = parseLedger(JSON.stringify([base]));
  assert.equal(Object.hasOwn(line, 'contacts'), false);
});
test('good contacts are kept and bad numbers dropped', () => {
  const [line] = parseLedger(JSON.stringify([{ ...base, contacts: { whatsappNumber: '254711000001', callNumber: 'nope', deliveryNote: '1-2 days' } }]));
  assert.deepEqual(line.contacts, { whatsappNumber: '254711000001', deliveryNote: '1-2 days' });
});
test('contacts that are not usable are not stored', () => {
  const [line] = parseLedger(JSON.stringify([{ ...base, contacts: 'x' }]));
  assert.equal(Object.hasOwn(line, 'contacts'), false);
});
test('a paid row carries the contacts to the order card', () => {
  const paid = parseLedger(JSON.stringify([{ ...base, contacts: { callNumber: '254722000002' } }]));
  const [row] = buildOrderRows([], paid);
  assert.deepEqual(row.contacts, { callNumber: '254722000002' });
  const [plain] = buildOrderRows([], parseLedger(JSON.stringify([base])));
  assert.equal(Object.hasOwn(plain, 'contacts'), false);
});
```
REAL LIFE: receipts saved before this feature carry no contacts and must keep working unchanged. REAL LIFE: the shop's contacts are kept, but only the good parts. REAL LIFE: junk in the browser's memory never becomes a link. REAL LIFE: the order card receives the contacts for a paid order.

## IF YOU ONLY READ THIS PART



Use it like this: ``

## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| an old receipt has no contacts key at all | receipts saved before this feature carry no contacts and must keep working unchanged. |
| good contacts are kept and bad numbers dropped | the shop's contacts are kept, but only the good parts. |
| contacts that are not usable are not stored | junk in the browser's memory never becomes a link. |
| a paid row carries the contacts to the order card | the order card receives the contacts for a paid order. |
