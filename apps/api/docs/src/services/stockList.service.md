# stockList.service.js: the Stock page list

**FILE:** `apps/api/src/services/stockList.service.js`   **Added in:** Week 30 Day 5, Batch C1

**RELATED FILES**
- [stockList.service.js](../../../src/services/stockList.service.js) (the code)
- [stockMovements.service.js](../../../src/services/stockMovements.service.js) (`sizeLabel`) and guide [stockMovements.service.md](stockMovements.service.md)
- [stockLabel.js](../../../src/utils/stockLabel.js) (the one rule for low and sold out)
- [stockSummary.service.js](../../../src/services/stockSummary.service.js) (the same words for the Products list and Overview)
- [stock.controller.js](../../../src/controllers/stock.controller.js) (calls `readStockList`)
- Tests: [stockList.service.test.js](../../../tests/stockList.service.test.js) (pure rules), [stock.routes.test.js](../../../tests/stock.routes.test.js)

## 1. WHY THIS FILE EXISTS
The Stock page is one list of every product the owner counts, with its sizes and a total, filtered to All, Running low or Sold out, plus the three pill numbers.

## 2. WHY IMPORTANT
"Low" and "sold out" must mean the same here as on the Products page and the Overview card. The words come from `stockLabel.js` and a product is judged by its **total** across sizes, copied from `countStockAttention`.

## 3. DANGER
Changing a rule here but not in `stockSummary.service.js` makes numbers disagree between pages. Search uses `includes()`, never SQL `LIKE`, so a `%` typed by the owner is plain text.

## 4. WHAT IT SOLVES
"What do I have, and what needs restocking?" in one glance.

## 5. SYSTEM DESIGN
Layer: service, read only.
```
Stock page -> GET /v1/stock -> stock.controller -> readStockList (YOU ARE HERE) -> req.db -> Postgres (RLS)
                                                   shapeStockList = the pure part, no database
```
In: `req.db`, a pill word, a search word. Out: `{ counts: { all, low, out }, items }`. Never: write. Scale: one query; answer cut at 200 products.

## 6. SYSTEM DESIGN PRINCIPLE
Single source of truth (`stockLabel.js`), functional core (`shapeStockList`), defence in depth (RLS + `req.db`).

## 7. RULES
1. Only products with at least one size row are listed (no stock numbers = not counted).
2. Removed sizes, removed products and archived products are left out.
3. A product is sold out at total 0 or less, low at 1 to 3, otherwise in stock.
4. The three pill numbers count every listed product, ignoring the pill and the search.
5. A to Z by product name, then oldest size first.

## 8. PRACTICAL EXAMPLE
Dress M 3 + L 5 = 8 (in stock); Handbag 2 (low); Leather belt 0 (sold out) gives `counts { all: 3, low: 1, out: 1 }`.

## 9. DECISIONS
Filter and search in JavaScript after one query: simple to test, and the pill counts need the whole list anyway.

## 10. WHERE USED
`stock.controller.js` only.

## 11. TRADEOFFS
A shop with thousands of products would want pagination; today the 200 cut plus search is enough.

## 12. HOW TO USE
```js
const { counts, items } = await readStockList(req.db, { filter: 'out', q: 'dress' });
```

## 13. REUSE IN FUTURE PROJECTS
Pharmacy: add an expiry column. Farm marketplace: kilos instead of items. Change table names and thresholds; keep `shapeStockList` and its tests.

## 14. WHEN SOMETHING GOES WRONG
| Symptom | Likely cause |
| --- | --- |
| Counts differ from the Overview card | a rule changed in one place only (both must use `stockLabel.js`) |
| A product is missing | no size rows, archived, or deleted |
| Sizes in odd order | `ORDER BY` lost `v.created_at` |

## 15. LINE BY LINE
`STOCK_FILTERS = ['all','low','out']` the pill words (the controller uses the same list). `MAX_ITEMS = 200` the cut. `shapeStockList`: builds one pile per product (a `Map` keeps the A to Z order), adds `Math.max(0, stock)` to the total, labels each pile with `stockLabel(total)`, counts the pills, then applies the pill, then the search, then `slice(0, MAX_ITEMS)`. `readStockList`: one `SELECT` joining products and their live sizes (`active` and `draft` products only), no user text in the SQL.

## 16. IF YOU ONLY READ THIS PART
One query, then a pure function builds the list and the pill numbers. Test: `npm test -- stockList.service`.

## UPDATE (Week 30 Day 5, Batch C1b: the Stock list, version 2)
**What changed in `stockList.service.js`:** the list is now the whole shop, with sorting, categories and pages. The old lines above that say "products with no sizes are left out", "three pills" and "MAX_ITEMS = 200" describe version 1; this section replaces them.
- **Not counted products are listed.** A product with no size rows gets `total: null` and `stockLabel: 'not_counted'` (null, not zero: "we do not know" is different from "none left"). Before, 14 of 17 products were hidden.
- **Four pills:** `STOCK_FILTERS = ['all','low','out','uncounted']`. `counts` is now `{ all, low, out, notCounted }` and, like before, ignores the filter, the search and the category.
- **Category choices:** `categories: [{ slug, name, count }]`, named categories A to Z and `{ slug: 'none', name: 'No category' }` last. Counts ignore filter, search and category.
- **Filters in order:** pill, then category (`none`, a slug, or an unknown slug = empty), then search (name, SKU or category name, case-insensitive contains, `%` is plain text).
- **Five sorts (`STOCK_SORTS`):** `lowest` (default: sold out, low, in stock by total, then not counted), `newest`, `oldest`, `name`, `added` (last stock added first, never-added last). Every sort ends with name then id.
- **Pages:** `PAGE_SIZE = 20`. The answer is `{ counts, categories, items, page, pageSize, total, pages }`. A page past the end moves back to the last page; an empty list is page 1 of 1.
- **Each item** now carries `sku`, `imageUrl`, `categorySlug`, `categoryName`, `createdAt`, `lastAddedAt` (the newest hand-added stock line), `status`, `variants`.
- **The query** adds `LEFT JOIN categories`, a `LEFT JOIN` on sizes (so a product with none still returns one row) and a subquery for the last `import` line per product.
**Real life:** the stock book now lists every item, with a tab for the ones nobody counted, and you can turn pages.
**If something looks wrong:** a product missing = it is archived or deleted; Not counted is zero = someone used `total ?? 0` where `null` was meant; the last page is empty = the page clamp changed. Test: `npm test -- stockList.service` (14 tests).
Nothing from version 1 was removed from the code's comments except the lines that became untrue; the old text above is kept for history.
