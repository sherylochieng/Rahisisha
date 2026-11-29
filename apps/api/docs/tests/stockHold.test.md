# stockHold.test.js: the hold-time setting

**FILE:** `apps/api/tests/stockHold.test.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:** Code under test: [stockHold.js](../../src/utils/stockHold.js) ([guide](../src/utils/stockHold.md)) · The test: [stockHold.test.js](../../tests/stockHold.test.js) · Kit: [stockKit.js](../../tests/helpers/stockKit.js) ([guide](helpers/stockKit.md)) · [ADR-0004](../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Proves the one hold-time setting behaves, including bad values.

## 2. WHY IMPORTANT
A wrong value silently becomes 0 or a week.

## 3. DANGER IF YOU OMIT IT
The rules it protects can be broken by a later edit and nobody notices until a real shopper or a real payment is affected.

## 4. WHAT IT SOLVES
Proves each rule below, with the real database where the danger is in the SQL.

## 5. SYSTEM DESIGN PRINCIPLE
Tests are the written rules. Each test has ONE reason to fail, and a name that says what broke.

## 6. RULES
Every test makes its own shop (`makeTenant`), cleans up, and never depends on another test.

## 7. PRACTICAL EXAMPLE
`holdMinutes({STOCK_HOLD_MINUTES:"abc"})` must be 5, as when someone mistypes the Render setting.

## 8. DECISIONS
Real database for anything about stock, holds, locks or payments (mocks would hide the SQL). Pure checks stay without a database so they run fast.

## 9. WHERE USED
`npm test -- stockHold` and the full `npm test`.

## 10. TRADEOFFS
+ Catches the dangerous mistakes early. - Database tests are slower than pure ones.

## 11. HOW TO USE
Run: `cd apps/api; npm test -- stockHold`  

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Any of 1 to 7 | `stockHold.js` rule changed | `holdMinutes` | Restore default 5 and range 1 to 30; guide: ../src/utils/stockHold.md |

## 13. REUSE IN FUTURE PROJECTS
Any settings reader: ports, timeouts, page sizes.

## LINE BY LINE: THE TESTS
| Test | What it proves |
|---|---|
| 1 | No setting gives 5 minutes |
| 2 | A valid setting is used |
| 3 | 1 and 30 (the edges) are allowed |
| 4 | 0 or negative falls back to 5 |
| 5 | Too big falls back to 5 |
| 6 | Junk text falls back to 5 |
| 7 | The default is inside the allowed range |
