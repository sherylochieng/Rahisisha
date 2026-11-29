# orderLines.test.js: basket rules, sources and stock words

**FILE:** `apps/api/tests/orderLines.test.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:** Code under test: [orderLines.js](../../src/utils/orderLines.js) ([guide](../src/utils/orderLines.md)), [orderSource.js](../../src/utils/orderSource.js), [checkoutStock.service.js](../../src/services/checkoutStock.service.js) · The test: [orderLines.test.js](../../tests/orderLines.test.js) · Kit: [stockKit.js](../../tests/helpers/stockKit.js) ([guide](helpers/stockKit.md)) · [ADR-0004](../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Proves the pure rulebook: keys, labels, prices, size rules, limits, the order-source allow-list, and the pure stock check `checkLinesStock`. No database.

## 2. WHY IMPORTANT
These rules decide the money on every order.

## 3. DANGER IF YOU OMIT IT
The rules it protects can be broken by a later edit and nobody notices until a real shopper or a real payment is affected.

## 4. WHAT IT SOLVES
Proves each rule below, with the real database where the danger is in the SQL.

## 5. SYSTEM DESIGN PRINCIPLE
Tests are the written rules. Each test has ONE reason to fail, and a name that says what broke.

## 6. RULES
Every test makes its own shop (`makeTenant`), cleans up, and never depends on another test.

## 7. PRACTICAL EXAMPLE
A shopper edits the request to say the dress costs 1 shilling: test 17 shows the server ignores it.

## 8. DECISIONS
Real database for anything about stock, holds, locks or payments (mocks would hide the SQL). Pure checks stay without a database so they run fast.

## 9. WHERE USED
`npm test -- orderLines` and the full `npm test`.

## 10. TRADEOFFS
+ Catches the dangerous mistakes early. - Database tests are slower than pure ones.

## 11. HOW TO USE
Run: `cd apps/api; npm test -- orderLines`  

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| 1 to 4 | Format changed | `lineKey` etc. | Restore, or change `cart.js` and its tests too |
| 5 to 8 | Price rule changed | `priceForLine` | Restore |
| 10 to 16 | Size or limit rule | `resolveOrderLines` | Compare with the guide RULES |
| 22 | Order-source list | `orderSource.js` | Restore |
| 23 to 27 | Stock check rule | `checkLinesStock` in `checkoutStock.service.js` | Restore |

## 13. REUSE IN FUTURE PROJECTS
Any pure rule set: a pricing table, a discount engine.

## LINE BY LINE: THE TESTS
| Test | What it proves |
|---|---|
| 1 to 4 | Key, named-size test, label and display name formats |
| 5 to 8 | Size price wins; falls back to product price; odd price ignored; two sizes are two lines |
| 9 | Same size twice becomes one line |
| 10 to 11 | Missing size / foreign size are problems |
| 12 to 14 | One nameless row tracked; no rows untracked; size for sizeless product is a problem |
| 15 to 16 | More than 50 is a problem, per line |
| 17 | A price sent by the shopper is ignored |
| 18 | Unknown product skipped, no crash |
| 19 | Total uses each line price |
| 20 to 21 | Problem details and message wording |
| 22 | Order source allow-list |
| 23 to 27 | checkLinesStock: enough, short, sold out, missing counts as zero, untracked never a problem |
