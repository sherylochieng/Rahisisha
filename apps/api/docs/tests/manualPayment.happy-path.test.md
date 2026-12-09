# **manualPayment.happy-path.test.js** (guide)


**FILE:** `apps/api/tests/manualPayment.happy-path.test.js`


## RELATED FILES
- [apps/api/tests/manualPayment.happy-path.test.js](../../tests/manualPayment.happy-path.test.js) (the code this guide explains)
- [apps/api/docs/tests/manualPayment.happy-path.test.md](manualPayment.happy-path.test.md): its own guide
- [apps/api/src/services/manualPayment.service.js](../../src/services/manualPayment.service.js): showPayTo, saidPaid, markPaidByOwner
- [apps/api/src/services/orderPayment.service.js](../../src/services/orderPayment.service.js): markOrderPaid (the one place an order becomes paid)
- [apps/api/src/controllers/checkout.controller.js](../../src/controllers/checkout.controller.js): the pay step and the said-paid doorway
- [apps/api/src/controllers/ownerPayment.controller.js](../../src/controllers/ownerPayment.controller.js): POST /v1/orders/:id/mark-paid
- [apps/api/src/controllers/paymentsList.controller.js](../../src/controllers/paymentsList.controller.js): GET /v1/payments
- apps/api/src/controllers/ownerOrders.controller.js, apps/api/src/utils/orderOwnerRules.js  the waiting count and list view
- [apps/api/tests/isolation/manualPayment.cross-tenant.test.js](../../tests/isolation/manualPayment.cross-tenant.test.js): the two-shop version

## WHY THIS FILE EXISTS
Proves the whole manual-payment story with a real database: a customer orders, sees the Pay to card, says "I have paid", the owner marks it paid, the stock is taken once, and the Payments page labels it "Confirmed by you".

## WHY IMPORTANT
This is how shops without M-Pesa keys get paid. A bug here means lost sales records or stock that never drops.

## DANGER
If the second-tap test is removed, a double tap could one day take stock twice or error out on the owner's phone.

## WHAT IT SOLVES
Real life: Wanjiru orders one dress from Zawadi, pays the till, taps "I have paid". Zawadi marks it paid with her M-Pesa code.

## SYSTEM DESIGN
Architecture: integration tests through supertest -> app.js -> controllers -> services -> Postgres (row-level security on). Layer: test.
Must never: skip the order's real checkout door. Scale: one shop, a few orders.

## SYSTEM DESIGN PRINCIPLE
Test the story in the order the people live it; one behaviour per test.

## RULES
Tests are numbered and depend on the ones above (one shop, one order story).

## WHY IT IS USED
npm test and CI.

## PRACTICAL EXAMPLE
POST /v1/orders/<id>/mark-paid { code: "QWE12ABCD3" } -> 200; a second POST -> 409

## DECISIONS
Real checkout and real stock rather than inserts, so the holds and the stock rule are exercised too.

## WHERE USED
npm test, CI.

## TRADEOFFS
Gain: realistic. Cost: slower than pure tests (about a second).

## HOW TO USE
node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/manualPayment.happy-path.test.js

## REUSE IN FUTURE PROJECTS
1. School fee tracker: invoice shown, parent says paid, bursar marks received. 2. Farm marketplace: same with a farmer's number. Rename routes and fields.

## WHEN SOMETHING GOES WRONG
Test 3 fails with 409 payments_not_set_up: the till was not saved in beforeAll. Test 6 fails with stock unchanged: markOrderPaid was bypassed. Test 10 fails: the COALESCE for old rows was removed.

## EXPLAINED PIECE BY PIECE
helpers, beforeAll (shop with a till and one dress), tests 1 to 14.

## How to use this when a test fails
Read the test name as a sentence, find its row, see who is hurt, and fix the most money-related one first.

