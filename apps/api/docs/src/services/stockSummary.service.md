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

## ADDED IN BATCH 4c-3a2 (Week 30 Day 3): `countStockAttention(db)` (THE DASHBOARD'S RESTOCK COUNT)

### What it does
Answers the owner's morning question: **how many products are running low, and how many are gone?** It returns `{ low, soldOut }` with ONE query and without loading any size rows into JavaScript.

```
countStockAttention(req.db)  ->  { low: 3, soldOut: 1 }
```

### Which products count
| Product | Counted? | Why |
|---|---|---|
| active, total 1 to 3 | **low** | needs restocking soon |
| active, total 0 | **soldOut** | gone |
| active, total 4 or more | no | healthy |
| draft or archived | no | not on sale, so empty is not an emergency |
| removed (`deleted_at` set) | no | gone from the shop |
| active but no size rows | no | "stock not tracked": uncounted, not empty |
| removed sizes of an active product | not added to its total | same rule as the list |

### The SQL, line by line
- **Inner query:** one row per product. `SUM(GREATEST(v.stock, 0))` adds that product's sizes (`GREATEST` mirrors `Math.max(0, n)` in `shapeStockSummaries`, so a bad negative can never lower a total). It joins `products` so only active, non-removed products count, and `v.deleted_at IS NULL` skips removed sizes. `GROUP BY v.product_id` is what makes it one row per product.
- **Outer query:** `COUNT(*) FILTER (WHERE ...)` counts only the rows matching a condition. `total <= 0` is sold out; `total > 0 AND total <= $1` is low.
- `$1` is `LOW_STOCK_AT` (3), passed as a parameter, never typed into the SQL.
- Postgres returns `COUNT` as text (`"3"`), so the function converts with `Number(...)`.

### Why the rule is written twice, and how it is kept honest
For a single page, the label comes from `utils/stockLabel.js`. The dashboard looks at EVERY product, which could be thousands of rows, so the database adds up instead. That means "0 is sold out, 1 to 3 is low" exists in JavaScript and in SQL. The threshold is shared (parameter `$1`), and **`tests/dashboard.stock.test.js` test 1 compares the SQL against `stockLabel()` for every total from 0 to 6**. If anyone changes the rule in one place only, that test fails (checked: making the SQL band one smaller fails exactly that test).

### Danger and common mistakes
- Do not type the number 3 into the SQL. Use the parameter.
- Do not remove `p.status = 'active'`: drafts would make the number scary and wrong.
- Do not count products with no size rows: that would make every old product look sold out.

### Reuse
Any "how many things need attention" badge: count with `FILTER` in one query, share the threshold as a parameter, and add one parity test against the JavaScript rule.

