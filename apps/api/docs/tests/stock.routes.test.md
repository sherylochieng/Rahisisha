# stock.routes.test.js: tests for the Stock page endpoints

**FILE:** `apps/api/tests/stock.routes.test.js`   **Added in:** Week 30 Day 5, Batch C1

**RELATED FILES:** [stock.routes.test.js](../../tests/stock.routes.test.js) (code), [stock.routes.js](../../src/routes/stock.routes.js), [stock.controller.js](../../src/controllers/stock.controller.js), [stockMovements.service.js](../../src/services/stockMovements.service.js), [stockPageKit.js](../../tests/helpers/stockPageKit.js) with guide [stockPageKit.md](helpers/stockPageKit.md), siblings [variants.movements.test.md](variants.movements.test.md) and [stock.cross-tenant.test.md](isolation/stock.cross-tenant.test.md)

## WHAT THIS IS
10 tests against the real database: login, the list and pills, Add stock, validation, 404s, sales lines in the history, the 100,000 limit, the stale guard and two taps at once. Run: `cd apps/api && npm test -- stock.routes` (expect 10 passed).

## HOW TO USE THIS WHEN A TEST FAILS
| Test says | Who is hurt if it fails | Urgency |
| --- | --- | --- |
| 1. no login is refused on all three addresses | anyone could read or change stock | high |
| 2. list shows each product with sizes and total | owner sees wrong stock | high |
| 3. pills filter; bad pill or long search handled | Stock page errors out | medium |
| 4. Add stock adds, writes a history line, tables agree | stock and history disagree | high |
| 5. bad quantity or unknown box refused, stock unchanged | a typo changes the stock number | high |
| 6. unknown or malformed ids give 404 | server errors instead of a clear answer | medium |
| 7. a sale line appears with its order id | "why is it 3?" has no answer | medium |
| 8. past 100,000 refused (409 too_much) | database error shown to the owner | low |
| 9. an old product form is refused after Add stock | an old form wipes newly added stock | high |
| 10. two Add stock taps at once both count | a count is lost | high |

## WHEN SOMETHING GOES WRONG
- Test 4: Add stock no longer adds or no longer writes its line (see `addStock`).
- Test 9: `addStock` stopped setting `updated_at`, so the stale guard no longer fires.
- Test 10: `addStock` became "read, add, write" instead of one atomic `UPDATE`.

## REUSE IN FUTURE PROJECTS
Build items through the real API, then check list, change and history; copy the "two at once" pattern for any counter.

## IF YOU ONLY READ THIS PART
Ten tests protect stock numbers, their history and the limits. 4, 9 and 10 are the most serious.
