**FILE: apps/api/src/routes/sales.routes.js**

RELATED FILES
- [sales.routes.js](../../../src/routes/sales.routes.js) the code
- [sales.controller.js](../../../src/controllers/sales.controller.js) the handler, guide [sales.controller.md](../controllers/sales.controller.md)
- [app.js](../../../src/app.js) mounts it at `/v1/sales` behind `requireAuth` and `withTenant`
- [sales.happy-path.test.js](../../../tests/sales.happy-path.test.js) tests

## WHY THIS FILE EXISTS
It joins the address `GET /v1/sales` to its handler in one small file, like the other routes.

## DANGER
Mounting it without `requireAuth` and `withTenant` would let anyone read money numbers. `app.js` adds both.

## SYSTEM DESIGN
Layer: route. `browser -> app.js (/v1/sales, requireAuth, withTenant) -> this router -> getSales`.

## LINE BY LINE
```js
router.get('/', asyncHandler(getSales));
```
`/` here means `/v1/sales` because `app.js` mounts the router there. `asyncHandler` turns a thrown error into a normal error reply.

## REUSE IN FUTURE PROJECTS
Copy for any new read-only report route and change the handler.

## WHEN SOMETHING GOES WRONG
404 on `/v1/sales`: the router is not mounted in `app.js`.

## IF YOU ONLY READ THIS PART
One line: GET goes to `getSales`. Login and shop are checked in `app.js`.

## UPDATE (Week 30 Day 7, Batch C3: profit and best earners)
The router also serves `GET /v1/sales/profit?period=month&limit=5` through `getProfit` in [profit.controller.md](../controllers/profit.controller.md). It sits behind the same `requireAuth` and `withTenant` as the rest of `/v1/sales` (mounted once in `app.js`), so it is owner-only and shop-scoped. Tests: [profit.happy-path.test.md](../../tests/profit.happy-path.test.md).

---

## UPDATE (Week 31 Day 1, Sales page)
*Added.* `GET /v1/sales/products` (the products table) beside `/` and `/profit`, still behind `requireAuth` and `withTenant`. See [salesProducts.controller.md](../controllers/salesProducts.controller.md).
