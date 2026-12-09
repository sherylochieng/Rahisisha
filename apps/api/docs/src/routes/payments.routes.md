# **payments.routes.js** (guide)


**FILE:** `apps/api/src/routes/payments.routes.js`


## RELATED FILES
- [apps/api/src/routes/payments.routes.js](../../../src/routes/payments.routes.js) (the code this guide explains)
- [apps/api/docs/src/routes/payments.routes.md](payments.routes.md): its own guide
- [apps/api/src/controllers/paymentsList.controller.js](../../../src/controllers/paymentsList.controller.js): the one function behind GET /v1/payments
- [apps/api/src/app.js](../../../src/app.js): mounts it at /v1/payments behind requireAuth and withTenant

## WHY THIS FILE EXISTS
Gives the Payments page its web address: GET /v1/payments (all paid orders, with method and who confirmed).

## WHY IMPORTANT
The guards at the mount keep every shop's payments private to that shop.

## DANGER
Mounting it without requireAuth and withTenant would let the list run with no shop selected; row-level security would then show nothing, but the guard must still be there.

## WHAT IT SOLVES
Real life: the owner opens Payments and taps a chip; the page asks this address.

## SYSTEM DESIGN
Architecture: layered. Layer: route. Flow: web -> guards -> [this router] -> paymentsList.controller -> Postgres. Read-only: no write route exists. Scale: stateless. Position: beside wallet.routes.js.

## SYSTEM DESIGN PRINCIPLE
Separation of concerns and least privilege (read-only router).

## RULES
One GET only. Errors reach the central handler through asyncHandler.

## WHY IT IS USED
app.js needs a router to mount.

## PRACTICAL EXAMPLE
GET /v1/payments?method=till&limit=20

## DECISIONS
A new /v1/payments instead of extending /v1/wallet/entries: wallet entries are M-Pesa credits only; this list covers manual payments too.

## WHERE USED
apps/api/src/app.js.

## TRADEOFFS
Gain: the wallet route stays untouched. Cost: two lists until Wallet is folded in.

## HOW TO USE
app.use('/v1/payments', requireAuth, withTenant, paymentsRouter);

## REUSE IN FUTURE PROJECTS
1. School fee tracker: /v1/fees. 2. Farm marketplace: /v1/payouts. Copy and rename.
First test to run: 401 without a cookie.

## WHEN SOMETHING GOES WRONG
Symptom: 404 on /v1/payments. Cause: not mounted in app.js. Symptom: 401. Cause: not logged in.

## EXPLAINED PIECE BY PIECE
One router, one GET.

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { listPayments } from '../controllers/paymentsList.controller.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
const router = Router();
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
router.get('/', asyncHandler(listPayments));
```
**In plain words:** The list.

```js
export default router;
```
**In plain words:** (no comment above this piece; it continues the piece before it)


## If you only read this part
- **What it is:** Gives the Payments page its web address: GET /v1/payments (all paid orders, with method and who confirmed).
- **What breaks without it:** The guards at the mount keep every shop's payments private to that shop.
- **Danger:** Mounting it without requireAuth and withTenant would let the list run with no shop selected; row-level security would then show nothing, but the guard must still be there.
- **Rules:** One GET only. Errors reach the central handler through asyncHandler.
- **If something goes wrong:** Symptom: 404 on /v1/payments. Cause: not mounted in app.js. Symptom: 401. Cause: not logged in.

## Week 31 Day 4 update

Added `GET /v1/payments/summary` (asyncHandler(getPaymentsSummary)). It is registered before any `/:id` style route so 'summary' is never read as an id.
