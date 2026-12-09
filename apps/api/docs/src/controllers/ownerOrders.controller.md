**FILE: apps/api/src/controllers/ownerOrders.controller.js**

## RELATED FILES

- [apps/api/src/controllers/ownerOrders.controller.js](../../../src/controllers/ownerOrders.controller.js) the file itself
- apps/api/docs/src/controllers/ownerOrders.controller.md its guide (this file)
- [apps/api/tests/ownerOrders.routes.test.js](../../../tests/ownerOrders.routes.test.js) proves all three handlers through the real HTTP door, with two shops
- [apps/api/src/routes/orders.routes.js](../../../src/routes/orders.routes.js) mounts `GET /overview`, `PATCH /:id/opened`, `PATCH /:id/messages`
- [apps/api/src/utils/orderOwnerRules.js](../../../src/utils/orderOwnerRules.js) `NEW_ORDER_SQL`, `NEEDS_FEE_MESSAGE_SQL`, `parseMessageStep`
- [apps/api/src/utils/deliveryRules.js](../../../src/utils/deliveryRules.js) `isUuid`
- [apps/api/src/controllers/orders.controller.js](../../../src/controllers/orders.controller.js) the filtered list and the status change (same screen, different job)
- [sql/migrations/041_order_owner_tracking.sql](../../../../../sql/migrations/041_order_owner_tracking.sql) the `opened_at` and `messages_sent` columns

## WHY THIS FILE EXISTS

The new owner Orders screen needs three small answers the older order handlers do not give:

1. `getOrdersOverview` the numbers for the overview cards and the status chips, in one request.
2. `markOrderOpened` "the owner opened this order", so its New label can go.
3. `markMessageSent` "the owner opened WhatsApp for this step", so its Messaged tick shows.

## WHY IMPORTANT

The cards and chips are the first thing the owner sees. A wrong number sends her hunting for an order that is not there, or hides one that is. If the New label never cleared she would stop trusting it.

## DANGER

1. Every query runs on `req.db`, the shop-locked connection, so each shop only sees its own orders. Never switch these to the raw pool.
2. `markOrderOpened` and `markMessageSent` do **not** touch `updated_at`: opening an order is not a change to the order, and the shopper's tracking reads `updated_at`.
3. "Today" is today in Kenya (`Africa/Nairobi`), not the server clock. Render runs in UTC and would flip the day at 3 am Kenya time.

## WHAT IT SOLVES

Amina opens the app at 8 am. The cards say "3 new, 2 need a fee message, KES 6,400 today". She taps an order, the red sticker goes away on her phone **and** her laptop, and the Delivery fee tick is still there tomorrow.

## SYSTEM DESIGN

Controller layer, thin.

```
Owner page -> api.js -> GET /v1/orders/overview -> [ownerOrders.controller] -> req.db (RLS) -> one aggregate query
```

For 1 shop or 10,000 shops the overview is one aggregate query per request: the database counts, the server never loops over orders. It imports only rules from utils and never calls another controller. Routes depend on it; a changed answer shape changes the web `ownerOrdersApi` file and the tests.

## SYSTEM DESIGN PRINCIPLE

One request, one aggregate. Idempotency: opening an order twice, or ticking a step twice, gives the same result as once. Least privilege: only the owner's login reaches these doors.

## RULES

1. All counts leave out unpaid (`created`) orders, except where a name says otherwise (`counts.all` is "every order except unpaid").
2. "Today" = orders **created** today in `Africa/Nairobi` with status paid, packed, sent or delivered.
3. `markOrderOpened` keeps the first opening time.
4. `markMessageSent` adds a step once, never twice.
5. A bad order id is the same plain 404 as an unknown one.

## HOW TO USE (worked example)

```
GET   /v1/orders/overview
 -> { data:{ counts:{all:5,paid:1,packed:1,sent:1,delivered:1,cancelled:1}, newCount:2, needsFeeMessage:1, today:{orders:3,totalCents:400000} }, error:null }

PATCH /v1/orders/3f6c.../opened          (no body)
 -> { data:{ openedAt:"2026-12-02T18:30:00.000Z" }, error:null }

PATCH /v1/orders/3f6c.../messages        { "step":"fee" }
 -> { data:{ messagesSent:["fee"] }, error:null }
```

## REUSE IN FUTURE PROJECTS

