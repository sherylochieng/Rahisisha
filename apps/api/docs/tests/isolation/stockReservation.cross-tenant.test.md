# stockReservation.cross-tenant.test.js: one shop can never touch another shop's stock

**FILE:** `apps/api/tests/isolation/stockReservation.cross-tenant.test.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:** Code under test: [stockReservation.service.js](../../../src/services/stockReservation.service.js) ([guide](../../src/services/stockReservation.service.md)) · The test: [stockReservation.cross-tenant.test.js](../../../tests/isolation/stockReservation.cross-tenant.test.js) · Kit: [stockKit.js](../../../tests/helpers/stockKit.js) ([guide](../helpers/stockKit.md)) · [ADR-0004](../../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Proves the shop lock (row-level security) covers every new stock function.

## 2. WHY IMPORTANT
The pre-push hook runs these; a leak between shops is the worst bug a multi-shop product can have.

## 3. DANGER IF YOU OMIT IT
The rules it protects can be broken by a later edit and nobody notices until a real shopper or a real payment is affected.

## 4. WHAT IT SOLVES
Proves each rule below, with the real database where the danger is in the SQL.

## 5. SYSTEM DESIGN PRINCIPLE
Tests are the written rules. Each test has ONE reason to fail, and a name that says what broke.

## 6. RULES
Every test makes its own shop (`makeTenant`), cleans up, and never depends on another test.

## 7. PRACTICAL EXAMPLE
Shop B guesses the id of shop A's order: every call finds nothing.

## 8. DECISIONS
Real database for anything about stock, holds, locks or payments (mocks would hide the SQL). Pure checks stay without a database so they run fast.

## 9. WHERE USED
`npm test -- stockReservation.cross-tenant` and the full `npm test`.

## 10. TRADEOFFS
+ Catches the dangerous mistakes early. - Database tests are slower than pure ones.

## 11. HOW TO USE
Run: `cd apps/api; npm test -- stockReservation.cross-tenant`  For this file: `npm run test:isolation`.

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Any | A new table or function skips the lock | Policy on `stock_reservations`, migration 036 | Add the policy; the count must stay 27 policies if the table already had one |
| Hook fails to push | Leftover rows | `cleanup` | Clean the tables |

## 13. REUSE IN FUTURE PROJECTS
Every multi-tenant feature gets a cross-tenant test.

## LINE BY LINE: THE TESTS
| Test | What it proves |
|---|---|
| 1 | Shop B cannot read shop A's stock or holds |
| 2 | Shop B cannot sell shop A's stock |
| 3 | Shop B cannot release shop A's hold |
| 4 | Shop B cannot hold or re-hold shop A's order |
| 5 | Shop A's order is untouched by shop B's calls |
