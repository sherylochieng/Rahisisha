# paymentsSummary.controller.js

**FILE: apps/api/src/controllers/paymentsSummary.controller.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/controllers/paymentsSummary.controller.js](../../../src/controllers/paymentsSummary.controller.js) : the code itself.
- [apps/api/docs/src/controllers/paymentsSummary.controller.md](paymentsSummary.controller.md) : its own guide
- [apps/api/src/services/paymentsSummary.service.js](../../../src/services/paymentsSummary.service.js) : does the work
- [apps/api/src/routes/payments.routes.js](../../../src/routes/payments.routes.js) : maps GET /summary to getPaymentsSummary
- [apps/api/tests/paymentsSummary.happy-path.test.js](../../../tests/paymentsSummary.happy-path.test.js) : tests it through the real route
- [apps/web/src/lib/paymentsView.js](../../../../web/src/lib/paymentsView.js) : apps/web/src/app/(authed)/payments/page.js  read the answer

## WHY THIS FILE EXISTS

A route needs a doorkeeper: one small function that takes the request, asks the service, and answers in the standard { data, error } shape.

## WHY IMPORTANT

It is the only door to the pay-to details. It sits behind requireAuth and withTenant (app.js), so only the signed-in owner of THAT shop gets them.

## DANGER

1. Never mount this route outside the authenticated /v1/payments router: it returns the shop's till or paybill.
  2. Always answer with Cache-Control no-store, or a shared device could show a stale or someone else's figure.

## WHAT IT SOLVES

Real life: the owner opens Payments; the page asks once and draws the three cards.

## SYSTEM DESIGN PRINCIPLE

Thin controller, fat service (separation of concerns); defence in depth (login, shop lock, database rules all apply).

## SYSTEM DESIGN

Layer: controller. Flow: Owner browser -> Next.js server -> GET /v1/payments/summary -> requireAuth -> withTenant -> [controller] -> service -> Postgres.
  In: req.db. Out: { data: { payTo, waiting, received, hasWallet }, error: null }. Must never: contain SQL or business rules.

## RULES

1. No input is read (nothing to validate). 2. no-store. 3. Errors fall to the shared error handler through asyncHandler.

## WHY IT IS USED

routes/payments.routes.js points GET /summary here. The Payments page (a Next.js server component) is the only caller. Without it the page would have to read
  three endpoints and combine them itself, and could show half an answer if one failed.

## PRACTICAL EXAMPLE

Owner browser -> Payments page -> GET /v1/payments/summary -> this function -> { data: { payTo, waiting, received, hasWallet }, error: null }.

## DECISIONS

One endpoint for all three cards instead of three small ones: one round trip, one consistent moment in time.
  Not cached: the numbers change the second an order is confirmed, so a cache would show an old total right after Mark as paid.

## WHERE USED

apps/api/src/routes/payments.routes.js (GET /summary); read by apps/web/src/app/(authed)/payments/page.js.

## TRADEOFFS

Gain: one consistent answer and one place to test. Cost: the summary does a few small queries on every page view. Fine at this size; add a short cache only if it ever shows up as slow.

## HOW TO USE

curl -b cookie https://.../v1/payments/summary   ->   { "data": { "payTo": { "state": "till", "number": "5123456", "account": null }, ... }, "error": null }

## REUSE IN FUTURE PROJECTS

1. Salon app: GET /v1/bookings/summary with the same shape. 2. School fee tracker: GET /v1/fees/summary. Copy the file, change the service call.

## WHEN SOMETHING GOES WRONG

401 -> not signed in. Page shows no cards -> the page failed to read this answer; check the API log for this route. Wrong shop's data
  -> the route is mounted without withTenant; check app.js.

## EXPLAINED PIECE BY PIECE

getPaymentsSummary: ask the service, set no-store, answer in the { data, error } shape. Nothing else lives here on purpose.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { readPaymentsSummary } from '../services/paymentsSummary.service.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export async function getPaymentsSummary(req, res) {
  const data = await readPaymentsSummary(req.db);
  res.set('Cache-Control', 'no-store');
  res.json({ data, error: null });
}
```

getPaymentsSummary: ask the service, answer in the standard shape. no-store because the numbers change every time an order is confirmed.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

401 -> not signed in. Page shows no cards -> the page failed to read this answer; check the API log for this route. Wrong shop's data
  -> the route is mounted without withTenant; check app.js.

## If you only read this part

- **Why This File Exists:**   A route needs a doorkeeper: one small function that takes the request, asks the service, and answers in the standard { data, error } shape.
- **What It Solves:**   Real life: the owner opens Payments; the page asks once and draws the three cards.
- **How To Use:**   curl -b cookie https://.../v1/payments/summary   ->   { "data": { "payTo": { "state": "till", "number": "5123456", "account": null }, ... }, "error": null }
