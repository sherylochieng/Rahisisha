# orderPayment.service.test.js: becoming paid takes the stock exactly once

**FILE:** `apps/api/tests/orderPayment.service.test.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:** Code under test: [orderPayment.service.js](../../src/services/orderPayment.service.js) ([guide](../src/services/orderPayment.service.md)) · The test: [orderPayment.service.test.js](../../tests/orderPayment.service.test.js) · Kit: [stockKit.js](../../tests/helpers/stockKit.js) ([guide](helpers/stockKit.md)) · [ADR-0004](../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Proves `markOrderPaid` marks the order and takes stock together, once.

## 2. WHY IMPORTANT
Double stock-taking or paid-without-stock would be silent money bugs.

## 3. DANGER IF YOU OMIT IT
The rules it protects can be broken by a later edit and nobody notices until a real shopper or a real payment is affected.

## 4. WHAT IT SOLVES
Proves each rule below, with the real database where the danger is in the SQL.

## 5. SYSTEM DESIGN PRINCIPLE
Tests are the written rules. Each test has ONE reason to fail, and a name that says what broke.

## 6. RULES
Every test makes its own shop (`makeTenant`), cleans up, and never depends on another test.

## 7. PRACTICAL EXAMPLE
Safaricom sends the same callback twice: test 3.

## 8. DECISIONS
Real database for anything about stock, holds, locks or payments (mocks would hide the SQL). Pure checks stay without a database so they run fast.

## 9. WHERE USED
`npm test -- orderPayment.service` and the full `npm test`.

## 10. TRADEOFFS
+ Catches the dangerous mistakes early. - Database tests are slower than pure ones.

## 11. HOW TO USE
Run: `cd apps/api; npm test -- orderPayment.service`  

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| 2 or 3 | Status guard removed | `WHERE status='created'` and rowCount check | Restore |
| 5 | Stock step on a different connection | `confirmOrderStock(db...)` | Use the same db |

## 13. REUSE IN FUTURE PROJECTS
Any "payment done" side effect.

## LINE BY LINE: THE TESTS
| Test | What it proves |
|---|---|
| 1 | Marks the order paid and takes the stock |
| 2 | An order not open is refused, stock untouched |
| 3 | A second call cannot sell twice |
| 4 | Short stock never throws: paid and flagged |
| 5 | A rollback undoes the paid status AND the stock |
| 6 | An order with no tracked lines is just marked paid |
