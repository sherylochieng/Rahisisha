**FILE: apps/api/src/controllers/stockBuy.controller.js** (Week 31 Day 2, tab C)

RELATED FILES
- [stockBuy.controller.js](../../../src/controllers/stockBuy.controller.js) : the code.
- [reports.routes.md](../routes/reports.routes.md) : mounts it.
- [stockBuyParams.md](../services/stockBuyParams.md), [stockBuy.service.md](../services/stockBuy.service.md) : the checks and the work.
- [stockBuy.happy-path.test.md](../../tests/stockBuy.happy-path.test.md) : proves it end to end.

## WHY THIS FILE EXISTS
The small HTTP shell of tab C: read the address, ask the service, send `{ data, error }`.

## WHY IMPORTANT / DANGER
The line between the outside world and the database. Never pass `req.query` straight to the service; `req.db` must be the tenant connection.

## WHAT IT SOLVES
`GET /v1/reports/stock/buy?filter=out` returns `{ data: { totals, items, shown, capped }, error: null }`.

## SYSTEM DESIGN
Layer: controller. `phone -> web page -> [controller] -> params -> service -> Postgres (RLS)`. Never SQL or rules.

## RULES
Bad words never error (defaults), so there is no 400.

## HOW TO USE
`router.get('/stock/buy', asyncHandler(getStockBuy));`

## REUSE IN FUTURE PROJECTS
Any read-only report endpoint: parse, call the service, wrap.

## LINE BY LINE
`readStockBuy(req.db, parseStockBuyQuery(req.query))` then `res.json({ data, error: null })`.

## WHEN SOMETHING GOES WRONG
Empty data for a busy shop: the mount lost withTenant. 401: not signed in.

## IF YOU ONLY READ THIS PART
Two lines: read, answer.
