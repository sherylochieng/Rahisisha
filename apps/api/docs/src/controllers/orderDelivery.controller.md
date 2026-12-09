**FILE: apps/api/src/controllers/orderDelivery.controller.js**

## RELATED FILES

- [apps/api/src/controllers/orderDelivery.controller.js](../../../src/controllers/orderDelivery.controller.js) the file itself
- apps/api/docs/src/controllers/orderDelivery.controller.md its guide
- [apps/api/src/routes/orders.routes.js](../../../src/routes/orders.routes.js) wires GET /v1/orders/:id/detail and PATCH /v1/orders/:id/delivery-fee to this file
- [apps/api/src/utils/deliveryRules.js](../../../src/utils/deliveryRules.js) the fee rule and the open statuses
- [apps/api/src/controllers/orders.controller.js](../../../src/controllers/orders.controller.js) the list, the status change and the status rules (this file never changes status)
- [apps/api/tests/orderDelivery.routes.test.js](../../../tests/orderDelivery.routes.test.js) tests both doors
- [apps/api/tests/isolation/orderDelivery.cross-tenant.test.js](../../../tests/isolation/orderDelivery.cross-tenant.test.js) proves another shop cannot reach these orders
- [sql/migrations/040_order_delivery.sql](../../../../../sql/migrations/040_order_delivery.sql) the delivery_fee_cents and delivery_phone columns
- [apps/api/src/controllers/ownerOrders.controller.js](../../../src/controllers/ownerOrders.controller.js) (Week 30 Day 4) the overview, opened and message-sent doors
- [sql/migrations/041_order_owner_tracking.sql](../../../../../sql/migrations/041_order_owner_tracking.sql) (Week 30 Day 4) the four columns the detail now returns

## WHY THIS FILE EXISTS

the shop owner needs one screen for one order: who bought, what, where to deliver, the delivery number, and a box to write the delivery fee. This file answers the two owner requests behind that screen.

## WHY IMPORTANT

without it the owner can only see a row in a list. They cannot contact the shopper on the right number or tell the shopper what delivery costs.

## DANGER

both routes sit behind the owner's login and the shop lock (app.js: requireAuth, withTenant). If they were ever mounted without those, one shop could read another shop's customers and phone numbers. Never run a query here that skips req.db.

## WHAT IT SOLVES

Real life: the shopkeeper opens the parcel slip, reads the customer's number, calls them, agrees "delivery 200 shillings" and writes it on the slip.

## SYSTEM DESIGN

controller layer. Owner browser -> orders.routes.js -> this controller -> req.db (shop-locked Postgres). Takes an order id and a body; gives back JSON in the { data, error } envelope. It must never change the order status (that is orders.controller.js) and never use a database connection that is not req.db. The order screen depends on the answer shape.

## SYSTEM DESIGN PRINCIPLE

defence in depth (login, shop lock, row-level security, then a WHERE on the status) and separation of concerns (status changes live in one file, delivery details in this one).

## RULES

1. A bad or unknown order id is always the same plain 404. 2. A fee can be set only while the order is paid, packed or sent. 3. The fee is in CENTS and null clears it. 4. The detail answer never contains another shop's data because req.db is locked to this shop.

## HOW TO USE (worked example)

```js
GET /v1/orders/<id>/detail -> { data: { orderId, status, customer, items, deliveryFeeCents, deliveryPhone, ... } }. PATCH /v1/orders/<id>/delivery-fee with { "deliveryFeeCents": 20000 } -> { data: { deliveryFeeCents: 20000 } }.
```

## REUSE IN FUTURE PROJECTS

