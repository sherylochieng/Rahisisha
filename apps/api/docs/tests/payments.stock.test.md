# payments.stock.test.js: the M-Pesa callback and reconcile change stock correctly

**FILE:** `apps/api/tests/payments.stock.test.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:** Code under test: [mpesa.callback.controller.js](../../src/controllers/mpesa.callback.controller.js), [reconcile.service.js](../../src/services/reconcile.service.js) · The test: [payments.stock.test.js](../../tests/payments.stock.test.js) · Kit: [stockKit.js](../../tests/helpers/stockKit.js) ([guide](helpers/stockKit.md)) · [ADR-0004](../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Proves both payment paths (callback, reconcile) take stock on success and release holds on failure.

## 2. WHY IMPORTANT
The two paths used to be separate copies; this proves they behave the same.

## 3. DANGER IF YOU OMIT IT
The rules it protects can be broken by a later edit and nobody notices until a real shopper or a real payment is affected.

## 4. WHAT IT SOLVES
Proves each rule below, with the real database where the danger is in the SQL.

## 5. SYSTEM DESIGN PRINCIPLE
Tests are the written rules. Each test has ONE reason to fail, and a name that says what broke.

## 6. RULES
Every test makes its own shop (`makeTenant`), cleans up, and never depends on another test.

## 7. PRACTICAL EXAMPLE
Test 9: Mary pays at minute 6, her 5-minute hold ended and John bought it. The order is paid and flagged for you to refund.

## 8. DECISIONS
Real database for anything about stock, holds, locks or payments (mocks would hide the SQL). Pure checks stay without a database so they run fast.

## 9. WHERE USED
`npm test -- payments.stock` and the full `npm test`.

## 10. TRADEOFFS
+ Catches the dangerous mistakes early. - Database tests are slower than pure ones.

## 11. HOW TO USE
Run: `cd apps/api; npm test -- payments.stock`  

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| 1 to 4 | Callback path changed | [mpesa.callback.controller.js](../../src/controllers/mpesa.callback.controller.js) | Check `markOrderPaid` and `releaseOrderHold` calls |
| 6 to 8 | Reconcile path changed | [reconcile.service.js](../../src/services/reconcile.service.js) | Same |
| 9 | confirm throws on short stock | `confirmOrderStock` | It must flag, never throw |

## 13. REUSE IN FUTURE PROJECTS
Any project with two ways to learn a payment succeeded.

## LINE BY LINE: THE TESTS
| Test | What it proves |
|---|---|
| 1 | A real payment takes stock and confirms the hold |
| 2 | Same callback twice sells once |
| 3 | A failed payment releases the hold; stock alone |
| 4 | A wrong amount changes no stock |
| 5 | A failed payment keeps the hold while another is pending |
| 6 | Reconcile finds a payment paid: takes stock |
| 7 | Reconcile twice sells once |
| 8 | Reconcile finds failed: releases hold |
| 9 | Paid after the item is gone: order flagged, not failed |
