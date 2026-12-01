**FILE: apps/web/src/lib/paymentWait.js**

## RELATED FILES

- [apps/web/src/lib/paymentWait.js](../../../src/lib/paymentWait.js) (the code this guide explains)
- [apps/web/docs/src/lib/paymentWait.md](paymentWait.md) (its guide, line by line)
- [apps/web/tests/paymentWait.test.mjs](../../../tests/paymentWait.test.mjs) (tests every rule in this file)
- [apps/web/src/components/shop/PaymentStatus.js](../../../src/components/shop/PaymentStatus.js) (the payment screen: reads the clock rules from here)
- [apps/web/src/components/shop/ChangeNumberForm.js](../../../src/components/shop/ChangeNumberForm.js) (the "send to a different number" form: shows describePayError answers)
- [apps/web/src/lib/checkoutApi.js](../../../src/lib/checkoutApi.js) (startPayment: where the new number is finally sent)
- [apps/api/src/controllers/checkout.controller.js](../../../../api/src/controllers/checkout.controller.js) (the API that answers payment_in_progress and too_many_attempts)
- [apps/api/src/controllers/payments.controller.js](../../../../api/src/controllers/payments.controller.js) (the server rule that refuses a second prompt while the first may be paid)

## WHY THIS FILE EXISTS

The payment screen used to show "Check your phone" and wait for ever. If the M-Pesa prompt never arrived (wrong number, phone
off, Safaricom slow) the shopper could not change the number, could not cancel, and no screen ever said "this has expired".
This file holds the small rules of that waiting time in ONE place: how long a prompt lives, when to offer help, when to ask
M-Pesa by ourselves, and how to say the API's refusals kindly.

## WHY IMPORTANT

A shopper stuck on a spinner leaves, and the sale is lost. Worse, a shopper who taps "send again" while the first prompt is
still alive could pay twice. These rules decide WHEN each button appears and WHAT each refusal means, so the two dangers are
handled together.

## DANGER

1. This file only DECIDES wording and timing. It never decides that money was paid: only the server, after asking Safaricom,
   decides that. Never use these functions to mark anything paid.
2. PROMPT_SECONDS is our estimate of how long a prompt stays on a phone. If it is too short we would say "expired" while the
   prompt is still alive. That is why the real "can we send another?" decision stays on the SERVER (payment_in_progress), and
   the screen only explains the answer.
3. Never show a raw server error. describePayError turns every error into a short kind sentence.

## WHAT IT SOLVES

Real life: Amina types a wrong digit. At 0:20 the screen says "Didn't get the M-Pesa request?" and offers a box for another
number. At 1:15 the screen asks M-Pesa by itself and, if the request has died, lets her try again, instead of spinning for ever.

## SYSTEM DESIGN

Architecture: functional core (pure functions); the React screen is the shell. Layer: lib.
Flow: PaymentStatus (clock ticks each second) -> waitStage / secondsLeft / shouldAutoCheck -> draws the right buttons.
      ChangeNumberForm -> startPayment -> API -> describePayError(error) -> one kind sentence on the screen.
In: whole seconds (numbers) and error objects like { code, message, details }. Out: strings, numbers, booleans.
Must never: call the network, read storage, touch React, or decide payment.
Scaling: pure arithmetic, nothing per shop; 1 shop or 10,000 shops costs the same. Bad input (NaN, negative, text) is treated
as 0 seconds or as an unknown error, never a crash.
Where it sits in Rahisisha: the buyer side of checkout, next to checkoutApi.js (calls) and checkoutErrors.js (stock lines).

## SYSTEM DESIGN PRINCIPLE

Functional core and imperative shell; single source of truth (the timings live here, not as numbers scattered in the screen);
defence in depth (the screen hides buttons by time, the SERVER still refuses a double prompt); graceful degradation (an
unknown error still gets a kind sentence).

## RULES

