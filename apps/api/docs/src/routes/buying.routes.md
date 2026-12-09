# **buying.routes.js** (guide)


**FILE:** `apps/api/src/routes/buying.routes.js`


## RELATED FILES
- [apps/api/src/routes/buying.routes.js](../../../src/routes/buying.routes.js) (the code this guide explains)
- [apps/api/docs/src/routes/buying.routes.md](buying.routes.md): its own guide
- [apps/api/src/controllers/buying.controller.js](../../../src/controllers/buying.controller.js): the two functions these routes call
- [apps/api/src/app.js](../../../src/app.js): mounts this router at /v1/buying behind requireAuth, withTenant, blockWritesWhenSuspended

## WHY THIS FILE EXISTS
Gives the owner's buying settings their web addresses: GET /v1/buying and PUT /v1/buying.

## WHY IMPORTANT
The guards in app.js (login, shop lock, suspended-shop block) wrap everything here. A route placed outside them would be open to anyone.

## DANGER
Do not mount this router without the guards. The public shopper answer is NOT here; it is in checkout.routes.js on purpose.

## WHAT IT SOLVES
Real life: the owner's phone asks "what are my settings?" and "save these".

## SYSTEM DESIGN
Architecture: layered. Layer: route. Flow: web -> app.js guards -> [this router] -> buying.controller -> service -> Postgres.
In: the request. Out: whatever the controller answers. Must never: hold logic. Scale: stateless. Position: beside setup.routes.js.

## SYSTEM DESIGN PRINCIPLE
Separation of concerns and defence in depth (guards live at the mount, not inside each route).

## RULES
GET reads, PUT saves the whole choice. Every handler is wrapped in asyncHandler so a thrown error reaches the error middleware.

## WHY IT IS USED
app.js needs a router to mount.

## PRACTICAL EXAMPLE
GET /v1/buying -> { data: { checkout, inquiry, call, pay, hasWhatsapp, hasCallNumber }, error: null }

## DECISIONS
PUT for the whole choice (not PATCH per switch): the "at least one on" rule needs all three switches together.

## WHERE USED
apps/api/src/app.js.

## TRADEOFFS
Gain: one atomic save. Cost: the page must send all three switches every time.

## HOW TO USE
app.use('/v1/buying', requireAuth, withTenant, blockWritesWhenSuspended, buyingRouter);

## REUSE IN FUTURE PROJECTS
1. Salon app: /v1/booking-options. 2. Farm marketplace: /v1/ordering-options. Copy and rename.
First test to run: GET returns 401 without a cookie.

## WHEN SOMETHING GOES WRONG
Symptom: 401. Cause: not logged in. Symptom: 404. Cause: router not mounted in app.js.

## EXPLAINED PIECE BY PIECE
One router, two doors: GET and PUT on "/".

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { getBuying, putBuying } from '../controllers/buying.controller.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
const router = Router();
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
router.get('/', asyncHandler(getBuying));
```
**In plain words:** Owner reads the settings.

```js
router.put('/', asyncHandler(putBuying));
```
**In plain words:** Owner saves the settings.

```js
export default router;
```
**In plain words:** (no comment above this piece; it continues the piece before it)


## If you only read this part
- **What it is:** Gives the owner's buying settings their web addresses: GET /v1/buying and PUT /v1/buying.
- **What breaks without it:** The guards in app.js (login, shop lock, suspended-shop block) wrap everything here. A route placed outside them would be open to anyone.
- **Danger:** Do not mount this router without the guards. The public shopper answer is NOT here; it is in checkout.routes.js on purpose.
- **Rules:** GET reads, PUT saves the whole choice. Every handler is wrapped in asyncHandler so a thrown error reaches the error middleware.
- **If something goes wrong:** Symptom: 401. Cause: not logged in. Symptom: 404. Cause: router not mounted in app.js.
