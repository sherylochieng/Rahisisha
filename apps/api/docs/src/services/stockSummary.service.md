# stockSummary.service.js: the owner's stock line for each product

**FILE:** `apps/api/src/services/stockSummary.service.js`
**Added in:** Week 30 Day 3, Batch 4c-3a

## 1. WHY THIS FILE EXISTS
The owner's Products list needs, per product: is it low or sold out, how many are there really, and how many sizes. This file works that out for a whole page of products with ONE query.

It is the **owner's twin** of `storefrontOptions.service.js`:

| | Public (`storefrontOptions`) | Owner (`stockSummary`) |
|---|---|---|
| Who asks | any stranger | the logged-in shop owner |
| Real total | never | yes (`stock_total`) |
| Sizes listed | every size with labels | only a count |
| Used by | the public shop page | the owner Products list |

Two files means a number meant for the owner can never be copied into the public answer by a slip.

## 2. WHY IMPORTANT
- The owner decides what to restock from this line.
- One query per page keeps the list fast even with 100 products.

## 3. DANGER
1. **Owner only.** It returns the real total. Never call it from a public route.
2. Always pass `req.db` (shop-locked) so row level security applies.
3. A product with **no size rows** is "stock not tracked". It must come out as `in_stock` with `stock_total: null`, never `0` and never sold out, or every product that existed before the sizes feature would suddenly look empty.
4. Removed sizes (`deleted_at` set) must not count.

## 4. FLOW
```
GET /v1/products  (owner)
      |
products.controller: reads one page of products (as before)
      |
readStockSummaries(req.db, pageIds) --- ONE query ---> rows [{product_id, stock}, ...]
      |
shapeStockSummaries(rows)  (pure)  ->  Map productId -> { stock_label, stock_total, sizes_count }
      |
controller merges: each product row + (summary OR NOT_TRACKED)
```

## 5. EXAMPLE
Rows from the database (one per live size):

| product_id | stock |
|---|---|
| p1 | 3 |
| p1 | 0 |
| p1 | 4 |
| p2 | 2 |

Result:
```json
{ "p1": { "stock_label": "in_stock", "stock_total": 7, "sizes_count": 3 },
  "p2": { "stock_label": "low",      "stock_total": 2, "sizes_count": 1 } }
```
`p3` (no rows) is absent from the Map; the controller uses `NOT_TRACKED = { stock_label: "in_stock", stock_total: null, sizes_count: 0 }`.

## 6. LINE BY LINE
- `NOT_TRACKED` is `Object.freeze`d: it is shared by every product without sizes, so nobody may change it by accident. `stock_total: null` means "we do not know", which is different from `0` ("none left").
- `shapeStockSummaries(rows)`: first loop builds one pile of numbers per product (a `Map` of arrays). Second loop adds each pile: `productStockLabel(stocks)` gives the label (the rule lives in `utils/stockLabel.js`, not here), `reduce` adds the numbers (`Math.max(0, n)` mirrors the label rule so a bad negative can never lower the total), `stocks.length` is the size count.
- `readStockSummaries(db, ids)`: empty list returns an empty Map with no query. Otherwise `WHERE product_id = ANY($1::uuid[]) AND deleted_at IS NULL`: `$1` is the whole array as one parameter (no string building, no SQL injection), and removed sizes are skipped. No `ORDER BY`, because adding up does not care about order.

## 7. DECISIONS
| Decision | Rejected | Why |
|---|---|---|
| Add up in JavaScript | SQL `SUM()` / `GROUP BY` | The label rule (3 means low) stays in ONE file. A SQL copy would drift when the threshold changes |
| A separate owner service | Reuse `readPublicOptions` | That one has no total by design and returns every size; the list does not need them |
| `null` total for untracked | `0` | `0` would read as sold out |

## 8. SECURITY AND PERFORMANCE
- Row level security: reads use the shop-locked connection, and another shop's product id returns nothing.
- Cost: one extra query per list page. It fetches one small row per size (up to 30 per product), so a 100-product page is at most a few thousand tiny rows. If that ever hurts, move the sum into SQL and share the label rule as a SQL function.

## 9. MANUAL TEST
In `psql` as `rahisisha_user` with the shop set, run the query with a few product ids and compare with the list response.

## 10. REUSE
Any "list with a summary of its children" screen: orders with item counts, albums with photo counts. Fetch children for the whole page in ONE query, group in a pure function.

## 11. RELATED
`utils/stockLabel.js`, `services/storefrontOptions.service.js`, `controllers/products.controller.js`, `tests/stockSummary.service.test.js`, `tests/products.stock.test.js`.
