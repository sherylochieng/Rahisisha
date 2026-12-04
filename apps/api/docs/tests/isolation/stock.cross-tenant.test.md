# stock.cross-tenant.test.js: stock is private to each shop

**FILE:** `apps/api/tests/isolation/stock.cross-tenant.test.js`   **Added in:** Week 30 Day 5, Batch C1

**RELATED FILES:** [stock.cross-tenant.test.js](../../../tests/isolation/stock.cross-tenant.test.js) (code), [stockList.service.js](../../../src/services/stockList.service.js), [stockMovements.service.js](../../../src/services/stockMovements.service.js), [stock.controller.js](../../../src/controllers/stock.controller.js), [stockPageKit.js](../../../tests/helpers/stockPageKit.js), sibling [sales.cross-tenant.test.md](sales.cross-tenant.test.md)

## WHAT THIS IS
4 tests with two shops. Run: `cd apps/api && npm test -- stock.cross-tenant` (expect 4 passed).

## HOW TO USE THIS WHEN A TEST FAILS
| Test says | Who is hurt if it fails | Urgency |
| --- | --- | --- |
| 1. shop B list never shows shop A products | one shop sees another's stock | critical |
| 2. shop B cannot read shop A history (404) | history leaks between shops | critical |
| 3. shop B cannot add stock to shop A's size (404), A unchanged | one shop changes another's stock | critical |
| 4. shop A still sees and can use its own product | the lock became a wall around the owner | high |

## WHEN SOMETHING GOES WRONG
A name or number from shop A appears for shop B, or a POST by B changes A's stock = a query used a connection other than `req.db`, or a table lost its `tenant_isolation` policy. Fix that first; do not touch the test.

## REUSE IN FUTURE PROJECTS
For any private module: make two shops, create data in A, try to read and write it as B, then prove A still works.

## IF YOU ONLY READ THIS PART
Shop B must never read or change shop A's stock or history.