- **Salon booking app:** the overview becomes "bookings today, unread requests, reminders still to send". `markOrderOpened` is "receptionist saw this booking".
- **Farm produce marketplace:** "orders to pack, orders on the road, orders delivered today".
- Copy the file, rename the statuses inside the aggregate, keep the single `FILTER` query and the idempotent updates. Specific to Rahisisha: the statuses and `Africa/Nairobi`. General: everything else. First test to run: the overview test with two shops.

## LINE BY LINE

```js
import { isUuid } from '../utils/deliveryRules.js';
import { NEW_ORDER_SQL, NEEDS_FEE_MESSAGE_SQL, parseMessageStep } from '../utils/orderOwnerRules.js';
```
`isUuid` makes a bad id a plain 404 instead of a database error. The two SQL pieces are the single definitions of "New" and "needs fee message" (the list uses the same ones, so the chip and the list always agree).

```js
function fail(res, status, code, message) { return res.status(status).json({ data:null, error:{ code, message } }); }
const notFound = (res) => fail(res, 404, 'not_found', 'Order not found');
```
The project's error envelope. One plain 404 for "bad id" and "unknown id", so nobody learns which ids exist (or exist in another shop).

```js
count(*) FILTER (WHERE o.status <> 'created') AS all_count, ...
```
`FILTER (WHERE ...)` means "count only the rows that match". One pass over the shop's orders fills every number. Real life: one tally sheet instead of six questions to the clerk.

```js
(o.created_at AT TIME ZONE 'Africa/Nairobi')::date = (NOW() AT TIME ZONE 'Africa/Nairobi')::date
```
Converts both the order time and "now" to Kenya time and compares the calendar date. An order made at 11:30 pm Kenya time still counts as "today" until midnight Kenya time.

```js
COALESCE(sum(o.total_cents) FILTER (...), 0)
```
`sum` of nothing is NULL, so `COALESCE(..., 0)` makes it 0.

```js
counts: { all: Number(r.all_count), ... }
```
Postgres returns `count` and `sum` as text (they can be bigger than JavaScript's safe number in theory), so each one is turned into a number here. Our counts are small.

```js
res.set('Cache-Control', 'no-store');
```
A browser or proxy must never show yesterday's tally.

```js
UPDATE orders SET opened_at = COALESCE(opened_at, NOW()) WHERE id = $1 RETURNING opened_at
```
`COALESCE(a, b)` returns `a` if it is not empty, otherwise `b`. So the first call stamps the time and later calls keep it. No row (wrong shop or unknown id) -> 404.

```js
SET messages_sent = CASE WHEN $2 = ANY(messages_sent) THEN messages_sent ELSE array_append(messages_sent, $2) END
```
If the step is already in the list, leave the list alone; otherwise add it at the end. Order of ticking is kept. `$2` is the step name from the body, checked first by `parseMessageStep`.

## WHEN SOMETHING GOES WRONG

| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| All numbers are 0 but the list has orders | no shop lock on the request, or another login | cookie, `withTenant` in `app.js` | log in again, check the mount |
| Today is off by a day after 9 pm | someone replaced `Africa/Nairobi` with server time | the two `AT TIME ZONE` lines | restore the time zone |
| 500 `column "opened_at" does not exist` | migration 041 not run | Render logs | run migration 041 |
| `GET /v1/orders/overview` answers "Order not found" or a uuid error | route listed after `/:id` | `orders.routes.js` | `/overview` must be above `/:id` (test 16 guards it) |
| A tick appears twice | `ANY` guard removed | `markMessageSent` | restore the `CASE WHEN` (test 19) |

## IF YOU ONLY READ THIS PART

Three small doors for the Orders screen: the tally (one aggregate query, Kenya "today"), "I opened it" (keeps the first time), "I sent this message" (adds a step once). All of them run on the shop-locked connection and none changes `updated_at`.

## Week 31 Day 3 addition (how customers buy)
The overview answer gained `waiting: { count, totalCents }`: orders where the customer was shown the Pay to card and the owner has not confirmed yet (WAITING_PAYMENT_SQL, status 'created' AND awaiting_payment_at set). It feeds the Overview "Waiting for payment" tile and the Orders tab badge. Nothing was removed. Tested in manualPayment.happy-path.test.js (tests 1, 3, 8, 9).
