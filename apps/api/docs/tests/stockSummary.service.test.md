# stockSummary.service.test.js: guide

**FILE:** `apps/api/tests/stockSummary.service.test.js`
**Run:** `cd apps/api && npm test -- stockSummary` (expect 8 passed)

## Why it exists
Proves the owner's stock line adds up and labels correctly, with no real database (a pretend `db.query` where the database matters).

## Setup
`r(product_id, stock)` builds one fake database row ("one size tag"). Test 8 uses `jest.fn()` as a pretend `db.query`.

## The 8 tests
| # | Proves | Real-life picture |
|---|---|---|
| 1 | sizes 3, 0, 4 give total 7, `in_stock`, 3 sizes | Adding up the tags on one dress |
| 2 | total 1 to 3 is `low`; 4 is `in_stock` | The "low" line sits exactly at 3 |
| 3 | all zero is `sold_out` with total 0 | The rail is empty |
| 4 | one zero size plus 9 is still `in_stock` | One empty size does not close the product |
| 5 | two products are summed separately | Two piles, not one |
| 6 | no rows means absent from the Map; `NOT_TRACKED` is frozen, total `null` | "Never counted" is not "empty" |
| 7 | empty id list makes no database call | An empty page costs nothing |
| 8 | 3 ids make ONE query with the array parameter, and the SQL has `deleted_at IS NULL` | The N+1 guard and removed sizes |

## If one fails
- 2 or 3: someone changed `utils/stockLabel.js` (the threshold). Intended? It changes the whole system.
- 6: someone changed what an untracked product looks like. That would make old products look empty.
- 8: a query moved into a loop, or the removed-size filter was dropped (I checked: deleting the filter fails this test and routes test 4).

## Not covered here
Real SQL and row level security: see `products.stock.test.js`.
