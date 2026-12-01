**FILE: apps/api/tests/orderTracking.routes.test.js**

## RELATED FILES

- [apps/api/tests/orderTracking.routes.test.js](../../tests/orderTracking.routes.test.js) the file itself
- apps/api/docs/tests/orderTracking.routes.test.md its guide
- [apps/api/src/controllers/orderTracking.controller.js](../../src/controllers/orderTracking.controller.js) the file under test (delivery number and lookup)
- [apps/api/src/controllers/checkout.controller.js](../../src/controllers/checkout.controller.js) the receipt answer that now carries the fee and the number
- [apps/api/src/routes/checkout.routes.js](../../src/routes/checkout.routes.js) wires the public URLs
- [apps/api/tests/helpers/orderKit.js](../../tests/helpers/orderKit.js) makeOrder builds orders in a known status
- [apps/api/tests/orderDelivery.routes.test.js](../../tests/orderDelivery.routes.test.js) the owner's side of the same orders

## WHY THIS FILE EXISTS

proves what a shopper can do with their own order after paying: leave a number for delivery, see the fee the owner agreed, and check the latest status of all their orders in one call.

## WHY IMPORTANT

this is what the receipt page and the Orders button show. If it breaks, shoppers see "Paid" forever, or the shop calls a wrong number.

## DANGER

treat a failure in tests 9 and 10 (what the lookup is allowed to return) as urgent; a leak there shows private data to strangers.

## WHAT IT SOLVES

catches a delivery number saved on an unpaid order, a number stored in the wrong shape, a lookup that returns too much, and a lookup that goes stale.

## SYSTEM DESIGN PRINCIPLE

test through the real public door (no login), with a real signed-up shop for the owner's side.

## HOW TO USE (worked example)

```js
npm test -- tests/orderTracking.routes.test.js
```

## LINE BY LINE

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop, readShopSlug } from './helpers/categoryKit.js';
import { makeOrder } from './helpers/orderKit.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
dotenv.config();
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
let shop;
let slug;
```
WHAT THIS IS: the shop (owner cookie, shop id) and its public address word, made once for the file.

```js
const savePhone = (id, body) =>
  request(app).patch(`/v1/storefront/${slug}/orders/${id}/delivery-phone`).send(body);
const receipt = (id) => request(app).get(`/v1/storefront/${slug}/orders/${id}`);
const lookup = (body) => request(app).post(`/v1/storefront/${slug}/orders/lookup`).send(body);
const ownerFee = (id, cents) =>
  request(app).patch(`/v1/orders/${id}/delivery-fee`).set('Cookie', shop.cookie).send({ deliveryFeeCents: cents });
const ownerStatus = (id, status) =>
  request(app).patch(`/v1/orders/${id}`).set('Cookie', shop.cookie).send({ status });
```
WHAT THIS IS: small wrappers so each test reads like a sentence. The shopper ones send no cookie at all.

```js
beforeAll(async () => {
  shop = await signupTestShop('OT Routes');
  slug = await readShopSlug(shop.tenantId);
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
describe('the delivery number: PATCH .../orders/:orderId/delivery-phone', () => {
  test('1. saves the number in the 2547XXXXXXXX shape', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    const res = await savePhone(orderId, { phone: '0712 345 678' });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ deliveryPhone: '254712345678' });
  });
```
REAL LIFE: the shopper writes 0712 345 678 for the rider; the shop must store one clean shape.

```js
  test('2. an empty number clears it', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    await savePhone(orderId, { phone: '0712345678' });
    const res = await savePhone(orderId, { phone: '' });
    expect(res.status).toBe(200);
    expect(res.body.data.deliveryPhone).toBeNull();
  });
