# **manualPayment.cross-tenant.test.js** (guide)


**FILE:** `apps/api/tests/isolation/manualPayment.cross-tenant.test.js`


## RELATED FILES
- [apps/api/tests/isolation/manualPayment.cross-tenant.test.js](../../../tests/isolation/manualPayment.cross-tenant.test.js) (the code this guide explains)
- [apps/api/docs/tests/isolation/manualPayment.cross-tenant.test.md](manualPayment.cross-tenant.test.md): its own guide
- apps/api/tests/manualPayment.happy-path.test.js, apps/api/tests/buying.happy-path.test.js  the one-shop stories
- apps/api/src/services/manualPayment.service.js, buying.service.js  the code whose shop-lock is proven here
- apps/api/src/controllers/ownerPayment.controller.js, paymentsList.controller.js, buying.controller.js  the doors
- [sql/SCHEMA.sql](../../../../../sql/SCHEMA.sql): the row-level security on orders and brand_profiles that makes this possible

## WHY THIS FILE EXISTS
Proves that one shop can never mark another shop's order paid, read its payments, its waiting count, its till number, or change its settings.

## WHY IMPORTANT
These are money records. A leak between shops is the worst bug a multi-shop platform can have.

## DANGER
If one of these fails, treat it as urgent: a shop could confirm payments it never received, or learn a competitor's till.

## WHAT IT SOLVES
Real life: Shop B's owner guesses the id of Shop A's order and calls Mark as paid. The answer must be 404 and Shop A's order must still be unpaid.

