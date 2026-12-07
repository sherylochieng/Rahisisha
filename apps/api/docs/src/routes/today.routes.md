# **apps/api/src/routes/today.routes.js**: the one URL of the Today page

*(Week 31 Day 1, the "Needs you today" page, API part)*

**RELATED FILES**
- [apps/api/src/routes/today.routes.js](../../../src/routes/today.routes.js): the code this guide explains.
- [today.controller.md](../controllers/today.controller.md): `getToday`.
- [app.md](../app.md): where the router is mounted (`app.use('/v1/today', requireAuth, withTenant, todayRouter)`).
- [today.cross-tenant.test.md](../../tests/isolation/today.cross-tenant.test.md): proves the route keeps shops apart.

## WHY THIS FILE EXISTS, WHY IMPORTANT
It lists the one URL of this feature: `GET /v1/today`. `app.js` wraps it in the login check and the shop connection, so this file stays a plain list.

## DANGER
Mounted WITHOUT `requireAuth` and `withTenant`, anyone could ask for a shop's orders. The mount line is part of the feature; the happy-path test (401 with no cookie) and the isolation test protect it.

## WHAT IT SOLVES
`GET /v1/today` returns the counts and rows behind "Needs you today". No path or query parameters.

## SYSTEM DESIGN, PRINCIPLE, RULES
Layer: route. `app.js (requireAuth, withTenant) -> [today.routes] -> getToday`. No logic. Defence in depth: login check, shop connection, database rule. GET only.

## DECISIONS, WHERE USED, TRADEOFFS
`asyncHandler` turns a thrown error into the standard error answer instead of a hung request. Used only by `app.js`.

## HOW TO USE, REUSE
`app.use('/v1/today', requireAuth, withTenant, todayRouter);` For another project: copy for any single-read endpoint (route, controller, service, mount line).

## LINE BY LINE
```js
const router = Router();
router.get('/', asyncHandler(getToday));
export default router;
```
Make a router, add the one GET at its root (so the full URL is `/v1/today`), export it.

## WHEN SOMETHING GOES WRONG
404: the mount line in `app.js` is missing. 401: not logged in.

## IF YOU ONLY READ THIS PART
One GET behind login and the shop connection.
