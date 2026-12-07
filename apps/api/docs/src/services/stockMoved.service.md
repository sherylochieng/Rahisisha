**FILE: apps/api/src/services/stockMoved.service.js** (Week 31 Day 2, Stock report tab B "What moved")

RELATED FILES
- [stockMoved.service.js](../../../src/services/stockMoved.service.js) : the code.
- [stockMovedParams.md](stockMovedParams.md) : the options it receives.
- [salesPeriods.md](salesPeriods.md) : PERIOD_SQL windows.
- [stockMovements.service.md](stockMovements.service.md) : writes the stock book rows this file reads.
- [stockMoved.controller.md](../controllers/stockMoved.controller.md) : calls it with req.db.
- [stockMoved.happy-path.test.md](../../tests/stockMoved.happy-path.test.md), [stockMoved.shape.test.md](../../tests/stockMoved.shape.test.md), [stockMoved.cross-tenant.test.md](../../tests/isolation/stockMoved.cross-tenant.test.md) : the checks.

## WHY THIS FILE EXISTS
"Where did my stock go?" It reads the stock book (inventory_movements) for a period and adds up what was added, sold, lost or damaged by hand, and what counting the shelf changed, for the whole shop and per product.

## WHY IMPORTANT
It explains stock numbers in plain words and shows losses, from the same book the Stock history uses.

## DANGER
- `db` must be `req.db`, or one shop reads another's stock book.
- Sort text comes only from ORDER_BY.
- Change the reason lists here and not in stockMovements.service.js, and a new reason counts nowhere (test 4 in the shape test guards it).
- Totals taken from the filtered table would change when you search.

## WHAT IT SOLVES
Floral dress in 30 days: 24 added, 31 sold, 1 damaged. Shop: 120 added, 94 sold, 6 lost, count -2.

## SYSTEM DESIGN
Layer: service. `What moved -> GET /v1/reports/stock/moved -> controller -> [readStockMoved] -> Postgres (RLS)`. In db and options; out `{ period, totals, reasons, items, list, categories }`. Four grouped reads over the period's rows. RLS keeps shops apart; two requests at once are independent reads.

## SYSTEM DESIGN PRINCIPLE
Functional core (shapeStockMoved is pure), parameterised queries, single source of truth (the stock book), defence in depth.

## RULES
1. ADDED = type import or return (positive) plus first_count. 2. SOLD = type sale (stored negative, shown positive). 3. LOST = adjustments with reason damaged, lost, returned_to_supplier or other. 4. COUNT = the signed sum of adjustments with reason stock_count or counted_again, or no reason (old rows). 5. Hold releases are not stock changes. 6. The window is the Nairobi days of the period. 7. Totals cover the whole shop. 8. A page past the end moves to the last page. 9. A product with no movement in the period is not listed.

## DECISIONS / TRADEOFFS
Count changes are signed; losses are positive numbers (easier to read). Sizes are merged per product; the per-size story stays on the Stock history.

## HOW TO USE (worked example)
```js
const a = await readStockMoved(req.db, { period: '30d', q: '', sort: 'moved', category: '', page: 1 });
// a.totals = { added, sold, lost, counted }; a.reasons = [{ reason: 'damaged', units: 1 }]; a.items[0] = { name, added, sold, lost, counted }
```

## REUSE IN FUTURE PROJECTS
1. Salon app: supplies in and used. 2. Farm marketplace: crops in, sold and spoiled. Checklist: this file, params, controller, route, three tests; change the type and reason words.

## LINE BY LINE
`HAND_REDUCE_REASONS` lists the "left by hand" reasons. `SUMS` holds the four conditional sums (`CASE WHEN ... THEN ... END`), written once. `baseSql(period)` joins the stock book to size, product and category inside the period's Nairobi-day window and groups per product. `readStockMoved` runs: totals (whole shop), reasons (grouped, only units above 0), the category menu, and one page with bound search and category values and a fixed ORDER BY; a page past the end recounts and moves back.

## WHEN SOMETHING GOES WRONG
All zeros for a busy shop: the request lacked the shop connection or the period holds no rows. Sold differs from Sales units: Sales counts paid orders; this counts stock taken at checkout, so compare dates.

## IF YOU ONLY READ THIS PART
Reads the stock book for a period and sorts every movement into added, sold, lost or counted.
