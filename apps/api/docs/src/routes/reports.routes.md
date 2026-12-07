**FILE: apps/api/src/routes/reports.routes.js** (Week 31 Day 2, Reports)

RELATED FILES
- [reports.routes.js](../../../src/routes/reports.routes.js) : the code.
- [stockValue.controller.md](../controllers/stockValue.controller.md) : tab A handler.
- app.js (apps/api/src/app.js) : the mount line `app.use('/v1/reports', requireAuth, withTenant, reportsRouter)`.
- [stockValue.cross-tenant.test.md](../../tests/isolation/stockValue.cross-tenant.test.md) : proves the 401.

## WHY THIS FILE EXISTS
One home for every report URL. Tabs B (what moved) and C (what to buy) will add their lines here.

## WHY IMPORTANT / DANGER
The safety lives in the mount line. Mounted without `requireAuth` and `withTenant`, anyone could read a shop's stock and costs.

## WHAT IT SOLVES
`GET /v1/reports/stock/value`.

## SYSTEM DESIGN
Layer: route. `app.js (requireAuth, withTenant) -> [reports.routes] -> controller`. No logic. Principle: separation of concerns, defence in depth. Read only, so it is not behind the suspended-shop block.

## HOW TO USE
One `router.get(...)` line per report, wrapped in `asyncHandler`.

## REUSE IN FUTURE PROJECTS
Any app with several reports: one router, one line per report.

## LINE BY LINE
`router.get('/stock/value', asyncHandler(getStockValue));` the Money in stock tab.

## WHEN SOMETHING GOES WRONG
404: the mount line is missing in app.js. 401: no cookie.

## IF YOU ONLY READ THIS PART
A list of report URLs; the lock is in app.js.

## UPDATE (Week 31 Day 2, tab B)
A second line was added: `GET /v1/reports/stock/moved` handled by `getStockMoved` (see [stockMoved.controller.md](../controllers/stockMoved.controller.md)). The file header gained one RELATED FILES line for it. Nothing else changed.

## UPDATE (Week 31 Day 2, tab C)
A third line was added: `GET /v1/reports/stock/buy` handled by `getStockBuy` (see [stockBuy.controller.md](../controllers/stockBuy.controller.md)). The file header gained one RELATED FILES line for it. Nothing else changed.