| Test (read it as a sentence) | Who is hurt if it fails |
|---|---|
| 1. an order is created and is not yet waiting for payment | the basket becomes an order; no money, and NOT yet "waiting". |
| 2. the pay step shows the Pay to card with the till, amount and order number | Wanjiru taps Pay and sees where to send the money. |
| 3. the order is now waiting for payment (count, total and list view) | the owner sees one order under Waiting for payment, with its amount. |
| 4. opening the Pay to card again keeps the same waiting time | opening the card twice must not move the waiting time or double anything. |
| 5. "I have paid" leaves a note and does NOT mark the order paid | "I have paid" is only a note for the owner; the order is still not paid. |
| 6. Mark as paid moves the order to paid, takes the stock once and records who and the code | the owner checks her M-Pesa message and taps Mark as paid. |
| 7. a second Mark as paid is refused with 409 and the stock stays the same | a double tap must not take the stock twice or show an error crash. |
| 8. a marked-paid order is no longer waiting | once confirmed it leaves the waiting tray. |
| 9. an abandoned basket (never shown the Pay to card) is not waiting | a basket the customer walked away from must never clutter the waiting tray. |
| 10. Payments lists the manual payment and an old paid order read as M-Pesa | the owner's old sales (before this feature) must still show on Payments, as M-Pesa prompts. |
| 11. Payments filters by method and by who confirmed | the "Till" and "Confirmed by me" chips. |
| 12. an unknown Payments filter is a 400 | a made-up chip is a kind 400, never a 500. |
| 13. a bad M-Pesa code is a 400 and the order is not marked paid | a code like "paid ok" is not saved; the order stays unpaid. |
| 14. Mark as paid works without a code, and a made-up id is 404 | the owner may know the customer paid and skip the code. |
| 15. a shop with no keys and no pay details keeps the old "not set up" answer | a shop with no keys AND no till still gets the honest old answer, not a blank card. |

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop, readShopSlug } from './helpers/categoryKit.js';
import { asShop, makeOrder } from './helpers/orderKit.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
dotenv.config();
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
let cookie;
let t;
let slug;
let productId;
let variantId;
let orderId;
let n = 0;
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
const phone = () => `07${String(Date.now() + (n += 1)).slice(-8)}`;
```
**In plain words:** WHAT THIS IS: a fresh phone number for each shopper.

```js
const owner = (method, url, body) => request(app)[method](url).set('Cookie', cookie).send(body);
const buy = () => request(app).post(`/v1/storefront/${slug}/checkout`).send({ name: 'Wanjiru', phone: phone(), items: [{ productId, variantId, quantity: 1 }] });
const stockNow = async () => (await asShop(t, 'SELECT stock FROM product_variants WHERE id = $1', [variantId])).rows[0].stock;
```
**In plain words:** WHAT THIS IS: callers for the owner side and the shopper side, so tests read like sentences.

```js
beforeAll(async () => {
  const shop = await signupTestShop('ManualPay');
  cookie = shop.cookie;
  t = shop.tenantId;
  slug = await readShopSlug(t);
  await owner('put', '/v1/setup/payment', { method: 'manual', kind: 'till', number: '5123456' });
  const p = await owner('post', '/v1/products', { name: 'Ankara dress', priceCents: 250000, status: 'active' });
  productId = p.body.data.id;
  await owner('put', `/v1/products/${productId}/variants`, { option1Name: 'Size', variants: [{ option1Value: 'M', option2Value: null, stock: 5, priceCents: null }] });
  const pub = await request(app).get(`/v1/storefront/${slug}/products/${productId}`);
  variantId = pub.body.data.product.options.variants[0].id;
});
```
**In plain words:**   // The owner saves a till (no M-Pesa keys exist for this shop).   // One dress with named sizes and 5 in stock.

```js
describe('Paying a shop by hand (no M-Pesa keys)', () => {
  test('1. an order is created and is not yet waiting for payment', async () => {
    const res = await buy();
    expect(res.status).toBe(201);
    orderId = res.body.data.orderId;
    const ov = await owner('get', '/v1/orders/overview');
    expect(ov.body.data.waiting).toEqual({ count: 0, totalCents: 0 });
  });
```
**In plain words:**   // REAL LIFE: the basket becomes an order; no money, and NOT yet "waiting".

```js
  test('2. the pay step shows the Pay to card with the till, amount and order number', async () => {
    const res = await request(app).post(`/v1/storefront/${slug}/orders/${orderId}/pay`).send({});
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ mode: 'manual', payTo: { kind: 'till', number: '5123456', account: null }, amountCents: 250000 });
    expect(res.body.data.orderRef).toBe(`ORD-${orderId.replace(/-/g, '').slice(0, 8).toUpperCase()}`);
    expect(res.body.data.shopName).toMatch(/ManualPay/);
  });
```
**In plain words:**   // REAL LIFE: Wanjiru taps Pay and sees where to send the money.

```js
  test('3. the order is now waiting for payment (count, total and list view)', async () => {
    const ov = await owner('get', '/v1/orders/overview');
    expect(ov.body.data.waiting).toEqual({ count: 1, totalCents: 250000 });
    const list = await owner('get', '/v1/orders?view=waiting');
    expect(list.body.data.map((o) => o.id)).toEqual([orderId]);
    expect(list.body.data[0].awaiting_payment_at).not.toBeNull();
  });
