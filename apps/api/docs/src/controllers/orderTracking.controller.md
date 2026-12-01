**FILE: apps/api/src/controllers/orderTracking.controller.js**

## RELATED FILES

- [apps/api/src/controllers/orderTracking.controller.js](../../../src/controllers/orderTracking.controller.js) the file itself
- apps/api/docs/src/controllers/orderTracking.controller.md its guide
- [apps/api/src/routes/checkout.routes.js](../../../src/routes/checkout.routes.js) wires PATCH .../orders/:orderId/delivery-phone and POST .../orders/lookup to this file
- [apps/api/src/utils/deliveryRules.js](../../../src/utils/deliveryRules.js) the phone rule, the id list rule and the open statuses
- [apps/api/src/controllers/checkout.controller.js](../../../src/controllers/checkout.controller.js) the receipt answer (loadOrderStatus) that also shows these two values
- [apps/api/tests/orderTracking.routes.test.js](../../../tests/orderTracking.routes.test.js) tests both doors
- [apps/api/tests/isolation/orderDelivery.cross-tenant.test.js](../../../tests/isolation/orderDelivery.cross-tenant.test.js) proves another shop's orders are never touched or listed
- [sql/migrations/040_order_delivery.sql](../../../../../sql/migrations/040_order_delivery.sql) the delivery_phone and delivery_fee_cents columns

## WHY THIS FILE EXISTS

after paying, the shopper can leave a number for delivery, and the Orders button can ask "what is the latest status of my orders?". These two public answers live here, apart from the checkout file, which is already large.

## WHY IMPORTANT

without the first the owner has no number to call for delivery. Without the second the shopper's Orders page would show "Paid" forever, because the shopper's phone cannot know that the owner marked the order packed or sent.

## DANGER

both doors are PUBLIC (no login). The order id (a long random code) is the shopper's ticket. Never return anything private here: no customer name, no phone, no other shop's order. The lookup must stay inside the shop in the address (req.db is locked to it).

## WHAT IT SOLVES

Real life: the customer gives the shopkeeper a number for the rider, and later walks back to the counter and asks "where is my order?".

## SYSTEM DESIGN

controller layer, public till side. Shopper phone -> web page -> checkout.routes.js -> this controller -> req.db (shop-locked Postgres). Takes a body; gives back the { data, error } envelope. It must never change an order's status or fee, and never return more than the status fields listed in lookupOrders.

## SYSTEM DESIGN PRINCIPLE

least privilege (the public door reads five fields and writes one), defence in depth (shop lock, row-level security, then a WHERE on the status), and a hard limit (20 ids) so one request stays cheap.

## RULES

1. An unknown, bad or another shop's order id is always the same plain 404 (save) or simply missing from the answer (lookup). 2. A delivery number is saved only while the order is paid, packed or sent. 3. The number is stored as 2547XXXXXXXX; an empty value clears it. 4. A lookup carries at most 20 ids.

## HOW TO USE (worked example)

```js
PATCH /v1/storefront/<slug>/orders/<id>/delivery-phone with { "phone": "0712 345 678" } -> { data: { deliveryPhone: "254712345678" } }. POST /v1/storefront/<slug>/orders/lookup with { "orderIds": ["<id>", "<id>"] } -> { data: [ { orderId, orderStatus, totalCents, deliveryFeeCents, updatedAt } ] }.
```

## REUSE IN FUTURE PROJECTS