1. A prompt lives about 60 seconds (PROMPT_SECONDS).
2. From 20 seconds on, the screen offers help ("send to a different number").
3. At 75 seconds the screen asks M-Pesa once by itself (shouldAutoCheck) so the waiting always ends.
4. payment_in_progress is NOT an error for the shopper: it means "the first request is still alive". It is shown as information.
5. too_many_attempts shows the server's own sentence (it already says how many minutes).

## DECISIONS

Alternative: a real "Cancel" button that stops the prompt. Rejected: Safaricom has no way to cancel a prompt once it is on the
phone, so a Cancel button would lie. Switching number (after the safe wait) is honest.
Alternative: let the screen send a second prompt at once. Rejected: two live prompts can charge the shopper twice; the server
refuses it, and this file explains the refusal.
Alternative: auto-check every few seconds. Rejected: each check phones Safaricom; one check at 75 seconds is enough.

## WHERE USED

PaymentStatus.js (timing), ChangeNumberForm.js (the wording of refusals), tests/paymentWait.test.mjs.

## TRADEOFFS

Gain: one place to tune the timings; screens stay thin; easy to test. Cost: the 60 and 75 are our estimates; on a very slow
network a prompt can arrive late. Change them here when real logs show a different typical delay.

## HOW TO USE (worked example)

```js
import { waitStage, secondsLeft, formatCountdown, shouldAutoCheck, describePayError } from '../../lib/paymentWait';
waitStage(5)            // 'waiting'
waitStage(30)           // 'help'
waitStage(80)           // 'expired'
formatCountdown(18)     // '0:42'  (60 - 18 seconds left)
shouldAutoCheck(75, false)  // true, then the screen remembers it did it once
describePayError({ code: 'payment_in_progress' }).kind   // 'info'
```

## REUSE IN FUTURE PROJECTS

Example 1, a school fees app (M-Pesa paybill): same screen. Copy this file, change PROMPT_SECONDS if your provider prompt
lives longer, and keep describePayError for the refusal wording.
Example 2, a salon booking app with a deposit by card: rename the codes in describePayError to your provider's codes; the
stages (waiting, help, expired) work for any "wait for the customer to approve on their phone" payment.
Rahisisha specific: the M-Pesa wording and the two API codes. General: the stage clock and the countdown.
Copy checklist: this file, paymentWait.test.mjs, and the matching screen code. First test to run: "waitStage at 20 seconds
offers help".

## WHEN SOMETHING GOES WRONG

Symptom: the help box never appears. Cause: the screen clock is not counting (isWaiting false) or HELP_AFTER_SECONDS was
raised. Look at PaymentStatus.js (the waiting clock effect). Symptom: "expired" shows while a prompt is still on the phone.
Cause: slow network; raise PROMPT_SECONDS and AUTO_CHECK_AT_SECONDS together. Symptom: a refusal shows English from the server
that is too technical. Cause: a new error code; add it to describePayError.

## LINE BY LINE

The file is pure arithmetic and wording. Each piece is shown, then explained.

```js
export const PROMPT_SECONDS = 60;
```
How long an M-Pesa prompt stays on a phone. We do not control Safaricom, so 60 is our estimate. It is a single number so you can tune it in one place. Real life: the cashier holds out the card machine for about a minute and then takes it back.

```js
export const HELP_AFTER_SECONDS = 20;
```
When the screen first offers help. Before 20 seconds most shoppers are simply reading the message and typing the PIN, so extra buttons would only distract. After 20 seconds "nothing happened" is a real problem worth a button.

```js
export const AUTO_CHECK_AT_SECONDS = 75;
```
When the screen asks M-Pesa by itself. It is deliberately LATER than PROMPT_SECONDS: we want the prompt to be dead before we ask, so the answer is final (failed) and "try again" becomes safe. A test ("the auto check comes after the prompt has died") keeps this order true.

```js
const toSeconds = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
```
Turns anything into a safe whole number of seconds. Text, NaN, negative numbers and undefined all become 0. Every public function uses it, so a bug somewhere else can never crash the payment screen.