```
REAL LIFE: the shopper changes their mind and removes the number.

```js
  test('3. a bad number is 400, names the box, and saves nothing', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    const res = await savePhone(orderId, { phone: '0612345678' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation');
    expect(res.body.error.details.phone).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toContain('0612345678');
    expect((await receipt(orderId)).body.data.deliveryPhone).toBeNull();
  });
```
REAL LIFE: a landline or a typo would send the shop calling a wrong person. The message must not echo the number.

```js
  test('4. works on packed and sent orders', async () => {
    for (const status of ['packed', 'sent']) {
      const { orderId } = await makeOrder(shop.tenantId, { status });
      expect((await savePhone(orderId, { phone: '0712345678' })).status).toBe(200);
    }
  });
```
REAL LIFE: a shopper can still leave or correct the number while the parcel is being packed or is on its way.

```js
  test('5. refuses unpaid, delivered and cancelled orders with 409', async () => {
    for (const status of ['created', 'delivered', 'cancelled']) {
      const { orderId } = await makeOrder(shop.tenantId, { status });
      const res = await savePhone(orderId, { phone: '0712345678' });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('order_not_open');
    }
  });
```
REAL LIFE: an unpaid, delivered or cancelled order has nothing left to deliver; nothing may be saved.

```js
  test('6. a bad or unknown id is 404', async () => {
    expect((await savePhone('not-a-uuid', { phone: '0712345678' })).status).toBe(404);
    expect((await savePhone('3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11', { phone: '0712345678' })).status).toBe(404);
  });
});
```
REAL LIFE: a mistyped link must be a plain "not found".

```js
describe('the receipt answer: GET .../orders/:orderId', () => {
  test('7. shows the delivery number the shopper saved', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    await savePhone(orderId, { phone: '0712345678' });
    const res = await receipt(orderId);
    expect(res.status).toBe(200);
    expect(res.body.data.deliveryPhone).toBe('254712345678');
  });
```
REAL LIFE: the shopper sees the number they gave on the receipt page after a refresh.

```js
  test('8. shows the fee the owner set and the current status', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    await ownerFee(orderId, 20000);
    await ownerStatus(orderId, 'packed');
    const d = (await receipt(orderId)).body.data;
    expect(d.deliveryFeeCents).toBe(20000);
    expect(d.orderStatus).toBe('packed');
  });
});
```
REAL LIFE: after the owner agrees a fee, the shopper must see it and the current step, or they will ask again.

```js
describe('the Orders button lookup: POST .../orders/lookup', () => {
  test('9. returns only the five status fields', async () => {
    const { orderId, customerPhone } = await makeOrder(shop.tenantId);
    await ownerFee(orderId, 20000);
    const res = await lookup({ orderIds: [orderId] });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(Object.keys(res.body.data[0]).sort()).toEqual(
      ['deliveryFeeCents', 'orderId', 'orderStatus', 'totalCents', 'updatedAt']);
    expect(res.body.data[0]).toMatchObject({ orderId, orderStatus: 'paid', deliveryFeeCents: 20000, totalCents: 300000 });
    expect(JSON.stringify(res.body)).not.toContain(customerPhone);
    expect(res.headers['cache-control']).toBe('no-store');
  });
```
REAL LIFE: the lookup is for the Orders page only. It must return the five status fields and nothing private (no customer, phone or items).

```js
  test('10. leaves out unknown ids and junk, and answers an empty list for nothing', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    const res = await lookup({ orderIds: [orderId, '3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11', 'hello', 7] });
    expect(res.status).toBe(200);
    expect(res.body.data.map((o) => o.orderId)).toEqual([orderId]);
    const none = await lookup({ orderIds: [] });
    expect(none.status).toBe(200);
    expect(none.body.data).toEqual([]);
  });
```
REAL LIFE: the phone remembers old ids; junk and unknown ids are simply left out, never an error and never a crash.

```js
  test('11. refuses more than 20 ids and a body that is not a list', async () => {
    const many = Array.from({ length: 21 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`);
    const tooMany = await lookup({ orderIds: many });
    expect(tooMany.status).toBe(400);
    expect(tooMany.body.error.details.orderIds).toEqual(expect.any(String));
    expect((await lookup({ orderIds: 'abc' })).status).toBe(400);
    expect((await lookup({})).status).toBe(400);
  });
```
REAL LIFE: one request must stay cheap, and a wrong body shape gets a clear message.

```js
  test('12. follows the owner: paid becomes packed becomes sent becomes delivered', async () => {
    const { orderId } = await makeOrder(shop.tenantId);
    for (const next of ['packed', 'sent', 'delivered']) {
      await ownerStatus(orderId, next);
      const res = await lookup({ orderIds: [orderId] });
      expect(res.body.data[0].orderStatus).toBe(next);
    }
  });
});
```
REAL LIFE: the whole point: when the owner marks the order packed, the shopper's next look shows Packed.

## IF YOU ONLY READ THIS PART

this is what the receipt page and the Orders button show. If it breaks, shoppers see "Paid" forever, or the shop calls a wrong number.

Use it like this: `npm test -- tests/orderTracking.routes.test.js`
