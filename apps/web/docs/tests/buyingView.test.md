# buyingView.test.mjs

**FILE: apps/web/tests/buyingView.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/buyingView.test.mjs](../../tests/buyingView.test.mjs) : the code itself.
- [apps/web/docs/tests/buyingView.test.md](buyingView.test.md) : the guide for this file.
- [apps/web/src/lib/buyingView.js](../../src/lib/buyingView.js) : markPaid.js, paymentsView.js : the code under test.
- [apps/web/src/lib/ownerOrdersView.js](../../src/lib/ownerOrdersView.js) : the Waiting for payment filter, card and pill.

## WHY THIS FILE EXISTS

proves the owner's switches, the Mark as paid code rule, the Payments filters and the Waiting filter behave.

## HOW TO USE

node --test tests/buyingView.test.mjs

## WHEN A TEST FAILS

read the name as a sentence; tests 3, 8 and 14 matter most (a shop with no way to sell, a bad code, a wrong filter word).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { buyingDraft, buyingProblems, buyingBody, buyingApiProblems, buttonsPreview } from '../src/lib/buyingView.js';
import { normaliseCode, codeProblem, markPaidBody, showMarkPaid, paymentFacts } from '../src/lib/markPaid.js';
import { parsePaymentsSearch, paymentsQuery, paymentsHref, rowView, totalsView, METHOD_CHIPS } from '../src/lib/paymentsView.js';
import { OWNER_FILTERS, OWNER_CHIPS, listParams, filterCount, overviewCards, cardView, confirmedLabel, filterFromAddress, waitingPaymentLine } from '../src/lib/ownerOrdersView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const ok = { hasWhatsapp: true, hasCallNumber: true };
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
test('1. a new shop starts with Order now on', () => {
  const d = buyingDraft(undefined);
  assert.deepEqual([d.checkout, d.inquiry, d.call], [true, false, false]);
});
```

REAL LIFE: a brand-new shop opens the page; Order now starts on, like the API.

```js
test('2. a saved till fills the boxes', () => {
  const d = buyingDraft({ checkout: true, inquiry: true, call: false, pay: { kind: 'till', number: '5123456' } });
  assert.equal(d.number, '5123456');
  assert.equal(d.inquiry, true);
});
```

REAL LIFE: the saved till shows in the box when the owner returns.

```js
test('3. all three off is a problem', () => {
  const p = buyingProblems({ checkout: false, inquiry: false, call: false }, ok);
  assert.match(p.checkout, /at least one/);
});
```

REAL LIFE: a shop that cannot be bought from must not be saved.

```js
test('4. call only needs no pay details', () => {
  const d = buyingDraft({ checkout: false, inquiry: false, call: true });
  assert.deepEqual(buyingProblems(d, ok), {});
  assert.deepEqual(buyingBody(d), { checkout: false, inquiry: false, call: true });
});
```

REAL LIFE: Mama Mboga has no WhatsApp; call only is fine and needs no till.

```js
test('5. Order now needs a valid till', () => {
  const d = { ...buyingDraft({}), number: '12' };
  assert.match(buyingProblems(d, ok).number, /5 to 7 digits/);
});
```

REAL LIFE: Order now on with an empty till box must say so under the box.

```js
test('6. WhatsApp and call need numbers in the profile', () => {
  const d = { ...buyingDraft({ checkout: false }), inquiry: true, call: true };
  const p = buyingProblems(d, { hasWhatsapp: false, hasCallNumber: false });
  assert.ok(p.inquiry && p.call);
});
```

REAL LIFE: the chat and call buttons need numbers in the shop profile.

```js
test('7. the body carries pay details only while Order now is on', () => {
  const till = buyingBody({ ...buyingDraft({}), number: ' 5123456 ' });
  assert.deepEqual(till, { checkout: true, inquiry: false, call: false, pay: { kind: 'till', number: '5123456' } });
  const bill = buyingBody({ checkout: true, inquiry: false, call: false, kind: 'paybill', number: '123456', account: ' Zawadi ' });
  assert.equal(bill.pay.account, 'Zawadi');
});
```

REAL LIFE: the paybill account goes to the API only for paybill.

```js
test('8. API details land under the right box', () => {
  assert.deepEqual(buyingApiProblems({ 'pay.number': 'bad', inquiry: 'x', other: 'y' }), { number: 'bad', inquiry: 'x' });
  assert.deepEqual(buyingApiProblems(null), {});
});
```

REAL LIFE: the API names a box; the red note goes there.

```js
test('9. the preview lists only the buttons that are on', () => {
  assert.deepEqual(buttonsPreview({ checkout: true, inquiry: true, call: true }).map((b) => b.id), ['checkout', 'inquiry', 'call']);
  assert.equal(buttonsPreview({ checkout: true })[0].style, 'primary');
  assert.deepEqual(buttonsPreview({}), []);
});
```

REAL LIFE: the preview shows only open doors, Order now first and orange.

```js
test('10. the code is tidied and checked', () => {
  assert.equal(normaliseCode(' qwe12 abcd3 '), 'QWE12ABCD3');
  assert.equal(codeProblem(''), '');
  assert.equal(codeProblem('qwe12abcd3'), '');
  assert.match(codeProblem('paid ok'), /8 to 12/);
  assert.deepEqual(markPaidBody(''), {});
  assert.deepEqual(markPaidBody('qwe12abcd3'), { code: 'QWE12ABCD3' });
});
```

REAL LIFE: pasted codes arrive messy.

```js
test('11. Mark as paid shows only for an unpaid order shown the Pay to card', () => {
  assert.equal(showMarkPaid({ status: 'created', payment: { awaitingSince: 'x' } }), true);
  assert.equal(showMarkPaid({ status: 'created', payment: {} }), false);
  assert.equal(showMarkPaid({ status: 'paid', payment: { awaitingSince: 'x' } }), false);
  assert.equal(showMarkPaid(null), false);
});
```

REAL LIFE: the button must not appear on a paid order.

```js
test('12. payment facts read who confirmed', () => {
  const f = paymentFacts({ status: 'paid', payment: { method: 'till', confirmedBy: 'owner' } });
  assert.deepEqual(f.lines.map((l) => l.value), ['Till', 'Confirmed by you']);
  assert.equal(paymentFacts({ status: 'created', payment: { saidPaidAt: 'x' } }).saidPaid, true);
  assert.equal(paymentFacts({ status: 'paid', payment: { saidPaidAt: 'x' } }).saidPaid, false);
});
```

REAL LIFE: the owner sees who vouched for the money.

```js
test('13. the Payments address is never trusted', () => {
  assert.deepEqual(parsePaymentsSearch({ method: 'banana', cursor: '../x' }), { view: 'orders', method: 'all', cursor: null });
  assert.deepEqual(parsePaymentsSearch({ view: 'wallet', method: 'till', cursor: 'a_b-1' }), { view: 'wallet', method: 'till', cursor: 'a_b-1' });
});
```

REAL LIFE: a bad address never breaks Payments.

```js
test('14. method words match the API and the query is built right', () => {
  assert.deepEqual(METHOD_CHIPS.map((c) => c.id), ['all', 'stk', 'till', 'paybill', 'send']);
  assert.equal(paymentsQuery({ method: 'all' }), '?limit=50');
  assert.equal(paymentsQuery({ method: 'till', cursor: 'abc' }), '?limit=50&method=till&cursor=abc');
  assert.equal(paymentsHref(), '/payments');
  assert.equal(paymentsHref({ method: 'till' }), '/payments?method=till');
  assert.equal(paymentsHref({ view: 'wallet' }), '/payments?view=wallet');
});
```

REAL LIFE: the chip words must be the words the API accepts, or the API answers 400.

```js
test('15. a payment row has the right labels', () => {
  const v = rowView({ orderId: 'o1', orderRef: 'ORD-AAAA1111', customerName: 'Amina', amountCents: 150000, method: 'till', confirmedBy: 'owner', code: 'QWE12ABCD3', paidAt: '2026-12-01T10:00:00Z' });
  assert.equal(v.methodLabel, 'Till');
  assert.equal(v.confirmedLabel, 'Confirmed by you');
  assert.equal(rowView({ confirmedBy: 'mpesa' }).confirmedLabel, 'Confirmed by M-Pesa');
  assert.equal(rowView({}).confirmedLabel, '');
  assert.equal(totalsView({ count: 1, totalCents: 100 }).text, '1 order paid');
});
```

REAL LIFE: each paid line says how it was paid and who confirmed it.

```js
test('16. the Waiting filter skips paidOnly; the others keep it', () => {
  assert.deepEqual(listParams({ filter: 'waiting' }), { view: 'waiting' });
  assert.deepEqual(listParams({ filter: 'paid' }), { paidOnly: '1', status: 'paid' });
  assert.ok(OWNER_CHIPS.includes('waiting'));
  assert.ok(OWNER_FILTERS.waiting);
});
```

REAL LIFE: the Waiting list is about UNPAID orders, so it must not send paidOnly.

```js
test('17. waiting count, card, pill and Overview line', () => {
  const ov = { counts: {}, waiting: { count: 3, totalCents: 450000 } };
  assert.equal(filterCount('waiting', ov), 3);
  assert.equal(filterCount('waiting', { counts: {} }), null);
  const card = overviewCards(ov).find((c) => c.id === 'waiting');
  assert.equal(card.value, 3);
  assert.match(card.hint, /to confirm/);
  const c = cardView({ id: 'x', status: 'created', awaiting_payment_at: 't', customer_said_paid_at: 't', paid_confirmed_by: null });
  assert.equal(c.tag.label, 'Waiting for payment');
  assert.equal(c.saidPaid, true);
  assert.equal(cardView({ id: 'x', status: 'created' }).tag.label, 'Unpaid');
  assert.equal(confirmedLabel('owner'), 'Confirmed by you');
  assert.equal(filterFromAddress('waiting'), 'waiting');
  assert.equal(filterFromAddress('banana'), 'all');
  assert.equal(waitingPaymentLine({ count: 0 }), null);
  assert.match(waitingPaymentLine({ count: 1, totalCents: 100 }).text, /1 order is waiting/);
});
```

REAL LIFE: the count, tile, pill and Overview line for waiting orders.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

read the name as a sentence; tests 3, 8 and 14 matter most (a shop with no way to sell, a bad code, a wrong filter word).

## If you only read this part

- **Why This File Exists:** proves the owner's switches, the Mark as paid code rule, the Payments filters and the Waiting filter behave.
- **How To Use:** node --test tests/buyingView.test.mjs
