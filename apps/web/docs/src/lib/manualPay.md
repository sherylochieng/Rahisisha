# manualPay.js

**FILE: apps/web/src/lib/manualPay.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/manualPay.js](../../../src/lib/manualPay.js) : the code itself.
- [apps/web/docs/src/lib/manualPay.md](manualPay.md) : its own guide
- [apps/web/src/hooks/useManualPay.js](../../../src/hooks/useManualPay.js) : loads the card, says "I have paid", watches for the owner's confirmation
- [apps/web/src/components/shop/ManualPayView.js](../../../src/components/shop/ManualPayView.js) : draws the card and the buttons from the functions below
- [apps/web/src/components/shop/CheckoutForm.js](../../../src/components/shop/CheckoutForm.js) : uses isManualAnswer() to know the shop wants a hand payment
- [apps/web/src/lib/checkoutApi.js](../../../src/lib/checkoutApi.js) : startPayment, sayPaid, fetchOrderStatus
- [apps/web/src/lib/setupView.js](../../../src/lib/setupView.js) : payPreview shows the SAME card to the owner while she types (kept in step by hand)
- [apps/api/src/controllers/checkout.controller.js](../../../../api/src/controllers/checkout.controller.js) : payCheckoutOrder returns { mode: 'manual', payTo, amountCents, orderRef, shopName }
- [apps/web/tests/shopperBuying.test.mjs](../../../tests/shopperBuying.test.mjs) : tests every function here

## WHY THIS FILE EXISTS

A shop with no automatic M-Pesa asks the customer to pay a till, a paybill or a phone number, then confirms by hand. The customer needs a clear card: where to pay, how much, what account name to type, and which order number to mention.

## WHY IMPORTANT

This is the moment money moves. A wrong amount, a missing account name or an unclear number sends money to the wrong place or leaves the owner unable to match a payment.

## DANGER

