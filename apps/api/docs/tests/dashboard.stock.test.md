# dashboard.stock.test.js: guide

**FILE:** `apps/api/tests/dashboard.stock.test.js`
**Run:** `cd apps/api && npm test -- dashboard.stock` (expect 3 passed)

## Why it exists
Proves `GET /v1/dashboard` returns `stockAttention: { low, soldOut }` correctly, with a real database and real shops, and locks the SQL counting rule to the JavaScript label rule.

## Helpers
- `makeProduct(cookie, name, { status, stock })`: creates a product through the real API, and when `stock` is given saves ONE plain size row (no options) holding that stock through the real `PUT /v1/products/:id/variants`.
- `attention(cookie)`: reads `data.stockAttention` from the dashboard.
- Every scenario gets its **own fresh shop**, because the dashboard counts every product in a shop.

## The 3 tests
| # | Proves | Real-life picture |
|---|---|---|
| 1 | Seven active products with totals 0 to 6. Expected numbers are COMPUTED with `stockLabel()`, then also checked as `{ low: 3, soldOut: 1 }` | The lock between the SQL and the shared rule |
| 2 | A sold-out draft, a product that never had sizes, a product whose only size was removed, and a healthy product (50) all give `{ low: 0, soldOut: 0 }` | Only real emergencies raise the alarm |
| 3 | Shop A (one low product) and shop B (two empty ones) each see only their own numbers | One shop's empty shelves never show in another's morning walk |

## Why test 1 matters most
The counting is written in SQL (fast across all products) and the label rule lives in JavaScript. Two copies can drift. I checked this on purpose: making the SQL's low band one smaller fails exactly test 1 and nothing else.

## If one fails
- 1: the rule changed in one place only. Change both, or fix the SQL parameter.
- 2: a filter was dropped (`status = 'active'`, `deleted_at IS NULL`, or the inner join).
- 3: row level security or the shop connection is wrong. Treat as serious.

## Rules
Fresh shop per scenario; expected numbers computed with `stockLabel()`; `pool.end()` in `afterAll`.
