# paymentCheckAnswer.js: the kind answer to "check my payment"

**File:** [`apps/web/src/lib/paymentCheckAnswer.js`](../../../src/lib/paymentCheckAnswer.js)

**RELATED FILES**
- [paymentCheckAnswer.js](../../../src/lib/paymentCheckAnswer.js) the code itself
- [paymentCheckAnswer.test.mjs](../../../tests/paymentCheckAnswer.test.mjs) | [test guide](../../tests/paymentCheckAnswer.test.md)
- [useMyOrders.js](../../../src/hooks/useMyOrders.js) | [guide](../hooks/useMyOrders.md) uses `answerData` and `describeCheck`
- [WaitingPaymentCheck.js](../../../src/components/market/WaitingPaymentCheck.js) | [guide](../components/market/WaitingPaymentCheck.md) the button
- [MyOrdersView.js](../../../src/components/market/MyOrdersView.js) | [guide](../components/market/MyOrdersView.md) the card
- [PaymentStatus.js](../../../src/components/shop/PaymentStatus.js) | [guide](../components/shop/PaymentStatus.md) the waiting screen
- [myOrders.js](../../../src/lib/myOrders.js) `classifyOrderStatus`, the one definition of paid / failed / waiting
- [checkoutApi.js](../../../src/lib/checkoutApi.js) `checkPayment`
- [checkout.controller.js](../../../../api/src/controllers/checkout.controller.js) the `too_soon` refusal (one check per order every 5 seconds)

## WHY THIS FILE EXISTS
A shopper who paid but whose card still says "Waiting for M-Pesa" needs one button that asks M-Pesa, and a kind sentence for every answer. This file turns whatever the server said into one of six answers with the words to show. It also holds `answerData`, which safely opens a server reply.

## WHY IMPORTANT
Without kind answers the shopper taps again and again, or pays twice. Without `answerData` the orders page misread every server reply: it handed the whole `{ ok, data }` envelope to code that expects the order, so it always answered "waiting" and a card could never turn Paid by itself.

## DANGER
1. It only decides words. Only the server, after asking Safaricom, decides that money was paid.
2. `notYet` must say the payment is safe if the SMS came, and must never invite a second payment.
3. Never show a raw server error.

## WHAT IT SOLVES (real life)
Amina paid KES 20, got the SMS, and the card says Waiting for M-Pesa. She taps Check my payment. If M-Pesa confirmed, the card turns Paid. If not, she reads "M-Pesa has not confirmed yet. If you got the M-Pesa SMS, your payment is safe."

## SYSTEM DESIGN
```
card button -> checkPayment (API -> Safaricom) -> { ok, data } | { ok:false, error } -> describeCheck -> { kind, text } -> card
```
Functional core, layer lib. In: the reply of `checkPayment`. Out: `{ kind, text }`, kind is `paid`, `failed`, `notYet`, `tooSoon`, `offline` or `gone`. Never touches network, storage or React. Bad input becomes `offline`.

## SYSTEM DESIGN PRINCIPLE
Functional core and imperative shell; single source of truth for the words; graceful degradation; defence in depth (server limit plus a disabled button).

## RULES
1. paid / failed / waiting come from `classifyOrderStatus`.
2. `too_soon` means wait a few seconds; `not_found` means the order is gone; anything else is `offline`.
3. The `notYet` text never says "pay again".

## DECISIONS
Six kinds because each needs different words and a different next step. `answerData` lives here so "open the envelope" is written, and tested, once.

## TRADEOFFS
Easy to reword and test. The six kinds are a small convention to remember.

## HOW TO USE
```js
import { describeCheck, answerData } from '../lib/paymentCheckAnswer';
const reply = await checkPayment(slug, orderId);
const { kind, text } = describeCheck(reply);
const order = answerData(reply);   // the order data, or null
```

## REUSE IN FUTURE PROJECTS
1. **Booking app with deposits:** a "Check my deposit" button on a waiting booking card; change the words and the paid rule.
2. **School fee tracker:** "Check my payment" on an unpaid invoice row.
Rahisisha-specific: M-Pesa words and the `too_soon` code. Copy this file, its test, the card button and the hook function. First test: `paymentCheckAnswer.test.mjs`.

## LINE BY LINE
```js
export function answerData(reply) {
  return reply && reply.ok === true && reply.data && typeof reply.data === 'object' ? reply.data : null;
}
```
`checkoutApi` returns `{ ok: true, data }` or `{ ok: false, error }`. This opens the envelope: it gives the data only for a successful reply with an object inside, else `null`. Real life: opening the envelope before reading the letter. The old bug read the envelope itself as the order.

```js
const data = answerData(reply);
if (data) {
  const verdict = classifyOrderStatus(data);
  if (verdict === 'paid') return { kind: 'paid', text: 'Payment received.' };
  if (verdict === 'failed') return { kind: 'failed', text: 'M-Pesa says this payment did not go through. You can pay again.' };
  if (verdict === 'closed') return { kind: 'gone', text: 'This order was closed by the shop.' };
  return { kind: 'notYet', text: '... your payment is safe. Try again in a minute, or call the shop.' };
}
```
A successful reply: the app's one definition of paid / failed / cancelled decides. Anything else is "not confirmed yet", with the safe wording.

```js
const code = reply && reply.error && typeof reply.error.code === 'string' ? reply.error.code : '';
if (code === 'too_soon') return { kind: 'tooSoon', text: 'Please wait a few seconds, then try again.' };
if (code === 'not_found') return { kind: 'gone', text: 'We could not find this order any more.' };
return { kind: 'offline', text: 'Could not check right now. Check your internet and try again.' };
```
A refusal: the server's code picks the sentence. Unknown codes and missing replies are `offline`, so the shopper always gets a kind line.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| A card never turns Paid though the shop shows paid | a server reply used without `answerData` | the hook | unwrap it |
| Wrong wording for a refusal | a new error code | `describeCheck` | add the code |
| Test fails | see the test guide | `tests/paymentCheckAnswer.test.mjs` | read the row |

## IF YOU ONLY READ THIS PART
`answerData` opens the server's envelope. `describeCheck` turns any reply into paid, failed, notYet, tooSoon, offline or gone, with a kind sentence. Not-yet always says the payment is safe.
