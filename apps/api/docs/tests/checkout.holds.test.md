# checkout.holds.test.js: checkout with sizes, holds and the race

**FILE:** `apps/api/tests/checkout.holds.test.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:** Code under test: [checkout.controller.js](../../src/controllers/checkout.controller.js) ([guide](../src/controllers/checkout.controller.md)) · The test: [checkout.holds.test.js](../../tests/checkout.holds.test.js) · Kit: [stockKit.js](../../tests/helpers/stockKit.js) ([guide](helpers/stockKit.md)) · [ADR-0004](../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Proves checkout end to end: size rules, per-size price, hold written, stock unchanged, second shopper refused, two checkouts at once, pay step refusal.

## 2. WHY IMPORTANT
This is the shopper-visible behaviour of the whole feature.

## 3. DANGER IF YOU OMIT IT
The rules it protects can be broken by a later edit and nobody notices until a real shopper or a real payment is affected.

## 4. WHAT IT SOLVES
Proves each rule below, with the real database where the danger is in the SQL.

## 5. SYSTEM DESIGN PRINCIPLE
Tests are the written rules. Each test has ONE reason to fail, and a name that says what broke.

## 6. RULES
Every test makes its own shop (`makeTenant`), cleans up, and never depends on another test.

## 7. PRACTICAL EXAMPLE
Test 10 is two phones pressing Pay for the last dress at the same moment.

## 8. DECISIONS
Real database for anything about stock, holds, locks or payments (mocks would hide the SQL). Pure checks stay without a database so they run fast.

## 9. WHERE USED
`npm test -- checkout.holds` and the full `npm test`.

## 10. TRADEOFFS
+ Catches the dangerous mistakes early. - Database tests are slower than pure ones.

## 11. HOW TO USE
Run: `cd apps/api; npm test -- checkout.holds`  

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| 1 to 6 | Size or message rule changed | `orderLines.js`, controller STEP 4b | Compare with ../src/utils/orderLines.md |
| 7 to 9 | Hold not written or stock lowered at checkout | `placeHolds` | Checkout must not touch stock |
| 10 | Lock removed | `findAvailabilityProblems(...forUpdate)` | Restore |
| 13 | Pay step skipped renewal | `payCheckoutOrder` ensureOrderHold | Restore |

## 13. REUSE IN FUTURE PROJECTS
Any checkout test: place the order, check money, check stock, check the race.

## LINE BY LINE: THE TESTS
| Test | What it proves |
|---|---|
| 1 | Product with sizes needs a size |
| 2 | Unknown size refused |
| 3 | Order lines carry the size id and words |
| 4 | Size price is charged |
| 5 | Two sizes are two lines |
| 6 | Short size refused, message names the size |
| 7 | Checkout holds and does not lower stock |
| 8 | Public page shows sold out while held |
| 9 | Second shopper refused |
| 10 | Two checkouts at once: exactly one wins |
| 11 | A refused checkout leaves no order and no hold |
| 12 | Order records source shop |
| 13 | The pay step refuses when the item was taken |
