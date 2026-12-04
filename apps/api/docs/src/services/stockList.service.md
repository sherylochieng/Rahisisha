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
