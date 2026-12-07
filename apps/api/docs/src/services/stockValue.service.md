**FILE: apps/api/src/services/stockValue.service.js** (Week 31 Day 2, Stock report tab A)

RELATED FILES
- [stockValue.service.js](../../../src/services/stockValue.service.js) : the code.
- [stockValueParams.md](stockValueParams.md) : the options it receives.
- [salesStats.service.md](salesStats.service.md) : COUNTED_STATUSES.
- [stockValue.controller.md](../controllers/stockValue.controller.md) : calls it with req.db.
- [stockValue.happy-path.test.md](../../tests/stockValue.happy-path.test.md), [stockValue.shape.test.md](../../tests/stockValue.shape.test.md), [stockValue.cross-tenant.test.md](../../tests/isolation/stockValue.cross-tenant.test.md) : the checks.

## WHY THIS FILE EXISTS
"How much money is sitting on my shelf?" It adds up stock times cost (what it cost you) and stock times price (what it is worth when sold), per product and for the whole shop, with search, sort, category and pages.

## WHY IMPORTANT
It is a money number. It never invents a value for a size with no cost, and it agrees with the Stock page (same sizes, same stock).

## DANGER
- `db` must be `req.db`, or one shop sees another's stock.
- Sort text comes only from ORDER_BY.
- Lose `cost_cents IS NOT NULL` and a size with no cost looks free, so value is too low.
- Use the filtered list for totals and the tiles change when you search.

## WHAT IT SOLVES
Floral dress: 18 left, cost 1,200 each is KES 21,600 at cost, worth KES 46,800 when sold.

## SYSTEM DESIGN
Layer: service. `Stock report -> GET /v1/reports/stock/value -> controller -> [readStockValue] -> Postgres (RLS)`. In db and options; out `{ totals, items, list, categories }`. Three grouped queries (totals, a page of 20, the category menu). RLS keeps shops apart; two requests at once are independent reads.

## SYSTEM DESIGN PRINCIPLE
Functional core (shapeStockValue is pure), parameterised queries, defence in depth, single source of truth (COUNTED_STATUSES).

## RULES
1. Only live products and live sizes. 2. Products with no size rows are "not counted" and left out. 3. Cost value uses only sizes with a cost; `missingCostUnits` says how many units are left out. 4. A size's price is its own, else the product's. 5. Totals cover the whole shop, never the search. 6. Slow money is the cost value of products with stock and no counted sale in 30 days (matched by name). 7. A page past the end moves to the last page.

## DECISIONS / TRADEOFFS
Both cost and selling value are shown so you see money tied up and money to come. Sales are matched by NAME; two products with the same name share "sold recently".

## HOW TO USE (worked example)
```js
const a = await readStockValue(req.db, { q: 'dress', sort: 'value', category: '', page: 1 });
// a.totals.costValueCents, a.items[0] = { name, categoryName, units, costValueCents, retailValueCents, missingCostUnits }
```

## REUSE IN FUTURE PROJECTS
1. Salon app: value of supplies. 2. Farm marketplace: value of crops in store. Checklist: this file, params, controller, route, three tests; rename tables and columns.

## LINE BY LINE
`baseSql`: one row per live product with size rows: `SUM(v.stock)` units; `FILTER (WHERE v.cost_cents IS NOT NULL)` for cost value and costed units; `COALESCE(v.price_cents, p.price_cents)` for the price; `EXISTS(...)` for "sold in the last 30 days" using COUNTED_STATUSES.
`shapeStockValue(rows)`: cost value is `null` when no unit has a cost; `missingCostUnits = units - costedUnits`.
`readStockValue`: (1) totals over the whole shop (only products with units > 0); (2) the category menu with a "No category" entry; (3) one page with bound search and category values and a fixed ORDER BY; a page past the end recounts and moves to the last page.

## WHEN SOMETHING GOES WRONG
- Units differ from the Stock page: the live filters differ.
- A product is missing: it has no size rows (not counted) or zero stock.
- Value looks too low: sizes without a cost (see missingCostUnits and Add costs).

## IF YOU ONLY READ THIS PART
Stock x cost and stock x price per product, honest about missing costs, totals for the whole shop.
