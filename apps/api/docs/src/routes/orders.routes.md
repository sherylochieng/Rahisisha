# orders.routes.js — The Orders Doors (and the New Pay Door)

**File:** `apps/api/src/routes/orders.routes.js`
**Doc:** `apps/api/docs/src/routes/orders.routes.md`
**Added:** Week 29 Day 3
**Mounted in:** `apps/api/src/app.js` under `/v1/orders`  
**Tests:** `apps/api/tests/payments.pay.test.js`

---

## WHY THIS FILE EXISTS

Lists the URLs for orders and says which handler answers each. In Week 29 Day 3 it got one new line: `POST /:id/pay`.

## WHY IMPORTANT

These routes sit behind the login and the shop lock, so every order query is automatically for the logged-in shop only.

## DANGER

Do not move the pay route to a public router. It must stay behind `requireAuth` and `withTenant`.

## WHAT IT SOLVES

Show where each order URL goes, with the reasons written next to it.

## SYSTEM DESIGN PRINCIPLE

Thin routes, logic in controllers.

## RULES

1. Routes only wire.
2. Wrap async handlers in `asyncHandler`.
3. Keep the reasons as comments in the file.

## PRACTICAL EXAMPLE

POST `/v1/orders/<id>/pay` goes to `payOrder` in `payments.controller.js`.

## DECISIONS (and WHY)

The pay action lives under orders (`/orders/:id/pay`) because it is an action on one order. The callback is separate because it is public.

## WHERE USED / FUTURE USES

`app.js` mounts it under `/v1/orders`.

## TRADEOFFS

+ Familiar URL shape.
- Payment code is in its own controller, so one more file to open.

## HOW TO USE

Call the routes with the shop's login cookie.

## PIECE BY PIECE (simple words, real-life examples)

### Existing routes

`GET /`, `POST /`, `GET /:id` and `PATCH /:id` are unchanged. All original comments were kept.

### `router.post('/:id/pay', asyncHandler(payOrder))`

The new line. Real life: a new button on the order slip that says Pay.

---

*Written by AI at Sheryl's request (declared in `AI_AUDIT_week_29_day3.md`). Last updated 16 November 2026.*

## ADDED (order delivery steps)

Two owner URLs, both behind login and the shop lock like every route in this file:

- `GET /v1/orders/:id/detail` -> everything the owner needs on one order (items, customer, delivery number, fee, M-Pesa receipt). Handler: `getOrderDetail` in [orderDelivery.controller.js](../controllers/orderDelivery.controller.md).
- `PATCH /v1/orders/:id/delivery-fee` -> set or clear the delivery fee, only while the order is paid, packed or sent. Handler: `saveDeliveryFee`.

They are different paths from `/:id`, so nothing clashes. The public side (the shopper's delivery number and the Orders lookup) is wired in `checkout.routes.js`.

## ADDED (owner Orders screen, Week 30 Day 4)

Three new URLs, wired in [orders.routes.js](../../../src/routes/orders.routes.js) to the handlers in [ownerOrders.controller.js](../controllers/ownerOrders.controller.md):

- `GET /v1/orders/overview` -> the numbers for the overview cards and status chips. Handler: `getOrdersOverview`.
- `PATCH /v1/orders/:id/opened` -> "the owner opened this order". Handler: `markOrderOpened`.
- `PATCH /v1/orders/:id/messages` with `{ "step": "fee" }` -> "the owner opened WhatsApp for this step". Handler: `markMessageSent`.

**Order of the routes matters.** `GET /overview` is listed **above** `GET /:id`. Express reads routes top to bottom, and `/:id` would otherwise take the word "overview" as an order id and fail with a database error. Real life: the sign "Reception" must hang above the generic "Room number ..." sign. Proved by test 16 in `tests/ownerOrders.routes.test.js`.

`GET /v1/orders` also accepts `?status ?view ?q ?sort ?paidOnly`, and `PATCH /v1/orders/:id` also accepts `courierName` and `courierRef` when moving to `sent` (both explained in [orders.controller.md](../controllers/orders.controller.md)).

## Week 31 Day 3 addition (how customers buy)
New route **POST /v1/orders/:id/mark-paid** -> `markPaid` in ownerPayment.controller.js (the owner's Mark as paid, with an optional M-Pesa code). It sits behind the same guards as every order route (login, shop lock, suspended-shop block).
