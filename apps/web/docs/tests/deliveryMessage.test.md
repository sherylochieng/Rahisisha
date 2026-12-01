# **deliveryMessage.test.mjs**

**FILE:** `apps/web/tests/deliveryMessage.test.mjs`

## RELATED FILES

- [tests/deliveryMessage.test.mjs](../../tests/deliveryMessage.test.mjs) : the code itself
- [src/lib/deliveryMessage.js](../../src/lib/deliveryMessage.js) : the file under test

## IF YOU ONLY READ THIS PART

Plain `node --test` tests for the message rules. Run: `cd apps/web && npm test`.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/tests/deliveryMessage.test.mjs

### RELATED FILES

src/lib/deliveryMessage.js (tested here); docs/tests/deliveryMessage.test.md (guide)

### WHY THIS FILE EXISTS

pins the owner's WhatsApp greeting and which phone number is used.

### DANGER

the wrong number sends delivery questions to a stranger.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { shortOrderRef, firstName, itemsText, ownerMessage, ownerContactLinks } from '../src/lib/deliveryMessage.js';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
const order = {
  orderId: '3f9a2b11-0000-4000-8000-000000000001',
  customer: { name: 'Wanjiru Kamau', phone: '254711000001' },
  deliveryPhone: null,
  items: [{ name: 'Red dress', quantity: 1 }, { name: 'Scarf', quantity: 2 }],
};
```

In plain words: WHAT THIS IS: a typical owner order detail.

```js
test('shortOrderRef is six uppercase letters', () => {
  assert.equal(shortOrderRef(order.orderId), '3F9A2B');
  assert.equal(shortOrderRef(null), '');
});
test('firstName takes the first word or falls back', () => {
  assert.equal(firstName(' Wanjiru Kamau '), 'Wanjiru');
  assert.equal(firstName(''), 'there');
  assert.equal(firstName(undefined), 'there');
});
test('itemsText lists at most three items', () => {
  assert.equal(itemsText(order.items), 'Red dress x1, Scarf x2');
  const five = Array.from({ length: 5 }, (_, i) => ({ name: 'I' + i, quantity: 1 }));
  assert.equal(itemsText(five), 'I0 x1, I1 x1, I2 x1 and 2 more');
  assert.equal(itemsText([]), '');
});
test('ownerMessage asks where to deliver', () => {
  const m = ownerMessage(order);
  assert.match(m, /^Hi Wanjiru, we got your order 3F9A2B \(Red dress x1, Scarf x2\)\./);
  assert.match(m, /Where should we deliver it\?/);
  assert.doesNotMatch(m, /254|KES/);
});
test('ownerContactLinks prefers the delivery number', () => {
  const a = ownerContactLinks(order);
  assert.equal(a.number, '254711000001');
  assert.match(a.whatsapp, /^https:\/\/wa\.me\/254711000001\?text=/);
  assert.equal(a.call, 'tel:+254711000001');
  const b = ownerContactLinks({ ...order, deliveryPhone: '254722000002' });
  assert.equal(b.number, '254722000002');
  assert.equal(b.pretty, '0722 000 002');
});
test('ownerContactLinks gives empty links without a valid number', () => {
  const x = ownerContactLinks({ orderId: order.orderId, customer: { name: 'A', phone: '0711' }, deliveryPhone: 'abc' });
  assert.equal(x.number, '');
  assert.equal(x.whatsapp, '');
  assert.equal(x.call, '');
  assert.equal(ownerContactLinks(null).number, '');
});
```

In plain words: REAL LIFE: both people can read the short code out loud. REAL LIFE: a friendly hello even when the name is missing. REAL LIFE: a long basket does not make a giant message. REAL LIFE: the typed greeting asks where to deliver and holds no number or amount. REAL LIFE: the delivery number the shopper gave wins over the M-Pesa number. REAL LIFE: no good number means no button, never a broken link.

## HOW TO USE THIS WHEN A TEST FAILS

1. Read the failing test name as a sentence.
2. Find its block above and read the REAL LIFE line: that is who is hurt.
3. Decide urgency: money or wrong delivery status = fix now; wording = fix soon.
4. Open the code file named in RELATED FILES and fix the rule, never the test, unless the rule was changed on purpose.

## WHEN SOMETHING GOES WRONG

- A red test means the rule in src/lib/deliveryMessage.js changed. Read the test name, then the REAL LIFE line above it.