```
**In plain words:**   // REAL LIFE: the owner sees one order under Waiting for payment, with its amount.

```js
  test('4. opening the Pay to card again keeps the same waiting time', async () => {
    const before = (await owner('get', '/v1/orders?view=waiting')).body.data[0].awaiting_payment_at;
    await request(app).post(`/v1/storefront/${slug}/orders/${orderId}/pay`).send({});
    const after = (await owner('get', '/v1/orders?view=waiting')).body.data[0].awaiting_payment_at;
    expect(after).toBe(before);
  });
```
**In plain words:**   // REAL LIFE: opening the card twice must not move the waiting time or double anything.

```js
  test('5. "I have paid" leaves a note and does NOT mark the order paid', async () => {
    const res = await request(app).post(`/v1/storefront/${slug}/orders/${orderId}/said-paid`).send({});
    expect(res.status).toBe(200);
    const o = (await owner('get', '/v1/orders?view=waiting')).body.data[0];
    expect(o.customer_said_paid_at).not.toBeNull();
    expect(o.status).toBe('created');
    expect(await stockNow()).toBe(5);
  });
```
**In plain words:**   // REAL LIFE: "I have paid" is only a note for the owner; the order is still not paid.

```js
  test('6. Mark as paid moves the order to paid, takes the stock once and records who and the code', async () => {
    const res = await owner('post', `/v1/orders/${orderId}/mark-paid`, { code: ' qwe12abcd3 ' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('paid');
    expect(await stockNow()).toBe(4);
    const row = (await asShop(t, 'SELECT status, paid_method, paid_confirmed_by, paid_marked_by, paid_marked_at, mpesa_code FROM orders WHERE id = $1', [orderId])).rows[0];
    expect(row).toMatchObject({ status: 'paid', paid_method: 'till', paid_confirmed_by: 'owner', mpesa_code: 'QWE12ABCD3' });
    expect(row.paid_marked_by).not.toBeNull();
    expect(row.paid_marked_at).not.toBeNull();
  });
```
**In plain words:**   // REAL LIFE: the owner checks her M-Pesa message and taps Mark as paid.

```js
  test('7. a second Mark as paid is refused with 409 and the stock stays the same', async () => {
    const res = await owner('post', `/v1/orders/${orderId}/mark-paid`, {});
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('not_payable');
    expect(await stockNow()).toBe(4);
  });
```
**In plain words:**   // REAL LIFE: a double tap must not take the stock twice or show an error crash.

```js
  test('8. a marked-paid order is no longer waiting', async () => {
    expect((await owner('get', '/v1/orders/overview')).body.data.waiting.count).toBe(0);
  });
```
**In plain words:**   // REAL LIFE: once confirmed it leaves the waiting tray.

```js
  test('9. an abandoned basket (never shown the Pay to card) is not waiting', async () => {
    const res = await buy();
    expect(res.status).toBe(201);
    const ov = await owner('get', '/v1/orders/overview');
    expect(ov.body.data.waiting.count).toBe(0);
  });
```
**In plain words:**   // REAL LIFE: a basket the customer walked away from must never clutter the waiting tray.

```js
  test('10. Payments lists the manual payment and an old paid order read as M-Pesa', async () => {
    await makeOrder(t, { status: 'paid', name: 'Old Customer' });
    const res = await owner('get', '/v1/payments');
    expect(res.status).toBe(200);
    expect(res.body.totals.count).toBe(2);
    const manual = res.body.data.find((p) => p.orderId === orderId);
    expect(manual).toMatchObject({ method: 'till', confirmedBy: 'owner', code: 'QWE12ABCD3', amountCents: 250000 });
    const old = res.body.data.find((p) => p.customerName === 'Old Customer');
    expect(old).toMatchObject({ method: 'stk', confirmedBy: 'mpesa' });
  });
```
**In plain words:**   // REAL LIFE: the owner's old sales (before this feature) must still show on Payments, as M-Pesa prompts.

```js
  test('11. Payments filters by method and by who confirmed', async () => {
    const till = await owner('get', '/v1/payments?method=till');
    expect(till.body.data.map((p) => p.orderId)).toEqual([orderId]);
    expect(till.body.totals).toEqual({ count: 1, totalCents: 250000 });
    const stk = await owner('get', '/v1/payments?method=stk');
    expect(stk.body.data.every((p) => p.method === 'stk')).toBe(true);
    const mine = await owner('get', '/v1/payments?confirmedBy=owner');
    expect(mine.body.data).toHaveLength(1);
  });
```
**In plain words:**   // REAL LIFE: the "Till" and "Confirmed by me" chips.

```js
  test('12. an unknown Payments filter is a 400', async () => {
    expect((await owner('get', '/v1/payments?method=cash')).status).toBe(400);
  });
```
**In plain words:**   // REAL LIFE: a made-up chip is a kind 400, never a 500.

```js
  test('13. a bad M-Pesa code is a 400 and the order is not marked paid', async () => {
    const o = await buy();
    const id = o.body.data.orderId;
    const bad = await owner('post', `/v1/orders/${id}/mark-paid`, { code: 'paid ok' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details.code).toBeDefined();
    const row = (await asShop(t, 'SELECT status FROM orders WHERE id = $1', [id])).rows[0];
    expect(row.status).toBe('created');
  });
```
**In plain words:**   // REAL LIFE: a code like "paid ok" is not saved; the order stays unpaid.

```js
  test('14. Mark as paid works without a code, and a made-up id is 404', async () => {
    const o = await buy();
    const ok = await owner('post', `/v1/orders/${o.body.data.orderId}/mark-paid`, {});
    expect(ok.status).toBe(200);
    expect((await owner('post', '/v1/orders/not-a-uuid/mark-paid', {})).status).toBe(404);
    expect((await owner('post', '/v1/orders/00000000-0000-4000-8000-000000000000/mark-paid', {})).status).toBe(404);
  });
```
**In plain words:**   // REAL LIFE: the owner may know the customer paid and skip the code.

```js
  test('15. a shop with no keys and no pay details keeps the old "not set up" answer', async () => {
    const other = await signupTestShop('NoPay');
    const oSlug = await readShopSlug(other.tenantId);
    const post = (path, body) => request(app).post(path).set('Cookie', other.cookie).send(body);
    const p = await post('/v1/products', { name: 'Skirt', priceCents: 100000, status: 'active' });
    const pid = p.body.data.id;
    await request(app).put(`/v1/products/${pid}/variants`).set('Cookie', other.cookie)
      .send({ option1Name: 'Size', variants: [{ option1Value: 'M', option2Value: null, stock: 2, priceCents: null }] });
    const pub = await request(app).get(`/v1/storefront/${oSlug}/products/${pid}`);
    const vid = pub.body.data.product.options.variants[0].id;
    const order = await request(app).post(`/v1/storefront/${oSlug}/checkout`).send({ name: 'A', phone: phone(), items: [{ productId: pid, variantId: vid, quantity: 1 }] });
    const pay = await request(app).post(`/v1/storefront/${oSlug}/orders/${order.body.data.orderId}/pay`).send({});
    expect(pay.status).toBe(409);
    expect(pay.body.error.code).toBe('payments_not_set_up');
  });
});
```
**In plain words:**   // REAL LIFE: a shop with no keys AND no till still gets the honest old answer, not a blank card.


## If you only read this part
- **What it is:** Proves the whole manual-payment story with a real database: a customer orders, sees the Pay to card, says "I have paid", the owner marks it paid, the stock is taken once, and the Payments page labels it "Confirmed by you".
- **What breaks without it:** This is how shops without M-Pesa keys get paid. A bug here means lost sales records or stock that never drops.
- **Danger:** If the second-tap test is removed, a double tap could one day take stock twice or error out on the owner's phone.
- **Rules:** Tests are numbered and depend on the ones above (one shop, one order story).
- **If something goes wrong:** Test 3 fails with 409 payments_not_set_up: the till was not saved in beforeAll. Test 6 fails with stock unchanged: markOrderPaid was bypassed. Test 10 fails: the COALESCE for old rows was removed.

## Week 31 Day 3 additions (How customers buy)

Test 16 added: 'the order detail returns the payment facts'. REAL LIFE: if the detail lacked these facts, the owner's panel could not show Mark as paid or who confirmed a payment. When it fails, read apps/api/src/controllers/orderDelivery.controller.js first.

## Week 31 Day 3 follow-up (the saved till wins over M-Pesa keys)

Test 17 added: a shop with BOTH M-Pesa keys and a saved till shows the Pay to card (mode manual), not an M-Pesa prompt. REAL LIFE: an owner who typed a till on purpose must not have customers pushed to an automatic prompt she did not choose. When it fails, read the condition in payCheckoutOrder (checkout.controller.js) and hasManualPay in buying.service.js.

## Week 31 Day 4 update (added, nothing above was removed)

Test 18 was added. REAL LIFE: the checkout page words its button from `handPay`. A shop with M-Pesa keys and no saved till must answer `false` (keeps "Pay with M-Pesa"); after the owner saves a till it must answer `true`, and the till number must never appear in the public answer.
