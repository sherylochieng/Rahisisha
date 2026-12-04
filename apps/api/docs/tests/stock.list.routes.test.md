**FILE: apps/api/tests/stock.list.routes.test.js** (Week 30 Day 5, Batch C1b: the Stock list, version 2)

## RELATED FILES
- [apps/api/tests/stock.list.routes.test.js](../../tests/stock.list.routes.test.js) (the tests)
- [apps/api/src/routes/stock.routes.js](../../src/routes/stock.routes.js) and [its guide](../src/routes/stock.routes.md)
- [apps/api/src/controllers/stock.controller.js](../../src/controllers/stock.controller.js) and [its guide](../src/controllers/stock.controller.md)
- [apps/api/src/services/stockList.service.js](../../src/services/stockList.service.js) and [its guide](../src/services/stockList.service.md)
- [apps/api/src/services/stockMovements.service.js](../../src/services/stockMovements.service.js) and [its guide](../src/services/stockMovements.service.md) (`countStock`, `readRecentChanges`)
- [apps/api/tests/helpers/stockPageKit.js](../../tests/helpers/stockPageKit.js) and [guide](helpers/stockPageKit.md) (`makeBareProduct`)
- [apps/api/tests/stockList.service.test.js](../../tests/stockList.service.test.js) (the same rules without a database) and [guide](stockList.service.test.md)
- [apps/api/tests/isolation/stock.cross-tenant.test.js](../../tests/isolation/stock.cross-tenant.test.js) (two shops)

## WHAT THIS IS
Nine tests against the real database through the real API. They prove what Batch C1b added to the Stock page: products that were never counted, Count stock, categories, sorts, pages and the Recent changes strip. Run: `cd apps/api && npm test -- stock.list.routes` (expect 9 passed).

## WHY IT EXISTS AND WHY IT MATTERS
The Stock page tells Amina what to restock. If a never-counted product is hidden, a sort is wrong, or Count stock overwrites a real number, she makes wrong decisions about real stock. Real life: 14 of her 17 products were not counted and the first Stock page hid them.

## SYSTEM DESIGN
Test layer. `test -> supertest -> app -> /v1/stock -> controller -> services -> Postgres (RLS)`. New shops start with sample products, so no test asserts whole-shop totals: each test builds uniquely named products and finds them with the `q` search box.

## REAL LIFE and how to read a failure
| # | Test | Who is hurt if it fails |
|---|------|-------------------------|
| 1 | a product with no stock number is listed as not counted, with its own pill | products vanish from Stock |
| 2 | Count stock sets the first number, writes "First stock count", 0 means Sold out | wrong or missing stock |
| 3 | Count stock refuses a second count, a product with sizes, bad bodies, unknown ids | a real number is overwritten |
| 4 | categories listed with counts; filter by slug, none, unknown; bad slug is 400 | wrong products under a category |
| 5 | the five sorts, including Last added after a restock | restock list in the wrong order |
| 6 | pages of 20, page past the end, page 0 and "abc" refused | next page repeats or skips |
| 7 | Recent changes: newest first, with product names, limit works | the strip shows old or wrong lines |
| 8 | Recent changes refuses a bad limit | a huge query |
| 9 | no login is refused on both new addresses | stock open to the world |

## How to use this when a test fails
1. Read the test name as a sentence, then find its row above: who is affected.
2. Tests 2 and 3 touch stock numbers: fix first. Tests 8 and 9 are safety. Tests 1, 4 to 7 are about what the owner sees.
3. Compare with the same rule in the no-database tests (`npm test -- stockList.service`). If those pass and these fail, the problem is the query, a route or the controller, not the rule.
4. Look in `stock.controller.js` (validation) and `stockMovements.service.js` (`countStock`), then the SQL in `stockList.service.js`.

## HOW TO USE
`npm test -- stock.list.routes` after any change to the Stock list. Needs the test database like the other DB suites.

## REUSE IN FUTURE PROJECTS
1. Pharmacy stock list: same shape, build items through the API, isolate them with the search box.
2. Farm marketplace produce list: same; swap categories for crop types.
Copy: this file, `makeBareProduct`, your own endpoints. First test to run: test 1.

## WHEN SOMETHING GOES WRONG
- Test 1 fails: a never-counted product is hidden or `notCounted` is wrong.
- Test 3 fails with 500: `countStock` threw something that is not a `StockError`.
- Test 5 fails on the order: ties in `created_at` (very unlikely) or the sort functions changed.
- Test 6 fails on `pages`: `PAGE_SIZE` changed.

## IF YOU ONLY READ THIS PART
Nine tests. 2 and 3 protect stock numbers, 1 and 4 to 7 protect what the owner sees, 9 protects privacy. Test 9 failing is urgent.
