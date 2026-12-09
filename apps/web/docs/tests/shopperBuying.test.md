# shopperBuying.test.mjs

**FILE: apps/web/tests/shopperBuying.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/shopperBuying.test.mjs](../../tests/shopperBuying.test.mjs) : the code itself.
- [apps/web/docs/tests/shopperBuying.test.md](shopperBuying.test.md) : the guide for this file.
- [apps/web/src/lib/shopperBuying.js](../../src/lib/shopperBuying.js) : manualPay.js : the code under test.
- [apps/web/src/lib/shopContacts.js](../../src/lib/shopContacts.js) : the link builders they reuse.

## WHY THIS FILE EXISTS

proves the product page draws exactly the open doors, falls back safely, and that the Pay to card shows the right words.

## HOW TO USE

node --test tests/shopperBuying.test.mjs

## WHEN A TEST FAILS

read the name as a sentence; tests 1 and 2 matter most (a hiccup must never close a shop).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanBuying, canOrder, inquiryMessage, contactButtons, DEFAULT_BUYING } from '../src/lib/shopperBuying.js';
import { isManualAnswer, payCardView, paidMessage, paidWhatsappHref } from '../src/lib/manualPay.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
test('1. an unreadable answer falls back to Order now only', () => {
  for (const bad of [null, undefined, 'x', {}, { checkout: 'yes' }]) {
    assert.deepEqual(cleanBuying(bad), { ...DEFAULT_BUYING });
  }
  assert.equal(canOrder(cleanBuying(null)), true);
});
```

REAL LIFE: the API hiccups; every shop must behave as yesterday (Order now only), never close.

```js
test('2. a call-only shop cannot be ordered from', () => {
  const b = cleanBuying({ checkout: false, inquiry: false, call: true, callNumber: '254722345678' });
  assert.equal(canOrder(b), false);
  assert.deepEqual(contactButtons(b, {}).map((x) => x.id), ['call']);
});
```

REAL LIFE: Mama Mboga has only Call shop on; the basket must go away.

```js
test('3. the WhatsApp message names the product and carries the link', () => {
  const m = inquiryMessage({ shopName: 'Zawadi', productName: 'Red dress', url: 'https://x.test/p/1' });
  assert.match(m, /Zawadi/);
  assert.match(m, /Red dress/);
  assert.match(m, /https:\/\/x\.test\/p\/1/);
  assert.match(inquiryMessage({ shopName: 'Zawadi' }), /found your shop/);
});
```

REAL LIFE: the chat opens with the product name and link so the owner knows what was asked.

```js
test('4. both contact buttons, in order, with real links', () => {
  const b = cleanBuying({ checkout: true, inquiry: true, call: true, whatsappNumber: '254712345678', callNumber: '254722345678' });
  const list = contactButtons(b, { shopName: 'Zawadi', productName: 'Red dress', url: 'https://x.test/p/1' });
  assert.deepEqual(list.map((x) => x.id), ['inquiry', 'call']);
  assert.match(list[0].href, /^https:\/\/wa\.me\/254712345678\?text=/);
  assert.equal(list[0].external, true);
  assert.equal(list[1].href, 'tel:+254722345678');
  assert.equal(list[1].detail, '0722 345 678');
});
```

REAL LIFE: order WhatsApp first, then Call, and show the number on the Call button.

```js
test('5. a bad number draws no button', () => {
  const b = cleanBuying({ checkout: true, inquiry: true, call: true, whatsappNumber: '123', callNumber: null });
  assert.deepEqual(contactButtons(b, {}), []);
});
```

REAL LIFE: a switch that is on but has no valid number must not draw a dead button.

```js
test('6. a switch that is off draws nothing', () => {
  const b = cleanBuying({ checkout: true, inquiry: false, call: false, whatsappNumber: '254712345678', callNumber: '254722345678' });
  assert.deepEqual(contactButtons(b, {}), []);
});
```

REAL LIFE: a shop with a switch off must not leak the number into a button.

```js
test('7. isManualAnswer needs mode manual and a number', () => {
  assert.equal(isManualAnswer({ mode: 'manual', payTo: { kind: 'till', number: '5123456' } }), true);
  assert.equal(isManualAnswer({ mode: 'manual', payTo: {} }), false);
  assert.equal(isManualAnswer({ orderId: 'x' }), false);
  assert.equal(isManualAnswer({ mode: 'stk', payTo: { kind: 'till', number: '5123456' } }), false, 'only mode manual opens the card');
  assert.equal(isManualAnswer(null), false);
});
```

REAL LIFE: only a real "pay by hand" answer opens the card.

```js
test('8. the Pay to card shows the right rows for till, paybill and number', () => {
  const base = { amountCents: 150000, orderRef: 'ORD-AB12CD34', shopName: 'Zawadi' };
  const till = payCardView({ ...base, payTo: { kind: 'till', number: '5123456' } });
  assert.deepEqual(till.rows.map((r) => r.label), ['Till number', 'Name', 'Amount', 'Order']);
  assert.match(till.rows[2].value, /1,500/);
  const bill = payCardView({ ...base, payTo: { kind: 'paybill', number: '123456', account: 'Zawadi' } });
  assert.deepEqual(bill.rows.map((r) => r.label), ['Paybill', 'Account', 'Name', 'Amount', 'Order']);
  const send = payCardView({ ...base, payTo: { kind: 'send', number: '254712345678' } });
  assert.equal(send.rows[0].label, 'Send money to');
  assert.equal(send.rows[0].value, '0712 345 678');
  assert.equal(till.title, 'Pay to');
});
```

REAL LIFE: the customer must see where to pay, the account for a paybill, the amount and the order.

```js
test('9. the paid message names the order and the amount; no number means no link', () => {
  const data = { shopName: 'Zawadi', orderRef: 'ORD-AB12CD34', amountCents: 150000 };
  assert.match(paidMessage(data), /ORD-AB12CD34/);
  assert.match(paidMessage(data), /1,500/);
  assert.match(paidWhatsappHref('254712345678', data), /^https:\/\/wa\.me\/254712345678\?text=/);
  assert.equal(paidWhatsappHref(null, data), '');
});
```

REAL LIFE: the owner can match the WhatsApp message to the order.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

read the name as a sentence; tests 1 and 2 matter most (a hiccup must never close a shop).

## If you only read this part

- **Why This File Exists:** proves the product page draws exactly the open doors, falls back safely, and that the Pay to card shows the right words.
- **How To Use:** node --test tests/shopperBuying.test.mjs

## Week 31 Day 4 update (added, nothing above was removed)

Tests 10 and 11 were added.
- 10: a hand-pay shop's checkout says "Place order, KES ..." with no M-Pesa promise; an automatic shop keeps the old words. REAL LIFE: otherwise a customer waits for a payment prompt that never comes.
- 11: only a real `true` switches the wording on. REAL LIFE: an old API or odd answer must never flip a shop to the hand-pay words.
