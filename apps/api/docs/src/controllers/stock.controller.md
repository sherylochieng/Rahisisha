# stock.controller.js: the three Stock page questions

**FILE:** `apps/api/src/controllers/stock.controller.js`   **Added in:** Week 30 Day 5, Batch C1

**RELATED FILES**
- [stock.controller.js](../../../src/controllers/stock.controller.js) (the code) and [stock.routes.js](../../../src/routes/stock.routes.js) (wires it) with guide [stock.routes.md](../routes/stock.routes.md)
- [stockList.service.js](../../../src/services/stockList.service.js), [stockMovements.service.js](../../../src/services/stockMovements.service.js) (the work)
- [validationError.js](../../../src/utils/validationError.js) (the shared 400)
- Tests: [stock.routes.test.js](../../../tests/stock.routes.test.js), [stock.cross-tenant.test.js](../../../tests/isolation/stock.cross-tenant.test.js)

## 1-4. WHY, IMPORTANCE, DANGER, SOLVES
It answers: what do I have (`GET /v1/stock`), I received stock (`POST /v1/stock/variants/:variantId/add`), what happened to this product's stock (`GET /v1/stock/products/:productId/history`). Add stock changes real numbers, so a bad quantity (0, negative, text, 1e9) is refused here, before the database. The shop comes from `req.db`, never from the request.

## 5. SYSTEM DESIGN
Layer: controller.
```
browser -> requireAuth -> withTenant (req.db) -> blockWritesWhenSuspended -> stock.routes -> controller (YOU ARE HERE) -> services -> Postgres RLS
```
In: query, params, body. Out: `{ data, error }`. Never: SQL, or a shop id from the caller.

## 6-7. PRINCIPLE AND RULES
Validate at the edge (zod), rules in services. `filter` is `all|low|out`, `q` up to 100 characters. `quantity` is a whole number 1 to 100000; `note` up to 200; unknown boxes are refused (`strict`). A malformed or foreign id is 404. Past 100,000 is 409 `too_much`.

## 8. PRACTICAL EXAMPLE
`POST /v1/stock/variants/<id>/add {"quantity":10,"note":"From Gikomba"}` -> `201 {"data":{"stock":12,"movement":{...}}}`.

## 9-11. DECISIONS, WHERE USED, TRADEOFFS
Add stock is a POST that adds ("10 arrived") rather than a PUT that sets a total (totals are set in the product form and written as adjustments). No pagination (cut at 200); history is the latest 50 lines.

## 12. HOW TO USE
| Address | Body | Answer |
| --- | --- | --- |
| `GET /v1/stock?filter=low&q=dress` | none | `{ counts, items }` |
| `POST /v1/stock/variants/:id/add` | `{ quantity, note? }` | `201 { stock, movement }` |
| `GET /v1/stock/products/:id/history` | none | `{ product, items }` |

## 13. REUSE IN FUTURE PROJECTS
Pharmacy (batches and expiry) or farm marketplace (kilos): copy the three endpoints and the two services, change the words.

## 14. WHEN SOMETHING GOES WRONG
400 on Add stock = quantity not a whole number 1 to 100000. 404 = wrong size id, other shop's size, or removed. 409 `too_much` = would pass 100,000. 401 = not signed in. 403 on POST = the shop is suspended.

## 15. LINE BY LINE
`isUuid` checks an id without throwing, so a malformed id is a 404 not a database error. `ListQuery` and `AddBody` are the zod shapes (the note's empty text becomes `null`). `getStock` parses, calls `readStockList`, returns it. `postAddStock` checks the id and body, calls `addStock`, turns a `StockError` into 404 (`not_found`) or 409 (`too_much`), and rethrows anything else. `getHistory` returns 404 when `readStockHistory` gives `null`.

## 16. IF YOU ONLY READ THIS PART
Three small endpoints: validate, call a service, shape the answer.

## UPDATE (Week 30 Day 5, Batch C1b)
- **`ListQuery` grows:** `category` (`none` or a slug like `womens-fashion`; anything else is a 400), `sort` (`lowest`, `newest`, `oldest`, `name`, `added`; default `lowest`), `page` (a whole number from 1, default 1, from the address text via `z.coerce`), and `filter` accepts `uncounted` too. `getStock` now answers `{ counts, categories, items, page, pageSize, total, pages }`.
- **`getRecent`:** GET /v1/stock/recent?limit=3. `RecentQuery` allows 1 to 20 (a bad limit is a 400). Answers `{ items }`.
- **`postCount`:** POST /v1/stock/products/:productId/count { quantity }. `CountBody` allows 0 to 100,000 and refuses extra boxes. A malformed id is 404. `StockError` becomes 404 (`not_found`) or 409 (`already_counted`); anything else is rethrown.
**If something looks wrong:** 400 on a normal page = the address has a word `ListQuery` does not know; 409 on Count stock = the product already has a count, use Update stock.

## UPDATE (Week 30 Day 5, Batch C1c)
Added two handlers (nothing removed): **postReduceStock** (`POST /v1/stock/variants/:variantId/reduce`, body `{ quantity 1..100000, reason one of five, note? }`, answers 201 `{ stock, movement }`, 404 unknown size, 409 `too_few`) and **postRecountStock** (`POST /v1/stock/variants/:variantId/recount`, body `{ quantity 0..100000, note? }`, answers 201 `{ stock, before, difference, movement }`; movement is null when the count equals the page's number). Bodies are `strict()` zod objects like Add stock: unknown fields and wrong types answer 400 `validation`; a malformed id answers 404. Tested in [stock.adjust.routes.test.md](../../tests/stock.adjust.routes.test.md).

