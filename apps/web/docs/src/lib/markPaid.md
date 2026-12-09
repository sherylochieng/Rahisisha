# markPaid.js

**FILE: apps/web/src/lib/markPaid.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/markPaid.js](../../../src/lib/markPaid.js) : the code itself.
- [apps/web/docs/src/lib/markPaid.md](markPaid.md) : its own guide
- [apps/web/src/hooks/useMarkPaid.js](../../../src/hooks/useMarkPaid.js) : the hook that calls these functions and sends the request
- [apps/web/src/components/owner/orders/MarkPaidBox.js](../../../src/components/owner/orders/MarkPaidBox.js) : the box that draws the code field and the button
- [apps/web/src/components/owner/orders/OrderDetailPanel.js](../../../src/components/owner/orders/OrderDetailPanel.js) : shows the box when showMarkPaid() says so
- [apps/api/src/services/manualPaymentParams.js](../../../../api/src/services/manualPaymentParams.js) : parseMarkPaid: the API rule this mirrors (8 to 12 letters and digits, optional)
- [apps/api/src/controllers/ownerPayment.controller.js](../../../../api/src/controllers/ownerPayment.controller.js) : POST /v1/orders/:id/mark-paid, the other end
- [apps/web/tests/buyingView.test.mjs](../../../tests/buyingView.test.mjs) : tests every function here

## WHY THIS FILE EXISTS

A shop with a till but no automatic M-Pesa never gets a message from Safaricom. The owner sees the money in her own M-Pesa and presses "Mark as paid" on the order. This file holds the small decisions: when the button shows, whether the typed M-Pesa code is acceptable, what the request body is, and what line to print about who confirmed.

## WHY IMPORTANT

"Mark as paid" is how an order becomes real money in the books. The wrong rule here marks a paid order twice, hides the button on an order that needs it, or sends a code the API will refuse.

## DANGER

If showMarkPaid shows the button on an already paid order, the owner taps it and gets a confusing refusal. If the code rule drifts from the API (apps/api/src/services/manualPaymentParams.js), the owner sees green here and red from the server. The API is the real gate.

## WHAT IT SOLVES

Zawadi sees QWE12ABCD3 in her M-Pesa message, pastes it with a space and in lower case. We tidy it to QWE12ABCD3 and send it. She leaves it empty: also fine.

## SYSTEM DESIGN PRINCIPLE

Functional core / imperative shell, defence in depth (quick check, API check, database CHECK), single source of truth for the code shape.

## SYSTEM DESIGN

Architecture: functional core with a thin hook and component around it. Layer: lib.
  Flow: Owner phone -> MarkPaidBox -> useMarkPaid -> [markPaid.js: showMarkPaid, codeProblem, markPaidBody] -> POST mark-paid -> API -> markOrderPaid -> Postgres.
  In: plain strings and the order detail object. Out: strings, booleans, small objects. Must never: call fetch, touch React, throw.
  Dependants: useMarkPaid.js, MarkPaidBox.js, OrderDetailPanel.js. Scale: pure and tiny. Bad input becomes a message.

## RULES

1. The button shows only for an unpaid order the customer was shown "Pay to" for (status created and payment.awaitingSince set).
  2. The code is optional. When given: trimmed, spaces removed, upper-cased, 8 to 12 letters and digits.
  3. The body is {} with no code and { code } with one. Nothing else is ever sent.
  4. Confirmed labels read "Confirmed by you" or "Confirmed by M-Pesa".

## WHY IT IS USED

The hook and the box would otherwise each hold a copy of the code rule.

## PRACTICAL EXAMPLE

normaliseCode(' qwe12abcd3 ') -> 'QWE12ABCD3'; codeProblem('paid ok') -> 'An M-Pesa code is 8 to 12 letters and numbers.'; markPaidBody('') -> {}

## DECISIONS

Remove inner spaces too (people paste "QWE12 ABCD3"). The API trims only the ends; the web tidies more because it is friendlier, and what it sends is always valid.

## WHERE USED

useMarkPaid.js, MarkPaidBox.js, OrderDetailPanel.js, tests/buyingView.test.mjs.

## TRADEOFFS

Gain: instant kind messages, testable. Cost: the code shape exists twice (here and API). Both tests name the same pattern.

## HOW TO USE

import { showMarkPaid, codeProblem, markPaidBody, paymentFacts } from '../lib/markPaid';
  if (showMarkPaid(order)) { const problem = codeProblem(text); if (!problem) send(markPaidBody(text)); }

## REUSE IN FUTURE PROJECTS

