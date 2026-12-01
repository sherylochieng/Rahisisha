**FILE: apps/api/tests/isolation/orderDelivery.cross-tenant.test.js**

## RELATED FILES

- [apps/api/tests/isolation/orderDelivery.cross-tenant.test.js](../../../tests/isolation/orderDelivery.cross-tenant.test.js) the file itself
- apps/api/docs/tests/isolation/orderDelivery.cross-tenant.test.md its guide
- [apps/api/src/controllers/orderDelivery.controller.js](../../../src/controllers/orderDelivery.controller.js) owner detail and fee (must stay inside one shop)
- [apps/api/src/controllers/orderTracking.controller.js](../../../src/controllers/orderTracking.controller.js) shopper delivery number and lookup (must stay inside one shop)
- [apps/api/tests/helpers/orderKit.js](../../../tests/helpers/orderKit.js) makeOrder builds shop A's order
- [apps/api/tests/orderDelivery.routes.test.js](../../../tests/orderDelivery.routes.test.js) the single-shop version of the owner tests
- [apps/api/tests/orderTracking.routes.test.js](../../../tests/orderTracking.routes.test.js) the single-shop version of the shopper tests

## WHY THIS FILE EXISTS

proves that one shop can never read, change or even list another shop's orders through the new delivery doors, even when it knows the other order's id.

## WHY IMPORTANT

orders hold customer names and phone numbers. A leak or a write across shops is the worst thing this product can do.

## DANGER

treat a failure as URGENT. Stop and fix before anything else is pushed.

## WHAT IT SOLVES

catches a query that forgot the shop lock, a lookup that returns orders from the wrong shop, and a write that reaches another shop's order.

## SYSTEM DESIGN PRINCIPLE

defence in depth. The database lock (RLS) and the controllers are tested together from the outside, with real ids from the other shop.

## HOW TO USE (worked example)

```js
npm test -- tests/isolation/orderDelivery.cross-tenant.test.js
```

## LINE BY LINE

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { pool } from '../../src/db/pool.js';
import { signupTestShop, readShopSlug } from '../helpers/categoryKit.js';
import { makeOrder, asShop } from '../helpers/orderKit.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
dotenv.config();
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
let a;
let b;
let slugA;
let slugB;
let orderA;
let phoneA;
```
WHAT THIS IS: two shops, A (owns the order) and B (a stranger who knows A's order id).

```js
beforeAll(async () => {
  a = await signupTestShop('OI A');
  b = await signupTestShop('OI B');
  slugA = await readShopSlug(a.tenantId);
  slugB = await readShopSlug(b.tenantId);
  const made = await makeOrder(a.tenantId);
  orderA = made.orderId;
  phoneA = made.customerPhone;
  await request(app).patch(`/v1/orders/${orderA}/delivery-fee`).set('Cookie', a.cookie).send({ deliveryFeeCents: 20000 });
  await request(app).patch(`/v1/storefront/${slugA}/orders/${orderA}/delivery-phone`).send({ phone: '0733000011' });
});
```
Give A's order a fee and a delivery number so there is something to leak.

```js
afterAll(async () => {
  await pool.end();
});
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
const readA = async () =>
  (await asShop(a.tenantId, 'SELECT delivery_fee_cents, delivery_phone, status FROM orders WHERE id = $1', [orderA])).rows[0];
```
WHAT THIS IS: reads A's order straight from the database as A, to prove a stranger's attempts changed nothing.

```js
describe('shop B cannot reach shop A\'s order', () => {
  test('1. B\'s owner cannot read A\'s order detail', async () => {
    const res = await request(app).get(`/v1/orders/${orderA}/detail`).set('Cookie', b.cookie);
    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toContain(phoneA);
  });
```
REAL LIFE: B's owner is logged in and guesses A's order id. They must get "not found", never A's customer.

```js
  test('2. B\'s owner cannot set A\'s delivery fee', async () => {
    const res = await request(app).patch(`/v1/orders/${orderA}/delivery-fee`).set('Cookie', b.cookie).send({ deliveryFeeCents: 1 });
    expect(res.status).toBe(404);
    expect((await readA()).delivery_fee_cents).toBe(20000);
  });
```
REAL LIFE: B's owner must not be able to quote or change a fee on A's order.

```js
  test('3. B\'s owner cannot change A\'s status', async () => {
    const res = await request(app).patch(`/v1/orders/${orderA}`).set('Cookie', b.cookie).send({ status: 'packed' });
    expect(res.status).toBe(404);
    expect((await readA()).status).toBe('paid');
  });
```
REAL LIFE: B's owner must not be able to move A's order along.

```js
  test('4. a shopper on shop B cannot set a delivery number on A\'s order', async () => {
    const res = await request(app).patch(`/v1/storefront/${slugB}/orders/${orderA}/delivery-phone`).send({ phone: '0799000000' });
    expect(res.status).toBe(404);
    expect((await readA()).delivery_phone).toBe('254733000011');
  });
```
REAL LIFE: a stranger on B's shop page types A's order id into the delivery-number door. A's number must not change.

```js
  test('5. B\'s receipt door does not answer for A\'s order', async () => {
    const res = await request(app).get(`/v1/storefront/${slugB}/orders/${orderA}`);
    expect(res.status).toBe(404);
  });
```
REAL LIFE: B's receipt door must not show A's receipt, number or fee.

```js
  test('6. B\'s lookup returns nothing for A\'s order id', async () => {
    const res = await request(app).post(`/v1/storefront/${slugB}/orders/lookup`).send({ orderIds: [orderA] });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });
```
REAL LIFE: the Orders button lookup on B's shop must come back empty for A's ids, never a list of someone else's orders.

```js
  test('7. A\'s own lookup does find the order, with the fee', async () => {
    const res = await request(app).post(`/v1/storefront/${slugA}/orders/lookup`).send({ orderIds: [orderA] });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ orderId: orderA, deliveryFeeCents: 20000 });
  });
});
```
REAL LIFE: the positive control. The same lookup on A's own shop does find the order (so test 6 is not passing by accident).

## IF YOU ONLY READ THIS PART

orders hold customer names and phone numbers. A leak or a write across shops is the worst thing this product can do.

Use it like this: `npm test -- tests/isolation/orderDelivery.cross-tenant.test.js`
