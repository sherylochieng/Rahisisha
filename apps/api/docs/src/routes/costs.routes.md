**FILE: apps/api/src/routes/costs.routes.js** (Week 31 Day 2, Add costs quick list)

RELATED FILES
- [costs.routes.js](../../../src/routes/costs.routes.js) : the code.
- [costs.controller.md](../controllers/costs.controller.md) : the two handlers.
- app.js (apps/api/src/app.js) : the mount line `app.use('/v1/costs', requireAuth, withTenant, blockWritesWhenSuspended, costsRouter)`.
- [costs.cross-tenant.test.md](../../tests/isolation/costs.cross-tenant.test.md) : proves the 401.

## WHY THIS FILE EXISTS
It lists the two URLs of the feature so the file stays a plain list.

## WHY IMPORTANT
The safety lives in the mount line; this file stays free of logic.

## DANGER
Mounted without `requireAuth` and `withTenant`, anyone could read or change a shop's costs. The isolation test protects it.

## WHAT IT SOLVES
`GET /v1/costs` (the list) and `POST /v1/costs` (save).

## SYSTEM DESIGN
Layer: route. `app.js (requireAuth, withTenant, blockWritesWhenSuspended) -> [costs.routes] -> controller`. Principle: separation of concerns, defence in depth. A suspended shop can read but not write.

## HOW TO USE
Open `/v1/costs` from the web page through `api.js`; GET takes `?page=2`; POST takes `{ items, backfill }`.

## REUSE IN FUTURE PROJECTS
Any "list the gaps, then fill them" feature (salon prices, school fees): one GET, one POST, same mount pattern.

## LINE BY LINE
`router.get('/', asyncHandler(getMissingCosts));` the list. `router.post('/', asyncHandler(postCosts));` the save. `asyncHandler` turns a thrown error into a normal error reply.

## WHEN SOMETHING GOES WRONG
404: the mount line is missing in app.js. 401: no cookie.

## IF YOU ONLY READ THIS PART
Two routes, no logic; the mount line in app.js is the lock.
