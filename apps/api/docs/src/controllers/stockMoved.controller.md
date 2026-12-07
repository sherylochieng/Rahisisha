**FILE: apps/api/src/controllers/stockMoved.controller.js** (Week 31 Day 2, Stock report tab B)

RELATED FILES
- [stockMoved.controller.js](../../../src/controllers/stockMoved.controller.js) : the code.
- [reports.routes.md](../routes/reports.routes.md) : mounts it.
- [stockMovedParams.md](../services/stockMovedParams.md), [stockMoved.service.md](../services/stockMoved.service.md) : the checks and the work.
- [stockMoved.happy-path.test.md](../../tests/stockMoved.happy-path.test.md) : proves it end to end.

## WHY THIS FILE EXISTS
The small HTTP shell of tab B: read the address, ask the service, send `{ data, error }`.

## WHY IMPORTANT / DANGER
The line between the outside world and the database. Never pass `req.query` straight to the service; `req.db` must be the tenant connection.

## WHAT IT SOLVES
`GET /v1/reports/stock/moved?period=30d` returns `{ data: { period, totals, reasons, items, list, categories }, error: null }`.

## SYSTEM DESIGN
Layer: controller. `owner phone -> web page -> [controller] -> params -> service -> Postgres (RLS)`. Never SQL or rules.

## RULES
Bad words never error (defaults), so there is no 400.

## HOW TO USE
`router.get('/stock/moved', asyncHandler(getStockMoved));`

## REUSE IN FUTURE PROJECTS
Any read-only report endpoint: parse, call the service, wrap.

## LINE BY LINE
`readStockMoved(req.db, parseStockMovedQuery(req.query))` then `res.json({ data, error: null })`.

## WHEN SOMETHING GOES WRONG
Empty data for a busy shop: the mount lost withTenant. 401: not signed in.

## IF YOU ONLY READ THIS PART
Two lines: read, answer.
