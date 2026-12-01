**FILE: apps/web/tests/paymentWait.test.mjs**

## RELATED FILES

- [apps/web/tests/paymentWait.test.mjs](../../tests/paymentWait.test.mjs) (the code this guide explains)
- [apps/web/docs/tests/paymentWait.test.md](paymentWait.test.md) (its guide: how to read a failure)
- [apps/web/src/lib/paymentWait.js](../../src/lib/paymentWait.js) (the file under test)
- [apps/web/src/components/shop/PaymentStatus.js](../../src/components/shop/PaymentStatus.js) (the screen that depends on these rules)

## WHY THIS FILE EXISTS

Locks the timing and wording rules of the payment waiting screen with plain `node --test` (no browser, no React).

## WHY IMPORTANT

If a rule here breaks, a real shopper either gets stuck on a spinner (no help button, no auto check) or is told the wrong
thing about a payment that may still be live.

## DANGER

These tests never touch the network or money. A pass here does NOT prove a payment worked; the API tests do that.

## WHAT IT SOLVES

Real life: the shopper at second 20 must see the "different number" box; at second 75 the screen must ask M-Pesa once.

## SYSTEM DESIGN PRINCIPLE

Test the pure core; keep the React shell thin. Each test is one rule, named as a sentence.

## RULES

One rule per test. Imports end in .js. No clock mocking needed: the functions take seconds as input.

## HOW TO USE (worked example)

```js
cd apps/web && npm test        Expect: all tests pass (the paymentWait ones are listed with their sentences).
```

## WHEN SOMETHING GOES WRONG

Read the failing test name as a sentence, open src/lib/paymentWait.js, find the function it names, compare with the
expected value in the test. Fix the rule, or (if the rule was changed on purpose) change the test and the guide together.

## LINE BY LINE

| Test (read it as a sentence) | Who is hurt if it fails | What to look at |
|---|---|---|
| the auto check comes after the prompt has died, and help comes before | A shopper is told "expired" while a prompt is still on their phone, or is checked too early | the three constants at the top of `paymentWait.js` |
| waitStage: waiting, then help at 20 seconds, then expired at 75 | The other-number box never appears, or appears at once and crowds the screen | `waitStage` |
| waitStage and secondsLeft survive odd input | A bug elsewhere crashes the payment screen while someone is paying | `toSeconds` |
| secondsLeft and formatCountdown count down and stop at zero | The timer shows negative or odd time (0:5) | `secondsLeft`, `formatCountdown` |
| shouldAutoCheck is true only at/after 75 seconds and only once | Safaricom is asked in a loop (slow, rate limited) or never asked (spinner for ever) | `shouldAutoCheck` and the `autoChecked` flag in `PaymentStatus.js` |
| describePayError: payment_in_progress is information that says what to do | A shopper sees a red error for something that is not their fault and does not know to check their payment | `describePayError` |
| describePayError: too_many_attempts shows the server sentence as an error | The shopper is not told how many minutes to wait | the API message in `checkout.controller.js` |
| describePayError: order_not_payable is information | A shopper who already paid sees an alarming error | `describePayError` |
| describePayError: unknown codes use the message; no message gives a safe default | A blank box or crash on an error nobody planned | the last lines of `describePayError` |

**How to use this when a test fails:** read the test name as a sentence, find its row above, see who is affected, then open the function in the last column. Fix the rule first; if the rule was changed on purpose, change the test and `paymentWait.md` in the same commit. Timing tests are urgent (a shopper is stuck); wording tests are important but nobody loses money.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

- Nine tests, all pure: no browser, no network.
- Timing tests protect shoppers from being stuck; wording tests protect them from fear.
- A pass here never proves money moved. The API tests prove that.

## ADDED (Payment speed)

Five new tests: the quiet-check numbers (15, every 10, never faster than the server's 5-second limit, before the 75-second check), `elapsedSeconds` (real seconds, never negative, odd input gives 0), `quietCheckDue` (nothing before 15, then yes; repeats only every 10; stops at 75 where the older check takes over; NaN is safe).
When one fails: read its REAL LIFE line. A failure on "stays at least 5 seconds apart" means someone shortened the gap below the server's limit, which would make checks refused.
