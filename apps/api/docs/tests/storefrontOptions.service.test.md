# storefrontOptions.service.test.js: guide

**FILE:** `apps/api/tests/storefrontOptions.service.test.js`
**Run:** `cd apps/api && npm test -- storefrontOptions` (expect 8 passed)

## Why it exists
It proves the public sizes answer is correct AND private. It is the guard that stops a future change from leaking raw stock to strangers.

## Setup
No real database. `row(over)` builds a fake database row with sensible defaults (product p1, option "Size", size M, stock 5). Each test changes only what it cares about. The one DB-shaped test uses `jest.fn()` as a pretend `db.query`.

## The 8 tests
| # | Name | What it proves | Real-life picture |
|---|---|---|---|
| 1 | no sizes is in stock | LEFT JOIN null row gives `variants: []`, `in_stock` | A product the owner never counted still sells |
| 2 | labels and `left` | stock 3 is low (left 3), 0 sold_out, 5 in_stock (left null) | Shelf tags: "Only 3 left", "Sold out", nothing |
| 3 | exact keys, no raw stock | Keys are exactly id, left, option1_value, option2_value, price_cents, stock_label; `JSON.stringify` never contains the real number 9 | The contract: this is all a stranger can ever get |
| 4 | two products separate, order kept | Rows for p1 and p2 land in their own parcels in order | Two dresses, two trays |
| 5 | overall label | All zero is sold_out; one with 1 left is low | A dress is sold out only when every size is |
| 6 | price passes through | Own price 270000 and null both arrive | A size can cost more (XL) or use the product price |
| 7 | empty list, no trip | `db.query` never called | Empty shop page costs nothing |
| 8 | ONE query | 3 ids gives 1 call, params `[[ids]]`, SQL contains `v.deleted_at IS NULL` | The N+1 guard, and removed sizes stay hidden |

## If a test fails
- Test 3: someone added a field. Remove it or consciously update the contract (and think about privacy).
- Test 8 "toHaveBeenCalledTimes": someone put a query in a loop.
- Test 2: the label rule changed in `stockLabel.js`; update intentionally, since that changes the whole system.

## Not covered here
Row level security and real SQL. The real-database isolation test arrives with 4c-2b.

## Reuse
Copy test 3 (the exact-keys contract plus `JSON.stringify` not-contains) into any project that has a public/private data split.
