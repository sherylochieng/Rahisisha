**FILE: apps/api/tests/stock.adjust.routes.test.js** (Week 30 Day 5, Batch C1c)

## RELATED FILES
- [apps/api/tests/stock.adjust.routes.test.js](../../tests/stock.adjust.routes.test.js) the tests
- [stock.routes.test.md](stock.routes.test.md) the sibling for Add stock
- [stock.routes.md](../src/routes/stock.routes.md), [stock.controller.md](../src/controllers/stock.controller.md), [stockMovements.service.md](../src/services/stockMovements.service.md) what it tests
- [stock.adjust.cross-tenant.test.md](isolation/stock.adjust.cross-tenant.test.md) the two-shop proof
- [042_stock_reduce_and_count.md](../../../../docs/sql/migrations/042_stock_reduce_and_count.md) the migration these tests need

## WHAT THIS IS
Nine tests against the real database for Reduce stock and Count stock. Run: `cd apps/api; npm test -- stock.adjust`. Expect 9 passed. They need migration 042 applied to the test database.

## HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence, find its REAL LIFE line in the test file, see who is hurt.
| # | Test | Who is hurt if it fails | Urgency |
|---|------|-------------------------|---------|
| 1 | no login is refused | anyone could change stock | high |
| 2 | Reduce writes number, reason, note, total after | owner loses the why of a reduction | high |
| 3 | Reduce more than you have is refused | negative stock, wrong shop window | high |
| 4 | bad bodies refused | a typo or made-up reason reaches the number | high |
| 5 | unknown size is 404 | the owner sees a server error | medium |
| 6 | Count sets the total and writes the difference | the shelf and the page disagree for ever | high |
| 7 | recent changes and history carry reason and total after | the Recent changes tags cannot be drawn | medium |
| 8 | first count and Add stock record the total after | History cannot say Counted 9, had 12 later | medium |
| 9 | two Reduce taps at once never go below zero | negative stock under load | high |

First thing to check for every test: all fail with column reason does not exist means migration 042 is not on that database.

## IF YOU ONLY READ THIS PART
These prove the numbers, the lines in the stock book and the limits. Start with test 3 or 9 if stock ever goes odd.
