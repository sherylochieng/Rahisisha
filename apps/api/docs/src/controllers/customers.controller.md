**FILE: apps/api/src/controllers/customers.controller.js** (Week 31 Day 2, Customers page)

RELATED FILES
- [customers.controller.js](../../../src/controllers/customers.controller.js) : the code.
- [customers.routes.md](../routes/customers.routes.md) : mounts it.
- [customersParams.md](../services/customersParams.md), [customers.service.md](../services/customers.service.md) : the checks and the work.
- [customers.happy-path.test.md](../../tests/customers.happy-path.test.md) : proves it end to end.

## WHY THIS FILE EXISTS
The small HTTP shell of the Customers page: read the address, ask the service, send `{ data, error }`.

## WHY IMPORTANT / DANGER
The line between the outside world and the database. Never pass `req.query` or `req.params` straight to the service; `req.db` must be the tenant connection. A bad or other-shop id is a 404, never a database error.

## WHAT IT SOLVES
`GET /v1/customers?filter=quiet` returns `{ data: { totals, items, list }, error: null }`; `GET /v1/customers/:id` returns one customer with orders, or 404.

## SYSTEM DESIGN
Layer: controller. `phone -> web page -> [controller] -> params -> service -> Postgres (RLS)`. Never SQL or rules.

## RULES
Bad list words never error. A bad id is 404 with `{ data: null, error: { code: 'not_found', message: 'That customer was not found' } }`.

## HOW TO USE
`router.get('/', asyncHandler(listCustomers)); router.get('/:id', asyncHandler(getCustomer));`

## REUSE IN FUTURE PROJECTS
Any read-only list plus detail pair.

## LINE BY LINE
`listCustomers`: `readCustomers(req.db, parseCustomersQuery(req.query))` then `res.json({ data, error: null })`. `getCustomer`: `notFound` builds the 404 reply; a bad uuid or a null from the service both end in it.

## WHEN SOMETHING GOES WRONG
Empty data for a busy shop: the mount lost withTenant. 404 for a real customer: it belongs to another shop.

## IF YOU ONLY READ THIS PART
List and detail: parse, ask, answer, 404 when unknown.
