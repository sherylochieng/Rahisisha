**FILE: apps/api/src/services/stockMovedParams.js** (Week 31 Day 2, Stock report tab B "What moved")

RELATED FILES
- [stockMovedParams.js](../../../src/services/stockMovedParams.js) : the code.
- [stockMoved.service.md](stockMoved.service.md) : receives the safe options.
- [stockMoved.controller.md](../controllers/stockMoved.controller.md) : calls it.
- [salesPeriods.md](salesPeriods.md) : PERIOD_SQL, the windows the period words use.
- [stockMovedParams.test.md](../../tests/stockMovedParams.test.md) : the checks.

## WHY THIS FILE EXISTS
The What moved tab sends a period, search word, sort word, category and page. They are checked once here.

## WHY IMPORTANT
The period word chooses a SQL window and the sort word chooses ORDER BY text; both must come only from allow-lists.

## DANGER
Add a period or sort word here without its SQL (salesPeriods.js or the service) and the report breaks or falls back.

## WHAT IT SOLVES
`?period=month&sort=sold` gives `{ period:'month', sort:'sold', ... }`; `?period=forever` becomes the default 30d.

## SYSTEM DESIGN
Layer: lib/params (pure functional core). `What moved tab -> GET /v1/reports/stock/moved -> controller -> [parseStockMovedQuery] -> service -> Postgres`. In req.query, out `{ period, q, sort, category, page }`. Never reads the database or throws.

## SYSTEM DESIGN PRINCIPLE
Validate at the edge; allow-lists; functional core; single source of truth for the words.

## RULES
1. period is 7d, 30d or month, else 30d. 2. sort is moved, sold, added or name, else moved. 3. q trimmed, cut to 60. 4. category up to 80 characters ('none' = no category). 5. page 1 to 1000, else 1. 6. The first of a repeated word wins.

## DECISIONS / TRADEOFFS
Only three periods: Today has too little to say and All time would scan the whole stock book. Bad words fall back instead of a 400, so a typo is silently ignored.

## HOW TO USE (worked example)
```js
parseStockMovedQuery({ period: 'month', sort: 'sold', page: '2' });
// { period: 'month', q: '', sort: 'sold', category: '', page: 2 }
```

## REUSE IN FUTURE PROJECTS
1. Salon app "supplies used" report. 2. Farm marketplace "crops in and out". Checklist: this file, controller, service, test; change the allow-lists.

## LINE BY LINE
`STOCK_MOVED_PERIODS = ['7d','30d','month']` and `DEFAULT_MOVED_PERIOD = '30d'`. `STOCK_MOVED_SORTS = ['moved','sold','added','name']`. `first` and `text` take the first of a repeated word and trim. `parseStockMovedQuery` returns the five safe values and never throws.

## WHEN SOMETHING GOES WRONG
A period is ignored: it is missing from STOCK_MOVED_PERIODS. A sort is ignored: it is missing from ORDER_BY in the service.

## IF YOU ONLY READ THIS PART
Three periods, four sort words, safe page and search.
