// FILE: apps/web/tests/deliveryMessage.test.mjs
// RELATED FILES: src/lib/deliveryMessage.js (tested here); docs/tests/deliveryMessage.test.md (guide)
// WHY THIS FILE EXISTS: pins the owner's WhatsApp greeting and which phone number is used.
// DANGER: the wrong number sends delivery questions to a stranger.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shortOrderRef, firstName, itemsText, ownerMessage, ownerContactLinks } from '../src/lib/deliveryMessage.js';

// WHAT THIS IS: a typical owner order detail.
const order = {
  orderId: '3f9a2b11-0000-4000-8000-000000000001',
  customer: { name: 'Wanjiru Kamau', phone: '254711000001' },
  deliveryPhone: null,
  items: [{ name: 'Red dress', quantity: 1 }, { name: 'Scarf', quantity: 2 }],
};

// REAL LIFE: both people can read the short code out loud.
test('shortOrderRef is six uppercase letters', () => {
  assert.equal(shortOrderRef(order.orderId), '3F9A2B');
  assert.equal(shortOrderRef(null), '');
});
// REAL LIFE: a friendly hello even when the name is missing.
test('firstName takes the first word or falls back', () => {
  assert.equal(firstName(' Wanjiru Kamau '), 'Wanjiru');
  assert.equal(firstName(''), 'there');
  assert.equal(firstName(undefined), 'there');
});
// REAL LIFE: a long basket does not make a giant message.
test('itemsText lists at most three items', () => {
  assert.equal(itemsText(order.items), 'Red dress x1, Scarf x2');
  const five = Array.from({ length: 5 }, (_, i) => ({ name: 'I' + i, quantity: 1 }));
  assert.equal(itemsText(five), 'I0 x1, I1 x1, I2 x1 and 2 more');
  assert.equal(itemsText([]), '');
});
// REAL LIFE: the typed greeting asks where to deliver and holds no number or amount.
test('ownerMessage asks where to deliver', () => {
  const m = ownerMessage(order);
  assert.match(m, /^Hi Wanjiru, we got your order 3F9A2B \(Red dress x1, Scarf x2\)\./);
  assert.match(m, /Where should we deliver it\?/);
  assert.doesNotMatch(m, /254|KES/);
});
// REAL LIFE: the delivery number the shopper gave wins over the M-Pesa number.
test('ownerContactLinks prefers the delivery number', () => {
  const a = ownerContactLinks(order);
  assert.equal(a.number, '254711000001');
  assert.match(a.whatsapp, /^https:\/\/wa\.me\/254711000001\?text=/);
  assert.equal(a.call, 'tel:+254711000001');
  const b = ownerContactLinks({ ...order, deliveryPhone: '254722000002' });
  assert.equal(b.number, '254722000002');
  assert.equal(b.pretty, '0722 000 002');
});
// REAL LIFE: no good number means no button, never a broken link.
test('ownerContactLinks gives empty links without a valid number', () => {
  const x = ownerContactLinks({ orderId: order.orderId, customer: { name: 'A', phone: '0711' }, deliveryPhone: 'abc' });
  assert.equal(x.number, '');
  assert.equal(x.whatsapp, '');
  assert.equal(x.call, '');
  assert.equal(ownerContactLinks(null).number, '');
});