a salon booking app (a client leaves a number and checks their booking status), a farm produce marketplace (a buyer checks the delivery status of several orders). Copy the file, rename orders to bookings, keep the 20 limit and the "ticket is the id" idea. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
import { cleanDeliveryPhone, parseOrderIds, isUuid, OPEN_FOR_DELIVERY } from '../utils/deliveryRules.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
function fail(res, status, code, message, details) {
  const error = { code, message };
  if (details) error.details = details;
  return res.status(status).json({ data: null, error });
}
```
fail: one way to answer an error: { data: null, error: { code, message, details? } }.

```js
const notFound = (res) => fail(res, 404, 'not_found', 'Order not found');
```
The same plain 404 for a bad id and for an order that is not in this shop.

```js
export async function saveDeliveryPhone(req, res) {
  const { orderId } = req.params;
  if (!isUuid(orderId)) return notFound(res);
```
============================================================================= JOB 1: "USE THIS NUMBER FOR MY DELIVERY" (PATCH /v1/storefront/:slug/orders/:orderId/delivery-phone) Real life: the customer writes the rider's number on the receipt. =============================================================================

```js
  const phone = cleanDeliveryPhone(req.body?.phone);
  if (!phone.ok) {
    return fail(res, 400, 'validation', phone.message, { phone: phone.message });
  }
```
Check the number with the shared rule. The wrong number is never copied into the message.

```js
  const { rows } = await req.db.query(
    `UPDATE orders
        SET delivery_phone = $2, updated_at = NOW()
      WHERE id = $1 AND status = ANY($3::text[])
      RETURNING delivery_phone`,
    [orderId, phone.value, OPEN_FOR_DELIVERY]
  );
  if (rows[0]) return res.json({ data: { deliveryPhone: rows[0].delivery_phone }, error: null });
```
ONE statement does the check AND the save: update only while the order is paid, packed or sent.

```js
  const { rows: exists } = await req.db.query('SELECT 1 FROM orders WHERE id = $1', [orderId]);
  if (!exists[0]) return notFound(res);
  return fail(res, 409, 'order_not_open',
    'You can add a delivery number once the payment is complete');
}
```
Nothing was updated: wrong id, or an order that is not open yet.

```js
export async function lookupOrders(req, res) {
  const parsed = parseOrderIds(req.body?.orderIds);
  if (!parsed.ok) return fail(res, 400, 'validation', parsed.message, { orderIds: parsed.message });
```
============================================================================= JOB 2: "WHERE ARE MY ORDERS?"   (POST /v1/storefront/:slug/orders/lookup) Real life: the customer asks at the counter about all their parcels at once. It is a POST only because the list of ids can be long; nothing is changed. ============================================================================= Keep real ids only, remove duplicates, refuse more than 20.

```js
  if (parsed.ids.length === 0) {
    res.set('Cache-Control', 'no-store');
    return res.json({ data: [], error: null });
  }
```
Nothing to look up: an empty answer, no database call.

```js
  const { rows } = await req.db.query(
    `SELECT id, status, total_cents, delivery_fee_cents, updated_at
       FROM orders WHERE id = ANY($1::uuid[])`,
    [parsed.ids]
  );
```
One query for all the ids. req.db is locked to this shop, so an id from another shop matches nothing. Only these five fields leave the building: no customer, no phone, no items.

```js
  res.set('Cache-Control', 'no-store');
  return res.json({
    data: rows.map((r) => ({
      orderId: r.id,
      orderStatus: r.status,
      totalCents: Number(r.total_cents),
      deliveryFeeCents: r.delivery_fee_cents == null ? null : Number(r.delivery_fee_cents),
      updatedAt: r.updated_at,
    })),
    error: null,
  });
}
```
no-store: the Orders page must never show an old status.

## WHEN SOMETHING GOES WRONG

the save answers 409 order_not_open -> the order is unpaid, delivered or cancelled. The lookup leaves an order out -> it belongs to another shop, or the id is wrong. Both answer 500 on a new database -> migration 040 was not run.

## IF YOU ONLY READ THIS PART

without the first the owner has no number to call for delivery. Without the second the shopper's Orders page would show "Paid" forever, because the shopper's phone cannot know that the owner marked the order packed or sent.

Use it like this: `PATCH /v1/storefront/<slug>/orders/<id>/delivery-phone with { "phone": "0712 345 678" } -> { data: { deliveryPhone: "254712345678" } }. POST /v1/storefront/<slug>/orders/lookup with { "orderIds": ["<id>", "<id>"] } -> { data: [ { orderId, orderStatus, totalCents, deliveryFeeCents, updatedAt } ] }.`
