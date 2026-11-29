# productCounts.service.js: the numbers on the Products page pills

**FILE:** `apps/api/src/services/productCounts.service.js`   **Added in:** Week 30 Day 3, Products page, step 1
**RELATED FILES:** Code [productCounts.service.js](../../../src/services/productCounts.service.js) · called by [products.controller.js](../../../src/controllers/products.controller.js) (`getProductCounts`, [guide](../controllers/products.controller.md)) · route [products.routes.js](../../../src/routes/products.routes.js) (`GET /v1/products/summary`, [guide](../routes/products.routes.md)) · same rules as [productFilters.js](../../../src/services/productFilters.js) ([guide](productFilters.md)) · low line in [stockLabel.js](../../../src/utils/stockLabel.js) · older cousin [stockSummary.service.js](../../../src/services/stockSummary.service.js) ([guide](stockSummary.service.md)) · tested by [products.listing.test.js](../../../tests/products.listing.test.js) ([guide](../../tests/products.listing.test.md)) and [products.listing.cross-tenant.test.js](../../../tests/isolation/products.listing.cross-tenant.test.js) ([guide](../../tests/isolation/products.listing.cross-tenant.test.md)) · database [037 guide](../../../../../docs/sql/migrations/037_product_marketplace_flag.md)

## 1. WHY THIS FILE EXISTS
The Products page shows pills with numbers ("All 12", "Hidden 2", "Low stock 3") and a "Needs your attention" box. One question to the database answers all of them.

## 2. WHY IMPORTANT
Counting by loading every product would be slow, and the list is paged, so the page could only count what it had loaded so far.

## 3. DANGER
1. Use `req.db` only. `pool.query` would count every shop's products together.
2. The rules MUST match the list filters ([productFilters.js](productFilters.md)). A pill that says 3 above a list of 2 destroys trust. Test 20 checks pill == list for every pill.
3. Soft-deleted products must not be counted (`deleted_at IS NULL`).

## 4. WHAT IT SOLVES
"How many products, how many visible, hidden, on the marketplace, low, sold out, not counted?" in one cheap request.

## 5. SYSTEM DESIGN
```
Products page -> GET /v1/products/summary -> products.controller.js
   -> readProductCounts(req.db)   <- THIS FILE -> Postgres (ONE shop, by row level security)
```
Layer: service (one read query). In: a tenant-scoped db. Out: `{ all, visible, hidden, marketplace, low, soldOut, notCounted }` as real numbers. Never: take a shop id from the caller. Scale: one grouped scan of one shop's rows; 10,000 shops each pay only for their own. Two requests at once: read only.

## 6. SYSTEM DESIGN PRINCIPLE
Single source of truth (same words and join as the list); aggregate in the database (one query, not a loop); least privilege (tenant-scoped connection).

## 7. RULES
1. visible = status active; hidden = draft or archived.
2. low, soldOut, notCounted use the TOTAL across sizes, as in `productFilters.js`.
3. Counts cover ALL statuses so each pill equals its filter's list.
4. Numbers come back as numbers (the driver returns COUNT as text).

## 8. WHY IT IS USED
The page reads it on every visit and after each change.

## 9. PRACTICAL EXAMPLE
5 products: 4 active, 1 draft; one on the marketplace; one with 2 left, one with 0, one never counted -> `{ all:5, visible:4, hidden:1, marketplace:1, low:1, soldOut:1, notCounted:1 }`.

## 10. DECISIONS
- Separate from `countStockAttention` (dashboard card, active products only, about what buyers see). Rejected: changing the old one; the dashboard would change meaning.
- One query with `COUNT(*) FILTER (WHERE ...)` instead of seven queries.

## 11. WHERE USED
`getProductCounts` in `products.controller.js`.

## 12. TRADEOFFS
+ One round trip. - Live count on each visit; if a shop ever has thousands of products, cache it.

## 13. HOW TO USE
```js
const counts = await readProductCounts(req.db);
res.json({ data: counts, error: null });
```

## 14. REUSE IN FUTURE PROJECTS
(a) Salon app: counts of services "online / hidden / needs a staff member". (b) School fee app: students "paid / part paid / owing". Copy the `COUNT(*) FILTER (WHERE ...)` pattern and rename the conditions. Snippet: `SELECT COUNT(*) FILTER (WHERE status='paid') AS paid, COUNT(*) FILTER (WHERE status='owing') AS owing FROM fees`. Checklist: copy the file and its test, keep `Number()`, use the tenant-scoped db. Rahisisha-specific: stock and marketplace words.

## 15. LINE BY LINE
```js
import { LOW_STOCK_AT } from '../utils/stockLabel.js';
import { STOCK_TOTALS_JOIN } from './productFilters.js';
```
The "running low" line (3) and the same stock-totals join the list uses. Importing, not retyping, is what keeps pill and list equal.
```js
export async function readProductCounts(db) {
```
`db` is `req.db`: a connection locked to one shop.
```sql
SELECT COUNT(*) AS total,
       COUNT(*) FILTER (WHERE p.status = 'active')  AS visible,
       COUNT(*) FILTER (WHERE p.status <> 'active') AS hidden,
       COUNT(*) FILTER (WHERE p.list_in_marketplace) AS marketplace,
       COUNT(*) FILTER (WHERE s.total > 0 AND s.total <= $1::int) AS low,
       COUNT(*) FILTER (WHERE s.total <= 0)         AS sold_out,
       COUNT(*) FILTER (WHERE s.product_id IS NULL) AS not_counted
  FROM products p ${STOCK_TOTALS_JOIN}
 WHERE p.deleted_at IS NULL
```
One walk along the shelves with seven tally counters. `FILTER (WHERE ...)` counts only rows matching that condition. `s.product_id IS NULL` means no stock rows ("not counted"). `$1` is `LOW_STOCK_AT`.
```js
const r = rows[0];
return { all: Number(r.total), ... notCounted: Number(r.not_counted) };
```
One row comes back; each text number becomes a real number, and snake_case becomes the camelCase the web page uses.

## 16. WHEN SOMETHING GOES WRONG
- Numbers show as "3" strings in the page: a `Number()` was removed.
- A pill differs from its list: a rule changed in only one of the two files (test 20 fails).
- Another shop's products counted: someone used `pool.query` instead of `req.db` (isolation test 3 fails).
- 500 error "column list_in_marketplace": migration 037 was not applied.

## 17. IF YOU ONLY READ THIS PART
One query returns seven numbers for the pills. It uses the same rules as the list filters, on this shop only. If a pill and its list ever disagree, the two files stopped sharing a rule.
