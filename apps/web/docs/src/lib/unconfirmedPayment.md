# unconfirmedPayment.js: when "waiting" becomes "could not confirm"

**File:** [`apps/web/src/lib/unconfirmedPayment.js`](../../../src/lib/unconfirmedPayment.js)

**RELATED FILES**
- [unconfirmedPayment.js](../../../src/lib/unconfirmedPayment.js) the code itself
- [unconfirmedPayment.test.mjs](../../../tests/unconfirmedPayment.test.mjs) | [test guide](../../tests/unconfirmedPayment.test.md)
- [MyOrdersView.js](../../../src/components/market/MyOrdersView.js) | [guide](../components/market/MyOrdersView.md) the card that uses the rule
- [UnconfirmedPaymentNote.js](../../../src/components/market/UnconfirmedPaymentNote.js) | [guide](../components/market/UnconfirmedPaymentNote.md) the message
- [WaitingPaymentCheck.js](../../../src/components/market/WaitingPaymentCheck.js) | [guide](../components/market/WaitingPaymentCheck.md) the button
- [myOrders.js](../../../src/lib/myOrders.js) the waiting rows and how long they are kept

## WHY THIS FILE EXISTS
A card that says "Waiting for M-Pesa" for ever leaves the shopper stranded. This file holds the one rule that decides when waiting has gone on long enough that the card stops saying "wait" and tells the shopper what to do.

## WHY IMPORTANT
Too early and a normal slow payment looks broken; too late and a stuck shopper loses trust. The number lives in one place.

## DANGER
1. It only changes words and offers contact buttons. It never marks anything paid or failed.
2. A paid or failed row must never become "unconfirmed".
3. A missing or odd date gives "not unconfirmed", never a crash.

## WHAT IT SOLVES (real life)
Amina paid KES 20 and got the SMS but the callback was lost. After 5 minutes her card changes to "Could not confirm" with the shop's Call and WhatsApp.

## SYSTEM DESIGN
```
order row (state, whenIso) + now -> isUnconfirmed -> card draws the note and the contact buttons
```
Functional core, layer lib. In: a row and a Date. Out: true or false. No storage, no network, no React. Bad input is false.

## SYSTEM DESIGN PRINCIPLE
Functional core; single source of truth (5 minutes lives here); graceful degradation.

## RULES
1. Only `state === 'waiting'`. 2. At least 5 minutes old. 3. Unreadable dates are false.

## DECISIONS
Time only, not a count of checks: a count resets when the page closes, the order's start time does not. Five minutes because the M-Pesa request lives about a minute and Safaricom normally answers within a minute or two.

## TRADEOFFS
One number to tune. A payment that is merely slow for 5 minutes also gets the calm message, which is safe to say.

## HOW TO USE
```js
import { isUnconfirmed } from '../../lib/unconfirmedPayment';
const unconfirmed = isUnconfirmed(row, new Date());
```

## REUSE IN FUTURE PROJECTS
1. **Booking app with deposits:** "Could not confirm your deposit" after N minutes. 2. **School fee tracker:** an unpaid invoice past N minutes shows "Contact the school". Change the number and the row field. First test: `unconfirmedPayment.test.mjs`.

## LINE BY LINE
```js
export const UNCONFIRMED_AFTER_MINUTES = 5;
```
How long a payment may stay "waiting" before the card changes.

```js
export function isUnconfirmed(row, now = new Date()) {
  if (!row || row.state !== 'waiting') return false;
```
No row, or a paid or failed row: never unconfirmed.

```js
  const started = Date.parse(row.whenIso);
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!Number.isFinite(started) || !Number.isFinite(nowMs)) return false;
  return nowMs - started >= UNCONFIRMED_AFTER_MINUTES * 60 * 1000;
}
```
Turn both times into numbers. If either is unreadable, answer false. Otherwise, true once at least 5 minutes have passed. A start in the future gives a negative gap, so false. Real life: a phone with a wrong clock does not look stuck.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| A card says Could not confirm at once | the saved start time is old or wrong | the order's `createdAt` on the phone | clear that order |
| A test fails | see the test guide | `tests/unconfirmedPayment.test.mjs` | read the row |

## IF YOU ONLY READ THIS PART
After 5 minutes of waiting, and only for waiting orders, the card changes from "wait" to "could not confirm, here is the shop".
