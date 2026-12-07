**FILE: apps/api/src/services/stockBuy.service.js** (Week 31 Day 2, Stock report tab C "What to buy")

RELATED FILES
- [stockBuy.service.js](../../../src/services/stockBuy.service.js) : the code.
- [stockBuyParams.md](stockBuyParams.md) : the options it receives.
- [salesPeriods.md](salesPeriods.md) : PERIOD_SQL, the 30 day window.
- [stockLabel.md](../utils/stockLabel.md) : LOW_STOCK_AT, the "low" line.
- [stockBuy.controller.md](../controllers/stockBuy.controller.md) : calls it with req.db.
- [stockBuy.shape.test.md](../../tests/stockBuy.shape.test.md), [stockBuy.happy-path.test.md](../../tests/stockBuy.happy-path.test.md), [stockBuy.cross-tenant.test.md](../../tests/isolation/stockBuy.cross-tenant.test.md) : the checks.

## WHY THIS FILE EXISTS
"What should I buy?" It lists sizes that are sold out or running low AND sold in the last 30 days, with a suggested quantity, fastest sellers first.

## WHY IMPORTANT
It turns your stock and sales into a shopping list you can send to a supplier.

## DANGER
- `db` must be `req.db`, or one shop reads another's stock.
- A size that never sold must not be listed (nothing to base a quantity on).
- The "low" line comes from LOW_STOCK_AT so it agrees with the Stock page.

## WHAT IT SOLVES
Floral dress M: 0 left, 12 sold in 30 days: buy 12. Kitenge top L: 2 left, 9 sold: buy 7.

## SYSTEM DESIGN
Layer: service (database read) with a pure shaping function. `tab -> GET /v1/reports/stock/buy -> controller -> [readStockBuy] -> Postgres (RLS)`. In: db and `{ filter }`. Out: `{ totals, items, shown, capped }`. One read of at most 500 sizes; at most 100 rows are sent.

## SYSTEM DESIGN PRINCIPLE
Functional core (shapeStockBuy is pure); single source of truth (LOW_STOCK_AT, PERIOD_SQL); parameterised queries.

## RULES
1. A live size of an active product. 2. Left is 3 or fewer. 3. Sold at least 1 in the last 30 days. 4. Suggested = sold minus left, at least 1. 5. Sorted by sold, then left, then name. 6. Totals cover the whole list; the filter only narrows the rows.

## DECISIONS / TRADEOFFS
One row per SIZE because you buy by size. The Stock page counts running low per PRODUCT, so the two can differ (the web page says so). Drafts and archived products are not listed. A size that sold well 31 days ago and not since is not listed.

## HOW TO USE (worked example)
```js
const a = await readStockBuy(req.db, { filter: 'all' });
// a.totals = { needs, out, low, units }
// a.items[0] = { productName, sizeLabel, left, sold, suggested, status }
```

## REUSE IN FUTURE PROJECTS
1. Salon app: products to reorder from usage. 2. Farm marketplace: inputs to restock. Checklist: this file, params, controller, route, three tests; change the table names and the low line.

## LINE BY LINE
`BUY_COVER_PERIOD = '30d'` the sales window (must exist in PERIOD_SQL). `BUY_MAX_ROWS = 100` rows sent. `sizeLabel` joins the two size words ("M / Floral") or gives null. `shapeStockBuy` turns rows into items, sorts, builds the totals from the whole list and applies the filter and the cut. `readStockBuy` runs one query: sizes of active, live products with stock at or under LOW_STOCK_AT (a bound value), LEFT JOINed to their sale rows in the Nairobi-day window, grouped per size, keeping only sizes whose sold units are 1 or more.

## WHEN SOMETHING GOES WRONG
Empty list for a busy shop: nothing is at 3 or fewer, or no sales in 30 days. A size missing: its product is a draft or archived, or the size was deleted.

## IF YOU ONLY READ THIS PART
Low or sold out sizes that sold in 30 days, with a suggested quantity.
