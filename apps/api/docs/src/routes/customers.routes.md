**FILE: apps/api/src/routes/customers.routes.js** (Week 31 Day 2, Customers page)

RELATED FILES
- [customers.routes.js](../../../src/routes/customers.routes.js) : the code.
- [customers.controller.md](../controllers/customers.controller.md) : listCustomers and getCustomer.
- [app.md](../app.md) : mounts it at /v1/customers behind requireAuth and withTenant.
- [reports.routes.md](reports.routes.md) : the sibling it is modelled on.
- [customers.cross-tenant.test.md](../../tests/isolation/customers.cross-tenant.test.md) : proves the sign-in and shop rules.

## WHY THIS FILE EXISTS
One home for the customers URLs.

## WHY IMPORTANT / DANGER
The safety lives in the mount line in app.js. Mounted without requireAuth and withTenant, anyone could read a shop's customers and phones.

## WHAT IT SOLVES
`GET /v1/customers` and `GET /v1/customers/:id`.

## SYSTEM DESIGN
Layer: route. `app.js (requireAuth, withTenant) -> [customers.routes] -> controller`. Separation of concerns; defence in depth.

## RULES
Read only; `asyncHandler` turns a thrown error into a normal error reply.

## HOW TO USE
`app.use('/v1/customers', requireAuth, withTenant, customersRouter);`

## REUSE IN FUTURE PROJECTS
Any app with a list and a detail: one router, two lines.

## LINE BY LINE
`router.get('/', ...)` the list; `router.get('/:id', ...)` one customer; `export default router`.

## WHEN SOMETHING GOES WRONG
404 on the list: the mount line is missing in app.js. 401: no cookie.

## IF YOU ONLY READ THIS PART
Two read-only URLs behind sign-in and the shop rule.
