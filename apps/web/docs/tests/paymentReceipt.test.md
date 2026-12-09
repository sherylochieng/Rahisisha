# paymentReceipt.test.mjs

**FILE: apps/web/tests/paymentReceipt.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/paymentReceipt.test.mjs](../../tests/paymentReceipt.test.mjs) : the code itself.
- [apps/web/docs/tests/paymentReceipt.test.md](paymentReceipt.test.md) : its own guide
- [apps/web/src/lib/paymentReceipt.js](../../src/lib/paymentReceipt.js) : the code under test
- [apps/web/src/lib/shopContacts.js](../../src/lib/shopContacts.js) : whatsappHref, which this file relies on
- [apps/web/src/components/owner/payments/PaidOrdersList.js](../../src/components/owner/payments/PaidOrdersList.js) : apps/web/src/components/owner/orders/MarkPaidBox.js  show the button

## WHY THIS FILE EXISTS

A receipt goes to a real customer. These tests pin what it says, who it goes to, and when no button may be drawn.

## WHY IMPORTANT

A receipt to the wrong phone, or with the wrong amount, is a privacy slip and a dispute waiting to happen.

## DANGER

If the no-phone test is removed, a change could draw a link to a blank number, which opens WhatsApp to nobody.

## WHAT IT SOLVES

Real life: Wanjiru's KES 3,500 order is marked paid and the receipt text and link are exactly right for her phone.

## SYSTEM DESIGN PRINCIPLE

Test the pure core directly; one behaviour per test; examples taken from real situations.

## SYSTEM DESIGN

Layer: test (plain node --test). Flow: test -> paymentReceipt.js (pure) -> shopContacts.js. Nothing is mocked.

## RULES

1. Each test has a REAL LIFE line. 2. Imports end in .js. 3. Never change an expectation to fit the code before asking who the message hurts.

## WHY IT IS USED

Runs with the whole web suite before every push.

## PRACTICAL EXAMPLE

Test 2 gives an order of ten items and expects six lines followed by "and 4 more", so the message stays short on a phone.

## DECISIONS

Exact full-text checks on the first test (a receipt is a document, so every line matters); looser checks elsewhere.

## WHERE USED

apps/web/package.json test script, with the other tests in apps/web/tests.

## TRADEOFFS

Gain: the wording is pinned. Cost: changing the wording means updating test 1 on purpose, which is the point.

## HOW TO USE

node --test tests/paymentReceipt.test.mjs

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find its REAL LIFE line. 1 wording or amount wrong (customer sees a wrong receipt), 2 long orders, 3 missing facts,
  4 no phone (a dead link), 5 privacy (the receipt must not leak other things).

## REUSE IN FUTURE PROJECTS

1. Salon app: the same tests for a booking confirmation. 2. School fee app: for a fee receipt. Copy, rename the fields.

## WHEN SOMETHING GOES WRONG

Test 1 fails after a wording change -> update the expected text on purpose. Test 4 fails -> never draw a link without a valid phone: fix the code, not the test.

## EXPLAINED PIECE BY PIECE

row() builds a paid order row. Test 1 the full text, 2 long lists, 3 missing facts, 4 no phone, 5 nothing private in the message.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { receiptMessage, receiptHref } from '../src/lib/paymentReceipt.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const row = (over = {}) => ({
  customerName: 'Wanjiru', customerPhone: '254712345678', orderRef: 'ORD-AB12CD34', amountCents: 350000, code: 'QGH7XK2L',
  paidAt: '2026-12-09T14:05:00.000Z', items: [{ name: 'Maxi dress', label: 'Blue / M', quantity: 1 }], ...over,
});
```

WHAT THIS IS: one paid row as GET /v1/payments returns it. Pass changes to override single fields.

```js
test('1. the receipt says who it is for, the order, the items, the amount and the code', () => {
  const text = receiptMessage(row(), 'Zawadi Fashions');
  const lines = text.split('\n');
  assert.equal(lines[0], 'Hello Wanjiru, thank you for your order.');
  assert.equal(lines[1], 'Receipt from Zawadi Fashions');
  assert.equal(lines[2], 'Order: ORD-AB12CD34');
  assert.equal(lines[3], 'Items: 1 x Maxi dress (Blue / M)');
  assert.match(lines[4], /^Paid: KES 3,500\.00 on /);
  assert.equal(lines[5], 'M-Pesa code: QGH7XK2L');
});
```

REAL LIFE: the customer reads this on WhatsApp. Every line must be right: who, which order, what, how much, the code.

```js
test('2. a long order shows six items then "and N more"', () => {
  const items = Array.from({ length: 10 }, (_, i) => ({ name: `Item ${i + 1}`, label: null, quantity: 1 }));
  const text = receiptMessage(row({ items }), 'Zawadi');
  assert.match(text, /Item 6, and 4 more|Item 6 and 4 more/);
  assert.doesNotMatch(text, /Item 7/);
});
```

REAL LIFE: a wedding order of ten items must still fit on a phone screen.

```js
test('3. missing facts are left out, never printed as undefined', () => {
  const text = receiptMessage(row({ code: null, items: [], customerName: '', paidAt: null }), '');
  assert.doesNotMatch(text, /undefined|null|M-Pesa code|Items:/);
  assert.match(text, /^Hello, thank you for your order\./);
  assert.match(text, /Receipt from our shop/);
  assert.match(text, /Paid: KES 3,500\.00$/m);
});
```

REAL LIFE: an automatic payment may have no code and an old order may have no items; the message must never say undefined or show empty lines.

```js
test('4. no valid phone gives no link; a valid phone gives a wa.me link with the text', () => {
  assert.equal(receiptHref(row({ customerPhone: null }), 'Zawadi'), '');
  assert.equal(receiptHref(row({ customerPhone: 'abc' }), 'Zawadi'), '');
  assert.equal(receiptHref(null, 'Zawadi'), '');
  const href = receiptHref(row(), 'Zawadi');
  assert.match(href, /^https:\/\/wa\.me\/254712345678\?text=/);
  assert.equal(decodeURIComponent(href.split('?text=')[1]), receiptMessage(row(), 'Zawadi'));
});
```

REAL LIFE: no phone on the customer means no button. A link to a blank number opens WhatsApp to nobody.

```js
test('5. the receipt holds nothing private', () => {
  const text = receiptMessage(row({ payTo: { number: '5123456' }, notes: 'secret' }), 'Zawadi');
  assert.doesNotMatch(text, /5123456|secret|254712345678/);
});
```

REAL LIFE: the customer must learn nothing the owner has not chosen to share: no till, no other orders, no phone numbers in the text.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Test 1 fails after a wording change -> update the expected text on purpose. Test 4 fails -> never draw a link without a valid phone: fix the code, not the test.

## If you only read this part

- **Why This File Exists:**   A receipt goes to a real customer. These tests pin what it says, who it goes to, and when no button may be drawn.
- **What It Solves:**   Real life: Wanjiru's KES 3,500 order is marked paid and the receipt text and link are exactly right for her phone.
- **How To Use:**   node --test tests/paymentReceipt.test.mjs THIS WHEN A TEST FAILS   Read the test name as a sentence, find its REAL LIFE line. 1 wording or amount wrong (customer sees a wrong receipt), 2 long orders, 3 missing facts,   4 no phone (a dead link), 5 privacy (the receipt must not leak other things).
