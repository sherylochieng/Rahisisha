**FILE: apps/api/src/routes/setup.routes.js** (Week 31 Day 2, setup checklist)

RELATED FILES
- [setup.routes.js](../../../src/routes/setup.routes.js) : the code.
- [setup.controller.md](../controllers/setup.controller.md) : the three handlers.
- [app.md](../app.md) : mounts it at /v1/setup.
- [setup.cross-tenant.test.md](../../tests/isolation/setup.cross-tenant.test.md) : proves the sign-in and shop rules.

## WHY THIS FILE EXISTS
One home for the setup URLs.

## WHY IMPORTANT / DANGER
The safety lives in the mount line in app.js: `requireAuth`, `withTenant` and `blockWritesWhenSuspended`. Without them anyone could read or change a shop's payment details.

## WHAT IT SOLVES
`GET /v1/setup`, `PUT /v1/setup/payment`, `POST /v1/setup/shared`.

## SYSTEM DESIGN
Layer: route. `app.js (guards) -> [setup.routes] -> controller`. Separation of concerns; defence in depth.

## RULES
`asyncHandler` turns a thrown error into a normal error reply. A suspended shop can read its setup but not change it.

## HOW TO USE
`app.use('/v1/setup', requireAuth, withTenant, blockWritesWhenSuspended, setupRouter);`

## REUSE IN FUTURE PROJECTS
Any small router: copy, rename, change the handlers.

## LINE BY LINE
`router.get('/')`, `router.put('/payment')`, `router.post('/shared')`, then `export default router`.

## WHEN SOMETHING GOES WRONG
404: the mount line is missing in app.js. 401: no cookie. 403 on a write: the shop is suspended.

## IF YOU ONLY READ THIS PART
Three URLs behind sign-in and the shop rule.
