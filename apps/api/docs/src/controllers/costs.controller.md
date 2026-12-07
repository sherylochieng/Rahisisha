**FILE: apps/api/src/controllers/costs.controller.js** (Week 31 Day 2, Add costs quick list)

RELATED FILES
- [costs.controller.js](../../../src/controllers/costs.controller.js) : the code.
- [costs.routes.md](../routes/costs.routes.md) : mounts it.
- [costsParams.md](../services/costsParams.md) : the checks it calls.
- [costs.service.md](../services/costs.service.md) : the work it asks for.
- [costs.happy-path.test.md](../../tests/costs.happy-path.test.md) : proves both endpoints.

## WHY THIS FILE EXISTS
The small HTTP shell of the Add costs page: read the request, check it, ask the service, answer `{ data, error }`.

## WHY IMPORTANT
It is the line between the outside world and the database; bad lists get a normal 400.

## DANGER
Never read a shop id from the request (`req.db` is already scoped). Never pass `req.body` straight to the service.

## WHAT IT SOLVES
`POST /v1/costs { items:[{name:'Floral dress',costCents:120000}], backfill:true }` returns `{ data:{ results:[...] }, error:null }`.

## SYSTEM DESIGN
Layer: controller. `owner phone -> /costs page -> [controller] -> params -> service -> Postgres (RLS)`. In: req.query or req.body. Out: JSON. Never: SQL or business rules. Principle: thin controller, validate at the edge, one error shape.

## RULES
Bad body: 400 `validation` with `details`. Otherwise the service's answer.

## HOW TO USE
`router.get('/', asyncHandler(getMissingCosts)); router.post('/', asyncHandler(postCosts));`

## REUSE IN FUTURE PROJECTS
Salon prices or school fees bulk updates: parse, 400 with details, call the service, wrap. Copy the file and swap the two imports.

## LINE BY LINE
```js
const { page } = parseCostsQuery(req.query);
const data = await readMissingCosts(req.db, { page });
res.json({ data, error: null });
```
Safe page, ask the service with the shop connection, send the usual shape.
```js
const parsed = parseSaveCostsBody(req.body);
if (!parsed.ok) return res.status(400).json({ data: null, error: { code: 'validation', message: 'Request validation failed', details: parsed.details } });
```
Same 400 shape as every other route. Then `saveCosts(req.db, parsed.items, parsed.backfill)`.

## WHEN SOMETHING GOES WRONG
400: read `error.details`. 401: not signed in. 403 or 423 on POST: shop suspended. 500: transaction rolled back; read the log.

## IF YOU ONLY READ THIS PART
Two functions: list a page, save a list. All checking is in costsParams, all work in costs.service.
