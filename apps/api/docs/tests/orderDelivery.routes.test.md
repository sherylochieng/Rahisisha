**FILE: apps/api/tests/orderDelivery.routes.test.js**

## RELATED FILES

- [apps/api/tests/orderDelivery.routes.test.js](../../tests/orderDelivery.routes.test.js) the file itself
- apps/api/docs/tests/orderDelivery.routes.test.md its guide
- [apps/api/src/controllers/orderDelivery.controller.js](../../src/controllers/orderDelivery.controller.js) the file under test (detail and delivery fee)
- [apps/api/src/controllers/orders.controller.js](../../src/controllers/orders.controller.js) the status rules, including the new packed -> delivered
- [apps/api/src/routes/orders.routes.js](../../src/routes/orders.routes.js) wires the URLs
- [apps/api/tests/helpers/orderKit.js](../../tests/helpers/orderKit.js) makeOrder builds orders in a known status
- [apps/api/tests/orderTracking.routes.test.js](../../tests/orderTracking.routes.test.js) the shopper's side of the same orders

## WHY THIS FILE EXISTS

proves what the shop owner can do on one order: read it, set or clear the delivery fee, and move it through Packed, Sent and Delivered (or straight to Delivered for a customer who collects).

## WHY IMPORTANT

this is the owner's whole delivery workflow. If it breaks, shoppers wait for orders the owner cannot update, or fees are quoted on the wrong orders.

## DANGER

treat a failure in tests 1 to 3 (what the owner sees) as urgent; a wrong customer number sends the owner to call the wrong person.

## WHAT IT SOLVES

catches a fee saved on an unpaid or delivered order, a negative or decimal fee, a lost fee after a status change, and a status shortcut that skips packing.

## SYSTEM DESIGN PRINCIPLE

test through the real HTTP door with a real signed-up shop, so login, the shop lock and the controller are all exercised together.

## HOW TO USE (worked example)

```js
npm test -- tests/orderDelivery.routes.test.js
```

## LINE BY LINE

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { makeOrder } from './helpers/orderKit.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
dotenv.config();
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
let shop;
```
WHAT THIS IS: the owner's login cookie and shop id, made once for the whole file.

```js
const detail = (id) => request(app).get(`/v1/orders/${id}/detail`).set('Cookie', shop.cookie);
const setFee = (id, body) =>
  request(app).patch(`/v1/orders/${id}/delivery-fee`).set('Cookie', shop.cookie).send(body);
const setStatus = (id, status) =>
  request(app).patch(`/v1/orders/${id}`).set('Cookie', shop.cookie).send({ status });
```
WHAT THIS IS: small wrappers so each test reads like a sentence.

```js
beforeAll(async () => {
  shop = await signupTestShop('OD Routes');
});
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
afterAll(async () => {
  await pool.end();
});
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
describe('the owner order screen: GET /v1/orders/:id/detail', () => {
  test('1. returns the customer, items, total, receipt and empty delivery fields', async () => {
    const { orderId, customerPhone, receipt } = await makeOrder(shop.tenantId, {
      items: [{ name: 'Maxi dress', price: 150000, qty: 2 }, { name: 'Scarf', price: 50000, qty: 1 }],
    });
    const res = await detail(orderId);
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.orderId).toBe(orderId);
    expect(d.status).toBe('paid');
    expect(d.totalCents).toBe(350000);
    expect(d.customer).toEqual({ name: 'Wanjiru', phone: customerPhone });
    expect(d.items).toEqual([
      { name: 'Maxi dress', variantLabel: null, quantity: 2, unitPriceCents: 150000 },
      { name: 'Scarf', variantLabel: null, quantity: 1, unitPriceCents: 50000 },
    ]);
    expect(d.mpesaReceipt).toBe(receipt);
    expect(d.deliveryFeeCents).toBeNull();
    expect(d.deliveryPhone).toBeNull();
    expect(res.headers['cache-control']).toBe('no-store');
  });
```
REAL LIFE: the shopkeeper opens an order. If the customer, items or receipt were missing they could not contact or match the payment.

```js
  test('2. an unpaid order shows no M-Pesa receipt', async () => {
    const { orderId } = await makeOrder(shop.tenantId, { status: 'created' });
    const res = await detail(orderId);
    expect(res.status).toBe(200);
    expect(res.body.data.mpesaReceipt).toBeNull();
  });
```
REAL LIFE: an unpaid order has no M-Pesa receipt; the screen must say so honestly instead of showing a made-up code.

```js
  test('3. a bad id and an unknown id are the same plain 404', async () => {
    expect((await detail('not-a-uuid')).status).toBe(404);
    expect((await detail('3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11')).status).toBe(404);
  });
```
REAL LIFE: a mistyped link must give a plain "not found", never a crash or someone else's order.

```js
  test('4. refuses a request with no login', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    const res = await request(app).get(`/v1/orders/${orderId}/detail`);
    expect(res.status).toBe(401);
  });
});
```
REAL LIFE: only a logged-in owner may read customers' phone numbers.

```js
describe('the delivery fee: PATCH /v1/orders/:id/delivery-fee', () => {
  test('5. saves a fee on a paid order and shows it on the detail', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    const res = await setFee(orderId, { deliveryFeeCents: 20000 });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ deliveryFeeCents: 20000 });
    expect((await detail(orderId)).body.data.deliveryFeeCents).toBe(20000);
  });