a salon booking app (the owner opens one booking and sets a travel fee), a school fee tracker (the bursar opens one student's invoice and adds a late fee). Copy the file, rename order to booking or invoice, keep the status guard in the UPDATE. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
import { parseDeliveryFee, isUuid, OPEN_FOR_DELIVERY } from '../utils/deliveryRules.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
function fail(res, status, code, message, details) {
  const error = { code, message };
  if (details) error.details = details;
  return res.status(status).json({ data: null, error });
}
```
fail: one way to answer an error, so every error has the same shape: { data: null, error: { code, message, details? } }. details tells the web which box was wrong.

```js
const notFound = (res) => fail(res, 404, 'not_found', 'Order not found');
```
The same plain 404 for a bad id and for an order that is not in this shop. A stranger learns nothing from the difference.

```js
export async function getOrderDetail(req, res) {
  const { id } = req.params;
  if (!isUuid(id)) return notFound(res);
```
============================================================================= JOB 1: THE ONE-ORDER SCREEN   (GET /v1/orders/:id/detail) Real life: the shopkeeper opens one parcel slip and reads everything on it. ============================================================================= Not a UUID means it cannot be an order: answer 404 without asking the database.

```js
  const { rows } = await req.db.query(
    `SELECT o.id, o.status, o.channel, o.total_cents, o.note,
            o.delivery_fee_cents, o.delivery_phone, o.created_at, o.updated_at,
            c.name  AS customer_name,
            c.phone AS customer_phone
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
      WHERE o.id = $1`,
    [id]
  );
  const o = rows[0];
  if (!o) return notFound(res);
```
The order and its customer in one query. LEFT JOIN so an order whose customer row is missing still shows. req.db is locked to this shop, so another shop's order id simply finds nothing.

```js
  const { rows: items } = await req.db.query(
    `SELECT product_name, variant_label, unit_price_cents, quantity
       FROM order_items WHERE order_id = $1 ORDER BY created_at, id`,
    [id]
  );
```
What was bought, as it was at purchase time (names and prices are copies, see order_items).

```js
  const { rows: paid } = await req.db.query(
    `SELECT mpesa_reference FROM payment_attempts
      WHERE order_id = $1 AND status = 'paid'
      ORDER BY created_at DESC, id DESC LIMIT 1`,
    [id]
  );
```
The M-Pesa code of the paid attempt, so the owner can match it with their own M-Pesa messages. Null when none.

```js
  res.set('Cache-Control', 'no-store');
  return res.json({
    data: {
      orderId: o.id,
      status: o.status,
      channel: o.channel,
      totalCents: Number(o.total_cents),
      deliveryNote: o.note,
      deliveryFeeCents: o.delivery_fee_cents == null ? null : Number(o.delivery_fee_cents),
      deliveryPhone: o.delivery_phone,
      createdAt: o.created_at,
      updatedAt: o.updated_at,
      customer: { name: o.customer_name, phone: o.customer_phone },
      items: items.map((i) => ({
        name: i.product_name,
        variantLabel: i.variant_label,
        quantity: i.quantity,
        unitPriceCents: i.unit_price_cents,
      })),
      mpesaReceipt: paid[0]?.mpesa_reference ?? null,
    },
    error: null,
  });
}
```
no-store: the owner must never see yesterday's status after marking it packed. The shopper's own delivery words from the receipt page, if they wrote any. Null until the owner sets one. The number the shopper gave for delivery (or null: then the web falls back to the customer phone).

```js
export async function saveDeliveryFee(req, res) {
  const { id } = req.params;
  if (!isUuid(id)) return notFound(res);
```
============================================================================= JOB 2: SET THE DELIVERY FEE   (PATCH /v1/orders/:id/delivery-fee) Real life: after the phone call, the shopkeeper writes "delivery 200" on the slip. =============================================================================

```js
  const fee = parseDeliveryFee(req.body?.deliveryFeeCents);
  if (!fee.ok) {
    return fail(res, 400, 'validation', fee.message, { deliveryFeeCents: fee.message });
  }
```
Check the fee with the shared rule (whole cents, 0 to 5,000,000, or null to clear).

```js
  const { rows } = await req.db.query(
    `UPDATE orders
        SET delivery_fee_cents = $2, updated_at = NOW()
      WHERE id = $1 AND status = ANY($3::text[])
      RETURNING delivery_fee_cents`,
    [id, fee.value, OPEN_FOR_DELIVERY]
  );
  if (rows[0]) {
    const saved = rows[0].delivery_fee_cents;
    return res.json({
      data: { deliveryFeeCents: saved == null ? null : Number(saved) },
      error: null,
    });
  }
```
ONE statement does the check AND the save: update only while the order is paid, packed or sent. An unpaid, delivered or cancelled order matches nothing, so nothing is saved.

```js
  const { rows: exists } = await req.db.query('SELECT 1 FROM orders WHERE id = $1', [id]);
  if (!exists[0]) return notFound(res);
  return fail(res, 409, 'order_not_open',
    'A delivery fee can be set only while the order is paid, packed or sent');
}
```
Nothing was updated. A wrong id, or an order that is not open for a fee? 409 = "conflict with the order's current state".

## WHEN SOMETHING GOES WRONG

the fee answers 409 order_not_open -> the order is unpaid, delivered or cancelled. The detail answers 404 for an order you can see in the list -> the id was mistyped, or the list is from another login. Both answer 500 on a new database -> migration 040 was not run.

## IF YOU ONLY READ THIS PART

without it the owner can only see a row in a list. They cannot contact the shopper on the right number or tell the shopper what delivery costs.

Use it like this: `GET /v1/orders/<id>/detail -> { data: { orderId, status, customer, items, deliveryFeeCents, deliveryPhone, ... } }. PATCH /v1/orders/<id>/delivery-fee with { "deliveryFeeCents": 20000 } -> { data: { deliveryFeeCents: 20000 } }.`

## ADDED (owner Orders screen, Week 30 Day 4)

`getOrderDetail` now also selects and answers four values (nothing removed): `openedAt` (when the owner first opened it, `null` = still New), `courierName`, `courierRef` (typed when the order was marked Sent) and `messagesSent` (the WhatsApp steps already opened, for example `["ask_place","fee"]`). They come from migration [041](../../../../../sql/migrations/041_order_owner_tracking.sql). The handlers that write them are in [ownerOrders.controller.js](ownerOrders.controller.md) and `updateOrderStatus`. Proved by tests 17, 19, 22 and 26 in [ownerOrders.routes.test.js](../../../tests/ownerOrders.routes.test.js). When something goes wrong: the detail answering 500 with `column "opened_at" does not exist` means migration 041 was not run.

## Week 31 Day 3 additions (How customers buy)

Order detail (GET /v1/orders/:id/detail) now also selects awaiting_payment_at, customer_said_paid_at, paid_method, paid_confirmed_by, paid_marked_at and mpesa_code. The answer gains `payment: { awaitingSince, saidPaidAt, method, confirmedBy, markedAt, code }` and `mpesaReceipt` falls back to the owner-typed code. Additive: no existing field changed. Tested by test 16 in manualPayment.happy-path.test.js.
