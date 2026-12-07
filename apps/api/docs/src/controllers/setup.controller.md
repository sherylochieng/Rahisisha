**FILE: apps/api/src/controllers/setup.controller.js** (Week 31 Day 2, setup checklist)

RELATED FILES
- [setup.controller.js](../../../src/controllers/setup.controller.js) : the code.
- [setup.routes.md](../routes/setup.routes.md) : mounts it.
- [setupParams.md](../services/setupParams.md), [setup.service.md](../services/setup.service.md) : the checks and the work.
- [setup.happy-path.test.md](../../tests/setup.happy-path.test.md) : proves it end to end.

## WHY THIS FILE EXISTS
The small HTTP shell of the setup checklist: read the request, ask the service, send `{ data, error }`.

## WHY IMPORTANT / DANGER
`req.tenantId` comes from the login, never the body. `req.body` never goes straight to the service: it goes through `parsePaymentChoice`. `req.db` must be the shop connection.

## WHAT IT SOLVES
`GET /v1/setup`, `PUT /v1/setup/payment`, `POST /v1/setup/shared`.

## SYSTEM DESIGN
Layer: controller. `phone -> web -> [controller] -> params -> service -> Postgres (RLS)`. No SQL, no rules here. Principles: thin controller, validate at the edge, tenant from the login.

## RULES
A bad payment choice is a 400 with `details` naming the box. A good one answers the saved choice. Sharing twice is fine.

## HOW TO USE
`router.get('/', asyncHandler(getSetup)); router.put('/payment', asyncHandler(putPayment)); router.post('/shared', asyncHandler(postShared));`

## REUSE IN FUTURE PROJECTS
Any "settings and progress" trio: copy the three handlers, change the service calls.

## LINE BY LINE
`getSetup` returns `readSetup(req.db)`. `putPayment` parses the body; on `!ok` it answers 400 `{ data: null, error: { code: 'validation', message, details } }`; otherwise it saves with `req.tenantId` and returns `{ payment }`. `postShared` calls `markShared` and returns `{ shared: true }`.

## WHEN SOMETHING GOES WRONG
400: read `error.details` (it names the box). 500: migration 044 was not run.

## IF YOU ONLY READ THIS PART
Parse, ask, answer; payment goes through the checker.