The amount and numbers come from the API (the order total and the owner's saved details), never from the browser. This file only formats them. Never show a card built from the address bar.

## WHAT IT SOLVES

Real life: Amina orders KES 1,500 from Zawadi Fashions. She sees: Pay to / Till number 5123456 / Zawadi Fashions / Amount KES 1,500 / Order ORD-AB12CD34, and a navy button "I have paid".

## SYSTEM DESIGN PRINCIPLE

Single source of truth (the server decides the amount), functional core, same words as the owner's preview.

## SYSTEM DESIGN

Architecture: functional core. Layer: lib. Flow: CheckoutForm -> POST /pay -> API -> [isManualAnswer, payCardView] -> ManualPayView.
  In: the API answer. Out: rows and strings. Must never: fetch, touch React, throw.
  Dependants: useManualPay, ManualPayView, CheckoutForm, CheckoutFlow.

## RULES

1. Only an answer with mode 'manual' and a pay-to block counts as a hand payment.
  2. Till shows "Till number", paybill shows "Paybill" plus the account, a phone shows "Send money to" in local style (0712 345 678).
  3. Rows are always: where, (account), name, amount, order.

## WHY IT IS USED

The card, the WhatsApp message and the tests share one set of words.

## PRACTICAL EXAMPLE

payCardView({ payTo: { kind: 'till', number: '5123456' }, amountCents: 150000, orderRef: 'ORD-AB12CD34', shopName: 'Zawadi' }).rows[0] -> { label: 'Till number', value: '5123456' }

## DECISIONS

The "I have paid" message names the order and the amount so the owner can match it to the M-Pesa message quickly.

## WHERE USED

useManualPay.js, ManualPayView.js, CheckoutForm.js, tests/shopperBuying.test.mjs.

## TRADEOFFS

Gain: one clear card. Cost: confirmation depends on the owner pressing Mark as paid, which the card says plainly.

## HOW TO USE

if (isManualAnswer(res.data)) { const card = payCardView(res.data); /* draw card.rows */ }

## REUSE IN FUTURE PROJECTS

1. School fee tracker: a parent sees "Pay to Paybill 123456, account = pupil name, amount, receipt reference".
  2. Farm marketplace: a buyer sees the farmer's till and the order reference.
  Specific to Rahisisha: till / paybill / send money. General: a confirm-by-hand card with an order reference.
  Copy checklist: this file and its test. First test: tests/shopperBuying.test.mjs.

## WHEN SOMETHING GOES WRONG

Symptom: the card shows no account for a paybill. Cause: the owner did not save an account name. Fix: owner edits How customers buy.
  Symptom: the amount looks wrong. Cause: the order total changed after the order (delivery fee). Fix: the API total is the truth; refresh.

## EXPLAINED PIECE BY PIECE

PIECE 1 isManualAnswer   PIECE 2 payCardView   PIECE 3 paidMessage

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { formatKes } from './format.js';
import { toLocal } from './setupView.js';
import { whatsappHref } from './shopContacts.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function isManualAnswer(data) {
  return Boolean(data && typeof data === 'object' && data.mode === 'manual' && data.payTo && typeof data.payTo === 'object' && data.payTo.number);
}
```

PIECE 1: isManualAnswer(data) -> true when the API says "pay by hand" and gave a card.

```js
export function payCardView(data) {
  const d = data && typeof data === 'object' ? data : {};
  const p = d.payTo && typeof d.payTo === 'object' ? d.payTo : {};
  const number = p.kind === 'send' ? toLocal(p.number) : String(p.number ?? '');
  const where =
    p.kind === 'till' ? { label: 'Till number', value: number }
    : p.kind === 'paybill' ? { label: 'Paybill', value: number }
    : { label: 'Send money to', value: number };
  const rows = [where];
  if (p.kind === 'paybill' && p.account) rows.push({ label: 'Account', value: String(p.account) });
  rows.push({ label: 'Name', value: String(d.shopName ?? '') });
  rows.push({ label: 'Amount', value: Number.isInteger(d.amountCents) ? formatKes(d.amountCents) : '' });
  rows.push({ label: 'Order', value: String(d.orderRef ?? '') });
  return { title: 'Pay to', rows, note: 'After you pay, tap "I have paid". The shop checks its M-Pesa and confirms your order.' };
}
```

PIECE 2: payCardView(data) -> { title, rows, note }.

```js
export function paidMessage({ shopName, orderRef, amountCents } = {}) {
  const amount = Number.isInteger(amountCents) ? formatKes(amountCents) : '';
  return `Hello ${String(shopName || 'there')}, I have paid ${amount} for order ${String(orderRef || '')}. My M-Pesa message is below.`.replace(/\s+/g, ' ').trim();
}
```

PIECE 3: paidMessage({ shopName, orderRef, amountCents }) -> the WhatsApp text for "send my M-Pesa message to the shop".

```js
export function paidWhatsappHref(whatsappNumber, data) {
  return whatsappHref(whatsappNumber, paidMessage(data || {}));
}
```

PIECE 3: paidWhatsappHref(whatsappNumber, data) -> the link, or '' when the shop shares no WhatsApp number.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the card shows no account for a paybill. Cause: the owner did not save an account name. Fix: owner edits How customers buy.
  Symptom: the amount looks wrong. Cause: the order total changed after the order (delivery fee). Fix: the API total is the truth; refresh.

## If you only read this part

- **Why This File Exists:**   A shop with no automatic M-Pesa asks the customer to pay a till, a paybill or a phone number, then confirms by hand. The customer needs a clear card: where to pay, how much, what account name to type, and which order number to mention.
- **What It Solves:**   Real life: Amina orders KES 1,500 from Zawadi Fashions. She sees: Pay to / Till number 5123456 / Zawadi Fashions / Amount KES 1,500 / Order ORD-AB12CD34, and a navy button "I have paid".
- **How To Use:**   if (isManualAnswer(res.data)) { const card = payCardView(res.data); /* draw card.rows */ }
