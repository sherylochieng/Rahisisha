**FILE: apps/api/src/controllers/stockValue.controller.js** (Week 31 Day 2, Stock report tab A)

RELATED FILES
- [stockValue.controller.js](../../../src/controllers/stockValue.controller.js) : the code.
- [reports.routes.md](../routes/reports.routes.md) : mounts it.
- [stockValueParams.md](../services/stockValueParams.md), [stockValue.service.md](../services/stockValue.service.md) : the checks and the work.
- [stockValue.happy-path.test.md](../../tests/stockValue.happy-path.test.md) : proves it end to end.

## WHY THIS FILE EXISTS
The small HTTP shell of tab A: read the address, ask the service, send `{ data, error }`.

## WHY IMPORTANT / DANGER
It is the line between the outside world and the database. Never pass `req.query` straight to the service; `req.db` must be the tenant connection.

## WHAT IT SOLVES
`GET /v1/reports/stock/value?sort=units` returns `{ data: { totals, items, list, categories }, error: null }`.

## SYSTEM DESIGN
Layer: controller. `owner phone -> web page -> [controller] -> params -> service -> Postgres (RLS)`. Never SQL or rules. Principle: thin controller, validate at the edge.

## RULES
Bad words never error (defaults), so there is no 400.

## HOW TO USE
`router.get('/stock/value', asyncHandler(getStockValue));`

## REUSE IN FUTURE PROJECTS
Any read-only report endpoint: parse, call the service, wrap.

## LINE BY LINE
`parseStockValueQuery(req.query)` makes safe options; `readStockValue(req.db, options)` does the work; `res.json({ data, error: null })` is the usual shape.

## WHEN SOMETHING GOES WRONG
Empty data for a busy shop: the mount lost withTenant. 401: not signed in.

## IF YOU ONLY READ THIS PART
Three lines: parse, read, answer.