```js
export function waitStage(sec) {
  const s = toSeconds(sec);
  if (s >= AUTO_CHECK_AT_SECONDS) return 'expired';
  if (s >= HELP_AFTER_SECONDS) return 'help';
  return 'waiting';
}
```
Reads the clock and names the stage. The largest limit is checked first, so 80 seconds is "expired" and not "help". `PaymentStatus` calls it once per draw. 'waiting' shows only the countdown, 'help' also shows the other-number box, 'expired' shows the same box with the heading "No payment came through?".

```js
export function secondsLeft(sec) { return Math.max(0, PROMPT_SECONDS - toSeconds(sec)); }
```
How long the prompt probably still lives. `Math.max(0, ...)` makes sure it never goes below zero, so the screen never shows negative time.

```js
export function formatCountdown(sec) {
  const left = secondsLeft(sec);
  const m = Math.floor(left / 60);
  const s = String(left % 60).padStart(2, '0');
  return `${m}:${s}`;
}
```
Writes the seconds left as a timer. `padStart(2, '0')` turns 5 into "05", so 0:05 not 0:5. At the start it reads 1:00; at the end 0:00.

```js
export function shouldAutoCheck(sec, alreadyDone) {
  return !alreadyDone && toSeconds(sec) >= AUTO_CHECK_AT_SECONDS;
}
```
True only at or after 75 seconds AND only if the screen has not done it for this prompt. The screen keeps an `autoChecked` flag and resets it when a new prompt is sent. Asking once keeps the calls to Safaricom low.

```js
export function describePayError(error) { ... }
```
Turns a refusal from `startPayment` into `{ kind, text }`. `kind` decides the colour: 'info' is navy (calm information), 'error' is red.
- `payment_in_progress`: the first request is still alive. Not a mistake by the shopper, so information, with the two things to do (check my payment, or wait a minute).
- `too_many_attempts`: the server's own sentence, which already says "wait about N minutes, or use a different number".
- `order_not_payable`: for example "already paid": information.
- Anything else: the server's short sentence, or a safe default. The shopper never sees raw technical text.

## WHEN SOMETHING GOES WRONG, RECAP

Help box missing: the screen clock is not counting (check the waiting clock effect in PaymentStatus.js) or HELP_AFTER_SECONDS was raised. "Expired" too early: slow network, raise PROMPT_SECONDS and AUTO_CHECK_AT_SECONDS together. A refusal reads too technical: add its code to describePayError and a test.

## IF YOU ONLY READ THIS PART

- A prompt lives about a minute. Help appears at 20 seconds, an automatic check at 75 seconds, so the screen can never spin for ever.
- The shopper's way out is "send to a different number" for the SAME order. There is no fake "Cancel": Safaricom cannot cancel a prompt that is already on a phone.
- The SERVER, not this file, refuses a second prompt while the first may be paid. This file only explains that refusal kindly.
- To change a timing, change it here and in the matching test, nowhere else.

## ADDED (Payment speed: quiet checks and the real clock)

Why: on a laptop the shopper picks up the phone to enter the PIN, so the laptop tab is hidden. A hidden tab slows its timers, which made the answer and the waiting clock run late, and the spinner kept spinning until the shopper pressed the check button.

New pieces (the older rules above are unchanged):
- `QUIET_CHECK_FIRST_SECONDS = 15` and `QUIET_CHECK_EVERY_SECONDS = 10`: from 15 seconds the screen asks M-Pesa quietly, then every 10 seconds. The server allows one check per order every 5 seconds, so 10 keeps a safe margin.
- `elapsedSeconds(startMs, nowMs)`: whole seconds from the real clock (never below 0, odd input gives 0). Example: `elapsedSeconds(1000, 61999)` is 60.
- `quietCheckDue(sec, lastAtSec)`: true from 15 seconds and every 10 seconds after the last quiet check, never from `AUTO_CHECK_AT_SECONDS` (75) on, so the older once-only check takes over there and two checks never collide.

When something goes wrong: if the server answers "wait a few seconds", two checks landed within 5 seconds; keep `QUIET_CHECK_EVERY_SECONDS` at 5 or more. The older 75-second rule, the countdown and the help moment are untouched.
