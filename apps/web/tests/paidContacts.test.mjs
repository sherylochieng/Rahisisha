// FILE: apps/web/tests/paidContacts.test.mjs
// RELATED FILES: src/lib/paidOrders.js, src/lib/myOrders.js (tested here); docs/tests/paidContacts.test.md (guide)
// WHY THIS FILE EXISTS: pins how a shop's contacts are kept with a paid order and passed to the order card.
// DANGER: bad numbers kept from the network, or old receipts (no contacts) breaking.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLedger } from '../src/lib/paidOrders.js';
import { buildOrderRows } from '../src/lib/myOrders.js';

// WHAT THIS IS: one paid entry as it would be stored.
const base = { orderId: 'o1', slug: 'aminas', shopName: 'Amina', totalCents: 1000, paidAt: '2026-12-01T10:00:00.000Z' };

// REAL LIFE: receipts saved before this feature carry no contacts and must keep working unchanged.
test('an old receipt has no contacts key at all', () => {
  const [line] = parseLedger(JSON.stringify([base]));
  assert.equal(Object.hasOwn(line, 'contacts'), false);
});
// REAL LIFE: the shop's contacts are kept, but only the good parts.
test('good contacts are kept and bad numbers dropped', () => {
  const [line] = parseLedger(JSON.stringify([{ ...base, contacts: { whatsappNumber: '254711000001', callNumber: 'nope', deliveryNote: '1-2 days' } }]));
  assert.deepEqual(line.contacts, { whatsappNumber: '254711000001', deliveryNote: '1-2 days' });
});
// REAL LIFE: junk in the browser's memory never becomes a link.
test('contacts that are not usable are not stored', () => {
  const [line] = parseLedger(JSON.stringify([{ ...base, contacts: 'x' }]));
  assert.equal(Object.hasOwn(line, 'contacts'), false);
});
// REAL LIFE: the order card receives the contacts for a paid order.
test('a paid row carries the contacts to the order card', () => {
  const paid = parseLedger(JSON.stringify([{ ...base, contacts: { callNumber: '254722000002' } }]));
  const [row] = buildOrderRows([], paid);
  assert.deepEqual(row.contacts, { callNumber: '254722000002' });
  const [plain] = buildOrderRows([], parseLedger(JSON.stringify([base])));
  assert.equal(Object.hasOwn(plain, 'contacts'), false);
});