1. School fee tracker: bursar marks a fee paid, optional receipt number. Change the pattern and words.
  2. Farm marketplace: seller confirms a bank transfer, optional reference. Same four functions.
  Specific to Rahisisha: M-Pesa code shape. General: "confirm by hand with an optional reference".
  Copy checklist: this file and its test. First test to run: tests/buyingView.test.mjs.

## WHEN SOMETHING GOES WRONG

Symptom: button missing on an order waiting for payment. Cause: the detail has no payment.awaitingSince (API detail change not deployed). Fix: deploy the order detail change.
  Symptom: red "8 to 12 letters and numbers" for a real code. Cause: the code has a dash or symbol. Fix: paste letters and digits only.

## EXPLAINED PIECE BY PIECE

PIECE 1 CODE_MESSAGE and the pattern   PIECE 2 normaliseCode   PIECE 3 codeProblem   PIECE 4 markPaidBody   PIECE 5 showMarkPaid   PIECE 6 paymentFacts

PIECE 1: the one message and the one pattern (mirrors the API).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const CODE_MESSAGE = 'An M-Pesa code is 8 to 12 letters and numbers.';
const CODE_PATTERN = /^[A-Z0-9]{8,12}$/;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function normaliseCode(raw) {
  return String(raw ?? '').replace(/\s+/g, '').toUpperCase();
}
```

PIECE 2: normaliseCode(raw) -> tidy text. Real life: the clerk wipes the smudges off the receipt number.

```js
export function codeProblem(raw) {
  const code = normaliseCode(raw);
  if (code === '') return '';
  return CODE_PATTERN.test(code) ? '' : CODE_MESSAGE;
}
```

PIECE 3: codeProblem(raw) -> '' when fine (empty is fine: the code is optional), else the message.

```js
export function markPaidBody(raw) {
  const code = normaliseCode(raw);
  return code === '' ? {} : { code };
}
```

PIECE 4: markPaidBody(raw) -> what the page sends. Real life: the envelope holds only the code, if there is one.

```js
export function showMarkPaid(order) {
  const o = order && typeof order === 'object' ? order : {};
  return o.status === 'created' && !!(o.payment && o.payment.awaitingSince);
}
```

PIECE 5: showMarkPaid(order) -> true only for an unpaid order the customer has been shown the Pay to card for.

```js
const METHOD_WORDS = { stk: 'M-Pesa prompt', till: 'Till', paybill: 'Paybill', send: 'Send money' };
export function paymentFacts(order) {
  const p = order && order.payment && typeof order.payment === 'object' ? order.payment : {};
  const lines = [];
  if (p.method && METHOD_WORDS[p.method]) lines.push({ label: 'Paid by', value: METHOD_WORDS[p.method] });
  if (p.confirmedBy === 'owner') lines.push({ label: 'Confirmed', value: 'Confirmed by you' });
  else if (p.confirmedBy === 'mpesa') lines.push({ label: 'Confirmed', value: 'Confirmed by M-Pesa' });
  // The M-Pesa code is already printed by the panel's receipt line (the detail returns it as mpesaReceipt), so it is not repeated here.
  return { saidPaid: !!p.saidPaidAt && order.status === 'created', lines };
}
```

PIECE 6: paymentFacts(order) -> the short lines for the panel: how it was paid, who confirmed, the code, and whether the customer says they paid. order.payment = { awaitingSince, saidPaidAt, method, confirmedBy, markedAt, code } from GET /v1/orders/:id/detail.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: button missing on an order waiting for payment. Cause: the detail has no payment.awaitingSince (API detail change not deployed). Fix: deploy the order detail change.
  Symptom: red "8 to 12 letters and numbers" for a real code. Cause: the code has a dash or symbol. Fix: paste letters and digits only.

## If you only read this part

- **Why This File Exists:**   A shop with a till but no automatic M-Pesa never gets a message from Safaricom. The owner sees the money in her own M-Pesa and presses "Mark as paid" on the order. This file holds the small decisions: when the button shows, whether the typed M-Pesa code is acceptable, what the request body is, and what line to print about who confirmed.
- **What It Solves:**   Zawadi sees QWE12ABCD3 in her M-Pesa message, pastes it with a space and in lower case. We tidy it to QWE12ABCD3 and send it. She leaves it empty: also fine.
- **How To Use:**   import { showMarkPaid, codeProblem, markPaidBody, paymentFacts } from '../lib/markPaid';   if (showMarkPaid(order)) { const problem = codeProblem(text); if (!problem) send(markPaidBody(text)); }
