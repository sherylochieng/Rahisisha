/**
 * FILE: apps/web/tests/shopperBuying.test.mjs   (Week 31 Day 3, How customers buy: what the shopper sees)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/shopperBuying.test.md : the guide for this file.
 *  - apps/web/src/lib/shopperBuying.js, manualPay.js : the code under test.
 *  - apps/web/src/lib/shopContacts.js : the link builders they reuse.
 *
 * WHY THIS FILE EXISTS: proves the product page draws exactly the open doors, falls back safely, and that the Pay to card shows the right words.
 * HOW TO USE: node --test tests/shopperBuying.test.mjs
 * WHEN A TEST FAILS: read the name as a sentence; tests 1 and 2 matter most (a hiccup must never close a shop).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanBuying, canOrder, inquiryMessage, contactButtons, DEFAULT_BUYING } from '../src/lib/shopperBuying.js';
import { isManualAnswer, payCardView, paidMessage, paidWhatsappHref } from '../src/lib/manualPay.js';

// REAL LIFE: the API hiccups; every shop must behave as yesterday (Order now only), never close.
test('1. an unreadable answer falls back to Order now only', () => {
  for (const bad of [null, undefined, 'x', {}, { checkout: 'yes' }]) {
    assert.deepEqual(cleanBuying(bad), { ...DEFAULT_BUYING });
  }
  assert.equal(canOrder(cleanBuying(null)), true);
});

// REAL LIFE: Mama Mboga has only Call shop on; the basket must go away.
test('2. a call-only shop cannot be ordered from', () => {
  const b = cleanBuying({ checkout: false, inquiry: false, call: true, callNumber: '254722345678' });
  assert.equal(canOrder(b), false);
  assert.deepEqual(contactButtons(b, {}).map((x) => x.id), ['call']);
});

// REAL LIFE: the chat opens with the product name and link so the owner knows what was asked.
test('3. the WhatsApp message names the product and carries the link', () => {
  const m = inquiryMessage({ shopName: 'Zawadi', productName: 'Red dress', url: 'https://x.test/p/1' });
  assert.match(m, /Zawadi/);
  assert.match(m, /Red dress/);
  assert.match(m, /https:\/\/x\.test\/p\/1/);
  assert.match(inquiryMessage({ shopName: 'Zawadi' }), /found your shop/);
});

// REAL LIFE: order WhatsApp first, then Call, and show the number on the Call button.
test('4. both contact buttons, in order, with real links', () => {
  const b = cleanBuying({ checkout: true, inquiry: true, call: true, whatsappNumber: '254712345678', callNumber: '254722345678' });
  const list = contactButtons(b, { shopName: 'Zawadi', productName: 'Red dress', url: 'https://x.test/p/1' });
  assert.deepEqual(list.map((x) => x.id), ['inquiry', 'call']);
  assert.match(list[0].href, /^https:\/\/wa\.me\/254712345678\?text=/);
  assert.equal(list[0].external, true);
  assert.equal(list[1].href, 'tel:+254722345678');
  assert.equal(list[1].detail, '0722 345 678');
});

// REAL LIFE: a switch that is on but has no valid number must not draw a dead button.
test('5. a bad number draws no button', () => {
  const b = cleanBuying({ checkout: true, inquiry: true, call: true, whatsappNumber: '123', callNumber: null });
  assert.deepEqual(contactButtons(b, {}), []);
});

// REAL LIFE: a shop with a switch off must not leak the number into a button.
test('6. a switch that is off draws nothing', () => {
  const b = cleanBuying({ checkout: true, inquiry: false, call: false, whatsappNumber: '254712345678', callNumber: '254722345678' });
  assert.deepEqual(contactButtons(b, {}), []);
});

// REAL LIFE: only a real "pay by hand" answer opens the card.
test('7. isManualAnswer needs mode manual and a number', () => {
  assert.equal(isManualAnswer({ mode: 'manual', payTo: { kind: 'till', number: '5123456' } }), true);
  assert.equal(isManualAnswer({ mode: 'manual', payTo: {} }), false);
  assert.equal(isManualAnswer({ orderId: 'x' }), false);
  assert.equal(isManualAnswer({ mode: 'stk', payTo: { kind: 'till', number: '5123456' } }), false, 'only mode manual opens the card');
  assert.equal(isManualAnswer(null), false);
});

// REAL LIFE: the customer must see where to pay, the account for a paybill, the amount and the order.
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

// REAL LIFE: the owner can match the WhatsApp message to the order.
test('9. the paid message names the order and the amount; no number means no link', () => {
  const data = { shopName: 'Zawadi', orderRef: 'ORD-AB12CD34', amountCents: 150000 };
  assert.match(paidMessage(data), /ORD-AB12CD34/);
  assert.match(paidMessage(data), /1,500/);
  assert.match(paidWhatsappHref('254712345678', data), /^https:\/\/wa\.me\/254712345678\?text=/);
  assert.equal(paidWhatsappHref(null, data), '');
});

// -----------------------------------------------------------------------------
// (Week 31 Day 4) checkout wording for shops that take payment by hand.
// -----------------------------------------------------------------------------

// REAL LIFE: a shop with a saved till sends no M-Pesa prompt. The button must not promise one, or the customer waits for a prompt that never comes.
test('10. a hand-pay shop says Place order; an automatic shop keeps the M-Pesa words', async () => {
  const { checkoutWords } = await import('../src/lib/shopperBuying.js');
  const hand = checkoutWords(true, 'KES 1,220.00');
  assert.equal(hand.button, 'Place order, KES 1,220.00');
  assert.equal(hand.heading, 'Your details');
  assert.doesNotMatch(Object.values(hand).join(' '), /M-Pesa/, 'no M-Pesa promise on a hand-pay shop');
  const auto = checkoutWords(false, 'KES 1,220.00');
  assert.equal(auto.button, 'Pay KES 1,220.00 with M-Pesa');
  assert.equal(auto.heading, 'Pay with M-Pesa');
  assert.equal(auto.busy, 'Sending M-Pesa request…');
});

// REAL LIFE: an old API, a failed fetch, or a strange answer must never switch a shop to the hand-pay words.
test('11. only a real true turns on the hand-pay words', async () => {
  const { checkoutWords } = await import('../src/lib/shopperBuying.js');
  assert.equal(cleanBuying({ checkout: true, handPay: true }).handPay, true);
  for (const v of [undefined, 'true', 1, null, {}]) assert.equal(cleanBuying({ checkout: true, handPay: v }).handPay, false);
  assert.equal(cleanBuying(null).handPay, false);
  assert.equal(checkoutWords('true', 'KES 1.00').button, 'Pay KES 1.00 with M-Pesa');
  assert.equal(DEFAULT_BUYING.handPay, false);
});
