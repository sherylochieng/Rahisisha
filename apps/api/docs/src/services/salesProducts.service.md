# **apps/api/src/services/salesProducts.service.js**: the Sales "what sold" table

*(Week 31 Day 1, Sales page)*

**RELATED FILES**
- [apps/api/src/services/salesProducts.service.js](../../../src/services/salesProducts.service.js): the code this guide explains.
- [salesProductsParams.md](salesProductsParams.md): the safe options it receives. [orderLineSql.md](orderLineSql.md): shared SQL pieces.
- [salesPeriods.md](salesPeriods.md): the window of each period. [salesStats.service.md](salesStats.service.md): `COUNTED_STATUSES` and the totals it must match.
- [profit.service.md](profit.service.md): the profit rule repeated per product. [salesProducts.controller.md](../controllers/salesProducts.controller.md): calls it.
- Tests: [salesProducts.shape.test.md](../../tests/salesProducts.shape.test.md), [salesProducts.happy-path.test.md](../../tests/salesProducts.happy-path.test.md), [salesProducts.cross-tenant.test.md](../../tests/isolation/salesProducts.cross-tenant.test.md).

## WHY THIS FILE EXISTS
The Sales page shows "what sold" as a table: for each product the units, money in, profit and margin, for the chosen period, with search, sort, category and page numbers.

## WHY IMPORTANT
Money numbers. They must agree with the Sales total and the Profit tile, and a product with no cost price must say so, never show an invented profit.

## DANGER
`db` must be the tenant connection (`req.db`), or one shop reads another's sales. Sort words come only from the allow-list. Changing the profit rule here without `profit.service.js` makes table and tiles disagree.

## WHAT IT SOLVES
"Which products make me money this month?" Floral dress: 24 sold, KES 62,400 in, KES 21,600 profit, 35% margin.

## SYSTEM DESIGN
Layer: service (reads Postgres). Flow: `Sales page -> GET /v1/sales/products -> controller -> [readSalesProducts] -> Postgres (RLS)`. In: db and the parsed options. Out: `{ period, items, list, categories }`. Never builds HTTP answers or runs an unbounded query (LIMIT 20). One shop or 10,000: one grouped query per page; RLS keeps shops apart; two requests at once are independent.

## SYSTEM DESIGN PRINCIPLE
Functional core (`shapeSalesProducts` is pure), parameterised queries, DRY (shared SQL), defence in depth.

## RULES
1. Only counted statuses (paid, packed, sent, delivered). 2. Profit and margin use only lines with a cost price. 3. No costed line means profit `null`, never 0. 4. A page past the end moves to the last page. 5. Category `none` = no category. 6. Products are grouped by their saved name.

## LINE BY LINE
```js
const ORDER_BY = { sales: 'sales DESC, oi.product_name ASC', ..., profit: 'profit DESC NULLS LAST, ...' };
```
Fixed strings chosen by the allow-list. `NULLS LAST` puts "No cost yet" products at the end; the name breaks ties so pages never reshuffle.
```js
export function shapeSalesProducts(rows) { ... }
```
Pure. `hasCost = countedUnits > 0`; profit and margin are `null` without it; `missingUnits = sold - countedUnits`; margin = profit / costed sales, rounded. Real life: 3 sold, 2 costed: profit counts 2 and says 1 is missing.
```js
function productsQuery(o) { const b = bag(); const where = [...]; ... }
```
Counted statuses and the Nairobi window are bound or fixed; `q` becomes `ILIKE` with `likePattern`; a category becomes `categoryCondition`. `SUM(...) FILTER (WHERE oi.cost_cents IS NOT NULL)` is the profit rule. `COUNT(*) OVER ()` repeats the total on every row, so one query gives the page and the total.
```js
function categoriesQuery(period) { ... }
```
The category menu: how many different products sold per category in the period, not narrowed by the search; "No category" last.
```js
export async function readSalesProducts(db, options) { ... }
```
Runs the page (with the past-the-end fallback), the menu, and returns `{ period, items, list: { total, page, pages, pageSize }, categories }`.

## HOW TO USE
`await readSalesProducts(req.db, { period: '30d', q: 'dress', sort: 'profit', category: '', page: 1 })`.

## REUSE IN FUTURE PROJECTS
- Salon app "services sold": group booking lines by service; profit = price minus supply cost. - Farm marketplace: group by crop.
- Checklist: this file, params, controller, route, three tests. Specific to Rahisisha: Nairobi time, counted statuses, name grouping.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where | Fix |
|---|---|---|---|
| Table total differs from the Sales tile | window or statuses differ | happy-path test 2 | align with `readSales` |
| Profit for a product with no cost | the FILTER was lost | `productsQuery` | restore it |
| Empty table for a busy shop | request ran without the shop connection | `withTenant` on the `/v1/sales` mount | restore it |

## IF YOU ONLY READ THIS PART
One grouped query per page: units, money, profit (costed lines only), margin, and an exact total. Pure shaping, bound values, tenant connection.