```
REAL LIFE: after the phone call the owner writes "200 shillings" and the shopper later sees it.

```js
  test('6. null clears the fee', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    await setFee(orderId, { deliveryFeeCents: 20000 });
    const res = await setFee(orderId, { deliveryFeeCents: null });
    expect(res.status).toBe(200);
    expect(res.body.data.deliveryFeeCents).toBeNull();
  });
```
REAL LIFE: the owner typed the wrong amount and wants it gone.

```js
  test('7. works on packed and sent orders', async () => {
    for (const status of ['packed', 'sent']) {
      const { orderId } = await makeOrder(shop.tenantId, { status });
      expect((await setFee(orderId, { deliveryFeeCents: 15000 })).status).toBe(200);
    }
  });
```
REAL LIFE: a fee can change while the order is packed or sent (the rider's route turned out longer).

```js
  test('8. refuses unpaid, delivered and cancelled orders with 409 and saves nothing', async () => {
    for (const status of ['created', 'delivered', 'cancelled']) {
      const { orderId } = await makeOrder(shop.tenantId, { status });
      const res = await setFee(orderId, { deliveryFeeCents: 20000 });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('order_not_open');
      expect((await detail(orderId)).body.data.deliveryFeeCents).toBeNull();
    }
  });
```
REAL LIFE: you do not quote delivery on an unpaid order, on one already delivered, or on a cancelled one. Nothing may be saved.

```js
  test('9. refuses a bad fee with 400 and names the box', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    for (const bad of [{ deliveryFeeCents: -5 }, { deliveryFeeCents: 20.5 }, { deliveryFeeCents: '200' }, {}]) {
      const res = await setFee(orderId, bad);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('validation');
      expect(res.body.error.details.deliveryFeeCents).toEqual(expect.any(String));
    }
  });
```
REAL LIFE: a negative, decimal, text or missing fee is a typing mistake; the answer names the box so the web can show it.

```js
  test('10. a bad or unknown id is 404', async () => {
    expect((await setFee('not-a-uuid', { deliveryFeeCents: 100 })).status).toBe(404);
    expect((await setFee('3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11', { deliveryFeeCents: 100 })).status).toBe(404);
  });
});
```
REAL LIFE: a mistyped id must be a plain 404, even when the body is fine.

```js
describe('the status steps: PATCH /v1/orders/:id', () => {
  test('11. paid -> packed -> sent -> delivered works step by step', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    for (const next of ['packed', 'sent', 'delivered']) {
      const res = await setStatus(orderId, next);
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(next);
    }
  });
```
REAL LIFE: the normal parcel path: paid, packed, sent, delivered. Each button press moves one step.

```js
  test('12. packed -> delivered works for a customer who collects', async () => {
    const { orderId } = await makeOrder(shop.tenantId, { status: 'packed' });
    const res = await setStatus(orderId, 'delivered');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('delivered');
  });
```
REAL LIFE: a customer who collects from the shop: the owner packs it, the customer takes it. Nothing is "sent".

```js
  test('13. paid -> delivered is still refused with 409', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    const res = await setStatus(orderId, 'delivered');
    expect(res.status).toBe(409);
  });
```
REAL LIFE: skipping the packing step would let an owner mark goods delivered that were never prepared.

```js
  test('14. the delivery fee survives a status change', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    await setFee(orderId, { deliveryFeeCents: 20000 });
    await setStatus(orderId, 'packed');
    expect((await detail(orderId)).body.data.deliveryFeeCents).toBe(20000);
  });
});
```
REAL LIFE: the agreed fee must still be on the order after the owner moves it to the next step.

## IF YOU ONLY READ THIS PART

this is the owner's whole delivery workflow. If it breaks, shoppers wait for orders the owner cannot update, or fees are quoted on the wrong orders.

Use it like this: `npm test -- tests/orderDelivery.routes.test.js`
