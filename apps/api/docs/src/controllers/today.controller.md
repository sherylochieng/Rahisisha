# **apps/api/src/controllers/today.controller.js**: sends the Today answer

*(Week 31 Day 1, the "Needs you today" page, API part)*

**RELATED FILES**
- [apps/api/src/controllers/today.controller.js](../../../src/controllers/today.controller.js): the code this guide explains.
- [today.service.md](../services/today.service.md): `readToday`, which does all the work.
- [today.routes.md](../routes/today.routes.md): the route that calls `getToday`.
- [today.happy-path.test.md](../../tests/today.happy-path.test.md): checks the answer and the 401.

## WHY THIS FILE EXISTS
The thin layer between the route and the service. It sends the answer in the same `{ data, error }` envelope as every other endpoint, so the web code handles every answer the same way.

## WHY IMPORTANT, DANGER
It must pass `req.db` (the shop-scoped connection), never the shared pool. It takes no input from the visitor, so there is nothing to validate; if you add query parameters later, validate them first.

## WHAT IT SOLVES
`GET /v1/today` -> `200 { data: { counts, items }, error: null }`.

## SYSTEM DESIGN
Layer: controller. `route -> [getToday] -> readToday(req.db) -> JSON`. Never: SQL or business rules. Principle: separation of concerns.

## RULES, DECISIONS, WHERE USED, TRADEOFFS
Read only. Errors are thrown and `asyncHandler` sends the standard error answer. No query parameters in v1 (the page filters on the web side). Used by `today.routes.js`. A filter by kind would save bytes for huge shops; not needed yet.

## HOW TO USE
`router.get('/', asyncHandler(getToday));`

## REUSE IN FUTURE PROJECTS
Any "what needs me" endpoint: copy the file and rename the service call (salon app: `getBookingsToConfirm`; school app: `getOverdueFees`). Checklist: controller, service, route, `app.js` mount.

## LINE BY LINE
```js
const data = await readToday(req.db);
res.json({ data, error: null });
```
Ask the service (it only sees this shop because `req.db` is tied to it), then send the answer. Real life: the owner opens the page and this runs once.

## WHEN SOMETHING GOES WRONG
401: not logged in (`requireAuth`). 500: read the server log and the service guide.

## IF YOU ONLY READ THIS PART
Two lines: ask the service with `req.db`, send `{ data, error: null }`.

---

## UPDATE (Week 31 Day 1): reads the new address words
*Added, nothing removed.* `getToday` now runs `readToday(req.db, parseTodayQuery(req.query))`. The controller still never builds SQL and never throws on a bad address, because [todayParams.md](../services/todayParams.md) falls back to defaults. A request with no words returns the same data as before plus `list` and `categories`, so the sidebar badge and the Overview line, which call plain `/today`, keep working.
