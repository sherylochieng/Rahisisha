# products.stock.test.js: guide

**FILE:** `apps/api/tests/products.stock.test.js`
**Run:** `cd apps/api && npm test -- products.stock` (expect 6 passed)

## Why it exists
End-to-end proof (real database, real API, real login cookie) that the owner's Products list carries `stock_label`, `stock_total` and `sizes_count`. Sizes are saved through the real `PUT /v1/products/:id/variants`, so it also proves the two features work together.

## The world it builds
Two throw-away shops. Shop A has four products; shop B has one with 777 in stock.

| Product (shop A) | Sizes saved | Expected line |
|---|---|---|
| Dress | S=3, M=0, L=4 | `in_stock`, total 7, 3 sizes |
| Sandals | none ever | `in_stock`, total `null`, 0 sizes |
| Plain | one row, no options, stock 2 | `low`, total 2, 1 size |
| Gone | XL=99 added, then removed by saving an empty table | back to `in_stock`, total `null`, 0 sizes |

## The 6 tests
1. Dress: label, real total and size count.
2. Sandals: "in stock" with no number (not tracked).
3. Plain stock-number product counts as 1 size and is low.
4. A removed size is not counted.
5. The list keeps all its old fields and adds exactly the three new ones.
6. Shop B's product name and its number 777 never appear in shop A's list.

## Rules
Products are found BY NAME and the whole list is never counted, because other suites share the database. `afterAll` calls `pool.end()` so Jest can exit.

## If one fails
- 1 or 3: the summing or the label rule changed.
- 4: removed sizes are being counted (filter dropped).
- 5: an old field was lost from the list SELECT.
- 6: treat as serious: row level security or the page query changed.
