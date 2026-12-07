# **apps/api/src/controllers/salesProducts.controller.js**: the HTTP shell for the Sales products table

*(Week 31 Day 1, Sales page)*

**RELATED FILES**
- [apps/api/src/controllers/salesProducts.controller.js](../../../src/controllers/salesProducts.controller.js): the code this guide explains.
- [sales.routes.md](../routes/sales.routes.md): mounts it as `GET /v1/sales/products`.
- [salesProductsParams.md](../services/salesProductsParams.md), [salesProducts.service.md](../services/salesProducts.service.md): the parser and the rows.
- [sales.controller.md](sales.controller.md): the older controller beside it. Test: [salesProducts.happy-path.test.md](../../tests/salesProducts.happy-path.test.md).

## WHY THIS FILE EXISTS / WHY IMPORTANT
One small HTTP shell: read the address, ask the service, send the answer. It is the line between the outside world and the database.

## DANGER
Never pass `req.query` straight to the service; `req.db` must be the tenant connection (the route sits behind `withTenant`).

## WHAT IT SOLVES
`GET /v1/sales/products?period=30d&sort=profit` returns `{ data: { period, items, list, categories }, error: null }`; a bad period returns 400.

## SYSTEM DESIGN
Layer: controller. Flow: `Owner phone -> web page -> [controller] -> parser -> service -> Postgres (RLS)`. In: `req.query`. Out: JSON `{ data, error }`. Never: SQL or business rules. Principle: thin controller, consistent error shape.

## LINE BY LINE
```js
const options = parseSalesProductsQuery(req.query);
if (options.error) { return res.status(400).json({ data: null, error: { code: 'validation', ... details: { period: 'Use today, 7d, 30d, month or all' } } }); }
```
A bad period is refused with the same shape as `/v1/sales`.
```js
const data = await readSalesProducts(req.db, options); res.json({ data, error: null });
```
Read with the tenant connection and answer.

## HOW TO USE
`router.get('/products', asyncHandler(getSalesProducts));` in `sales.routes.js`.

## REUSE IN FUTURE PROJECTS
Any report endpoint: parse, 400 on a bad required word, call the service, wrap in `{ data, error }`. Salon app: `/v1/bookings/services`. Checklist: controller, parser, service, route, tests.

## WHEN SOMETHING GOES WRONG
400 on a good address -> the period word is not in `PERIODS`. Empty data for a busy shop -> the mount lost `withTenant`. 401 -> no login cookie.

## IF YOU ONLY READ THIS PART
Parse, refuse a bad period, read with `req.db`, answer `{ data, error }`.