## SYSTEM DESIGN
Architecture: integration tests with two real shops, two logins, one database with row-level security. Layer: test.
Must never: use an admin connection to read results (we read through each shop's own lock). Scale: two shops.

## SYSTEM DESIGN PRINCIPLE
Defence in depth: the API is asked the wrong way on purpose, the database lock must still hold.

## RULES
Shop A builds an order waiting for payment; Shop B tries every door.

## WHY IT IS USED
npm run test:isolation and CI.

## PRACTICAL EXAMPLE
B: POST /v1/orders/<A's id>/mark-paid -> 404; A: the order is still 'created'.

## DECISIONS
A's state is verified through A's own lock after every attack, so "404 but changed anyway" would be caught.

## WHERE USED
npm run test:isolation, CI.

## TRADEOFFS
Gain: strong proof. Cost: builds two shops (about a second).

## HOW TO USE
node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/manualPayment.cross-tenant.test.js

## REUSE IN FUTURE PROJECTS
1. School fee tracker: another school must not mark a fee received. 2. Farm marketplace: another farmer must not confirm a payment. Keep the pattern: build A, attack from B, check A.

## WHEN SOMETHING GOES WRONG
A 200 where 404 is expected means a query lost its row-level lock (a pool connection used without withTenant). Look at the controller named in the test.

## EXPLAINED PIECE BY PIECE
beforeAll builds shop A (till, one order waiting) and shop B; then five attacks.

## How to use this when a test fails
Read the test name as a sentence, find its row, see who is hurt, and fix the most money-related one first.

| Test (read it as a sentence) | Who is hurt if it fails |
|---|---|
| 1. Shop B cannot mark Shop A\ | B guesses A's order id and tries to confirm a payment A never got. |
| 2. Shop B\ | B must not see A's waiting orders, only its own (none). |
| 3. Shop B\ | after A is paid, B's Payments page must stay empty. |
| 4. each shop reads and saves only its own buying settings | B's settings are B's; reading or saving must not touch A's till. |
| 5. the public answer never shows pay details, for either shop | the shop window of A must never show B's details, nor a till to strangers. |
| 6. a shopper cannot use Shop A\ | Wanjiru's order id used on Shop B's shop window must answer 404, not act on A's order. |

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop, readShopSlug } from '../helpers/categoryKit.js';
import { asShop } from '../helpers/orderKit.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
dotenv.config();
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
let a;
let b;
let slugA;
let slugB;
let orderA;
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
beforeAll(async () => {
  a = await signupTestShop('IsoPayA');
  b = await signupTestShop('IsoPayB');
  slugA = await readShopSlug(a.tenantId);
  slugB = await readShopSlug(b.tenantId);
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
  const as = (shop, method, url, body) => request(app)[method](url).set('Cookie', shop.cookie).send(body);
  await as(a, 'put', '/v1/setup/payment', { method: 'manual', kind: 'till', number: '5123456' });
  await as(b, 'put', '/v1/setup/payment', { method: 'manual', kind: 'paybill', number: '888000', account: 'BSHOP' });
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
  const p = await as(a, 'post', '/v1/products', { name: 'Dress', priceCents: 250000, status: 'active' });
  const pid = p.body.data.id;
  await as(a, 'put', `/v1/products/${pid}/variants`, { option1Name: 'Size', variants: [{ option1Value: 'M', option2Value: null, stock: 3, priceCents: null }] });
  const pub = await request(app).get(`/v1/storefront/${slugA}/products/${pid}`);
  const vid = pub.body.data.product.options.variants[0].id;
  const o = await request(app).post(`/v1/storefront/${slugA}/checkout`).send({ name: 'Wanjiru', phone: '0711222333', items: [{ productId: pid, variantId: vid, quantity: 1 }] });
  orderA = o.body.data.orderId;
  await request(app).post(`/v1/storefront/${slugA}/orders/${orderA}/pay`).send({});
});
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
const orderAStatus = async () => (await asShop(a.tenantId, 'SELECT status, paid_confirmed_by FROM orders WHERE id = $1', [orderA])).rows[0];
```
**In plain words:** WHAT THIS IS: reads Shop A's order through A's own lock.

```js
describe('manual payment isolation (two shops)', () => {
  test('1. Shop B cannot mark Shop A\'s order paid (404) and it stays unpaid', async () => {
    const res = await request(app).post(`/v1/orders/${orderA}/mark-paid`).set('Cookie', b.cookie).send({});
    expect(res.status).toBe(404);
    expect(await orderAStatus()).toEqual({ status: 'created', paid_confirmed_by: null });
  });
```
**In plain words:**   // REAL LIFE: B guesses A's order id and tries to confirm a payment A never got.

```js
  test('2. Shop B\'s overview and waiting list do not include Shop A\'s order', async () => {
    const ov = await request(app).get('/v1/orders/overview').set('Cookie', b.cookie);
    expect(ov.body.data.waiting).toEqual({ count: 0, totalCents: 0 });
    const list = await request(app).get('/v1/orders?view=waiting').set('Cookie', b.cookie);
    expect(list.body.data).toEqual([]);
  });
```
**In plain words:**   // REAL LIFE: B must not see A's waiting orders, only its own (none).

```js
  test('3. Shop B\'s Payments list never shows Shop A\'s paid orders', async () => {
    const ok = await request(app).post(`/v1/orders/${orderA}/mark-paid`).set('Cookie', a.cookie).send({ code: 'QWE12ABCD3' });
    expect(ok.status).toBe(200);
    const mine = await request(app).get('/v1/payments').set('Cookie', a.cookie);
    expect(mine.body.totals.count).toBe(1);
    const theirs = await request(app).get('/v1/payments').set('Cookie', b.cookie);
    expect(theirs.body.data).toEqual([]);
    expect(theirs.body.totals).toEqual({ count: 0, totalCents: 0 });
  });
```
**In plain words:**   // REAL LIFE: after A is paid, B's Payments page must stay empty.

```js
  test('4. each shop reads and saves only its own buying settings', async () => {
    const ra = await request(app).get('/v1/buying').set('Cookie', a.cookie);
    const rb = await request(app).get('/v1/buying').set('Cookie', b.cookie);
    expect(ra.body.data.pay.number).toBe('5123456');
    expect(rb.body.data.pay).toMatchObject({ kind: 'paybill', number: '888000', account: 'BSHOP' });
    await request(app).put('/v1/buying').set('Cookie', b.cookie).send({ checkout: true, inquiry: false, call: false, pay: { kind: 'till', number: '7654321' } });
    expect((await request(app).get('/v1/buying').set('Cookie', a.cookie)).body.data.pay.number).toBe('5123456');
  });
```
**In plain words:**   // REAL LIFE: B's settings are B's; reading or saving must not touch A's till.

```js
  test('5. the public answer never shows pay details, for either shop', async () => {
    const pa = await request(app).get(`/v1/storefront/${slugA}/buying`);
    const pb = await request(app).get(`/v1/storefront/${slugB}/buying`);
    for (const body of [JSON.stringify(pa.body), JSON.stringify(pb.body)]) {
      expect(body).not.toMatch(/5123456|7654321|888000/);
    }
  });
```
**In plain words:**   // REAL LIFE: the shop window of A must never show B's details, nor a till to strangers.

```js
  test('6. a shopper cannot use Shop A\'s order id through Shop B\'s shop link', async () => {
    const pay = await request(app).post(`/v1/storefront/${slugB}/orders/${orderA}/pay`).send({});
    expect(pay.status).toBe(404);
    const said = await request(app).post(`/v1/storefront/${slugB}/orders/${orderA}/said-paid`).send({});
    expect(said.status).toBe(404);
  });
});
```
**In plain words:**   // REAL LIFE: Wanjiru's order id used on Shop B's shop window must answer 404, not act on A's order.


## If you only read this part
- **What it is:** Proves that one shop can never mark another shop's order paid, read its payments, its waiting count, its till number, or change its settings.
- **What breaks without it:** These are money records. A leak between shops is the worst bug a multi-shop platform can have.
- **Danger:** If one of these fails, treat it as urgent: a shop could confirm payments it never received, or learn a competitor's till.
- **Rules:** Shop A builds an order waiting for payment; Shop B tries every door.
- **If something goes wrong:** A 200 where 404 is expected means a query lost its row-level lock (a pool connection used without withTenant). Look at the controller named in the test.
