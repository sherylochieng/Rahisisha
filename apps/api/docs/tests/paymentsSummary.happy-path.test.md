# paymentsSummary.happy-path.test.js

**FILE: apps/api/tests/paymentsSummary.happy-path.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/paymentsSummary.happy-path.test.js](../../tests/paymentsSummary.happy-path.test.js) : the code itself.
- [apps/api/docs/tests/paymentsSummary.happy-path.test.md](paymentsSummary.happy-path.test.md) : its own guide
- [apps/api/src/services/paymentsSummary.service.js](../../src/services/paymentsSummary.service.js) : the code under test
- [apps/api/src/controllers/paymentsSummary.controller.js](../../src/controllers/paymentsSummary.controller.js) : GET /v1/payments/summary
- [apps/api/src/controllers/dashboard.controller.js](../../src/controllers/dashboard.controller.js) : returns receivedWeek and hasWallet from the same service
- [apps/api/src/controllers/paymentsList.controller.js](../../src/controllers/paymentsList.controller.js) : returns customerPhone and items for the WhatsApp receipt
- [apps/api/tests/helpers/categoryKit.js](../../tests/helpers/categoryKit.js) : apps/api/tests/helpers/orderKit.js  signupTestShop, makeOrder, asShop

## WHY THIS FILE EXISTS

The Payments cards and the Overview tile tell an owner where customers pay, what waits for them and what they earned. These tests prove each number.

## WHY IMPORTANT

A wrong "received" number or another shop's till on the card is the kind of bug an owner stops trusting the whole app for.

## DANGER

If the isolation test (8) is removed, a change could show one shop another shop's till or earnings. If test 5 is removed, cancelled or old
  orders could be counted as money received.

## WHAT IT SOLVES

Real life: Amina saves paybill 123456, two customers say they paid, and she earned KES 12,300 this week. The cards must say exactly that.

## SYSTEM DESIGN PRINCIPLE

Test through the public door; one behaviour per test; helpers build data straight in the database so each test stays short.

## SYSTEM DESIGN

Layer: test (through the real HTTP routes with supertest, a real Postgres with RLS). Two shops appear in test 8 to prove isolation.

## RULES

1. Numbered tests, each with a REAL LIFE line. 2. A fresh shop per group so state never leaks. 3. Dates are set with SQL, never by waiting.

## WHY IT IS USED

Run by CI and by you before every push, so a change to orders, buying or the dashboard cannot silently break the Payments cards or the Overview tile.

## PRACTICAL EXAMPLE

Test 5: three paid-style orders are created (one old, one cancelled) and the received card must equal only the two recent paid ones: KES 8,000 from 2 orders.

## DECISIONS

Dates are moved with SQL (UPDATE ... interval '10 days') instead of waiting or faking the clock, because it is exact and fast.
  Two real shops in one file prove isolation through the real routes, not by reading the service directly.

## WHERE USED

Run with the other API suites (npm test in apps/api); the isolation idea mirrors apps/api/tests/isolation.

## TRADEOFFS

Gain: every number and the login door are pinned. Cost: it builds real shops in Postgres, so it needs the test database running (service postgresql start, then the reset script).

## HOW TO USE

cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/paymentsSummary.happy-path.test.js --runInBand

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find its REAL LIFE line, see who is hurt. 1-3 pay-to card wrong (owner sends customers to the wrong place),
  4 waiting wrong, 5 received wrong (owner misjudges earnings), 6 wallet tile wrong, 7 dashboard disagrees, 8 privacy, 9 login, 10 receipt data.

## REUSE IN FUTURE PROJECTS

1. Salon app: same file shape for a bookings summary. 2. School fee app: for a fees summary. Copy, rename the tables, keep the isolation test.

## WHEN SOMETHING GOES WRONG

Every test fails with 500 or signup errors -> the test database is stopped or empty: start Postgres and rebuild it with the reset script. Only test 5 fails -> check the 7-day window and PAID_ORDER_SQL.
  Test 8 fails -> STOP and fix first: one shop is seeing another shop's data.

## EXPLAINED PIECE BY PIECE

as/summary/savePay are small helpers. Tests 1-3 check the pay-to card, 4 waiting, 5 received, 6 wallet, 7 the dashboard agrees, 8 isolation, 9 login, 10 receipt data.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { asShop, makeOrder } from './helpers/orderKit.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
dotenv.config();
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const as = (shop, method, url, body) => request(app)[method](url).set('Cookie', shop.cookie).send(body);
// WHAT THIS IS: the summary answer for a shop.
const summary = async (shop) => (await as(shop, 'get', '/v1/payments/summary')).body.data;
// WHAT THIS IS: saves how customers pay through the normal owner route.
const savePay = (shop, pay) => as(shop, 'put', '/v1/buying', { checkout: true, inquiry: false, call: false, pay });
```

WHAT THIS IS: sends a request as one shop's owner (cookie) and returns the response.

```js
let shop;
let other;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
beforeAll(async () => {
  shop = await signupTestShop('PaySummary');
  other = await signupTestShop('PaySummaryOther');
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('Payments summary', () => {
  // REAL LIFE: a brand new owner opens Payments before setting anything. The card must say "not set yet", not crash or show zeros as money.
  test('1. a new shop has nothing set, nothing waiting and nothing received', async () => {
    const s = await summary(shop);
    expect(s.payTo.state).toBe('none');
    expect(s.waiting).toEqual({ count: 0, totalCents: 0 });
    expect(s.received).toEqual({ cents: 0, orders: 0 });
    expect(s.hasWallet).toBe(false);
  });

  // REAL LIFE: the card must show what the owner saved, so customers and the owner always see the same place to pay.
  test('2. the pay-to card follows a till, a paybill and a phone number', async () => {
    expect((await savePay(shop, { kind: 'till', number: '5123456' })).status).toBe(200);
    expect((await summary(shop)).payTo).toEqual({ state: 'till', number: '5123456', account: null });
    expect((await savePay(shop, { kind: 'paybill', number: '123456', account: 'Zawadi' })).status).toBe(200);
    expect((await summary(shop)).payTo).toEqual({ state: 'paybill', number: '123456', account: 'Zawadi' });
    expect((await savePay(shop, { kind: 'send', number: '0712345678' })).status).toBe(200);
    const s = await summary(shop);
    expect(s.payTo.state).toBe('send');
    expect(s.payTo.number).toMatch(/712345678$/);
  });

  // REAL LIFE: mama mboga sells by phone only. There is nothing to pay to online, so the card must not show a stale till.
  test('3. Order now off shows chat; automatic keys alone show auto; a saved till beats keys', async () => {
    const auto = await signupTestShop('PayKeys');
    await asShop(auto.tenantId,
      `INSERT INTO daraja_configs (tenant_id, env, consumer_key_encrypted, consumer_secret_encrypted, shortcode, passkey_encrypted, callback_url)
       VALUES ($1, 'sandbox', 'x', 'x', '174379', 'x', 'https://example.com/cb')`, [auto.tenantId]);
    expect((await summary(auto)).payTo).toEqual({ state: 'auto' });
    await savePay(auto, { kind: 'till', number: '5123456' });
    expect((await summary(auto)).payTo.state).toBe('till');
    // Order now off: the same setup route the checklist uses for "pay on WhatsApp".
    await as(auto, 'put', '/v1/setup/payment', { method: 'whatsapp' });
    expect((await summary(auto)).payTo).toEqual({ state: 'chat' });
  });

  // REAL LIFE: "waiting for you to confirm" must count only orders whose customer was shown the till, never abandoned baskets.
  test('4. waiting counts only orders shown the Pay to card, with their money', async () => {
    const waiting = await makeOrder(shop.tenantId, { status: 'created', items: [{ name: 'Scarf', price: 100000, qty: 1 }] });
    await asShop(shop.tenantId, 'UPDATE orders SET awaiting_payment_at = NOW() WHERE id = $1', [waiting.orderId]);
    await makeOrder(shop.tenantId, { status: 'created', items: [{ name: 'Basket only', price: 999900, qty: 1 }] });
    expect((await summary(shop)).waiting).toEqual({ count: 1, totalCents: 100000 });
  });

  // REAL LIFE: "received this week" is the number the owner reads as earnings. Old, cancelled and unpaid orders must never be in it.
  test('5. received counts paid orders from the last 7 days only', async () => {
    await makeOrder(shop.tenantId, { status: 'paid', items: [{ name: 'Dress', price: 250000, qty: 2 }] });
    await makeOrder(shop.tenantId, { status: 'delivered', items: [{ name: 'Shoes', price: 300000, qty: 1 }] });
    await makeOrder(shop.tenantId, { status: 'cancelled', items: [{ name: 'Cancelled', price: 777700, qty: 1 }] });
    const old = await makeOrder(shop.tenantId, { status: 'paid', items: [{ name: 'Old', price: 555500, qty: 1 }] });
    await asShop(shop.tenantId, "UPDATE orders SET updated_at = NOW() - interval '10 days' WHERE id = $1", [old.orderId]);
    expect((await summary(shop)).received).toEqual({ cents: 800000, orders: 2 });
  });

  // REAL LIFE: a shop paid to its own till has no wallet lines, so the Wallet view stays hidden; once a line exists it must come back.
  test('6. hasWallet turns true only when a wallet line exists', async () => {
    expect((await summary(shop)).hasWallet).toBe(false);
    await asShop(shop.tenantId, "INSERT INTO wallet_entries (tenant_id, amount_cents, reason, reference) VALUES ($1, 5000, 'sale', 'TST1')", [shop.tenantId]);
    expect((await summary(shop)).hasWallet).toBe(true);
  });

  // REAL LIFE: the Overview tile and the Payments card must always agree, or the owner stops believing both.
  test('7. the dashboard returns the same received and wallet facts', async () => {
    const dash = (await as(shop, 'get', '/v1/dashboard')).body.data;
    const s = await summary(shop);
    expect(dash.receivedWeek).toEqual(s.received);
    expect(dash.hasWallet).toBe(s.hasWallet);
  });

  // REAL LIFE: the second shop must never see the first shop's till, waiting orders or earnings.
  test('8. another shop sees none of this shop\'s numbers', async () => {
    const s = await summary(other);
    expect(s.payTo.state).toBe('none');
    expect(s.waiting.count).toBe(0);
    expect(s.received.cents).toBe(0);
    expect(JSON.stringify(s)).not.toContain('712345678');
  });

  // REAL LIFE: a stranger must not read a shop's till by guessing the URL.
  test('9. the summary needs a login', async () => {
    const res = await request(app).get('/v1/payments/summary');
    expect(res.status).toBe(401);
  });

  // REAL LIFE: the WhatsApp receipt needs who to send it to and what they bought.
  test('10. the paid list carries the customer phone and the items for the receipt', async () => {
    const res = await as(shop, 'get', '/v1/payments');
    expect(res.status).toBe(200);
    const row = res.body.data.find((r) => r.amountCents === 500000);
    expect(row.customerPhone).toMatch(/^2547\d{8}$/);
    expect(row.items).toEqual([{ name: 'Dress', label: null, quantity: 2 }]);
  });
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Every test fails with 500 or signup errors -> the test database is stopped or empty: start Postgres and rebuild it with the reset script. Only test 5 fails -> check the 7-day window and PAID_ORDER_SQL.
  Test 8 fails -> STOP and fix first: one shop is seeing another shop's data.

## If you only read this part

- **Why This File Exists:**   The Payments cards and the Overview tile tell an owner where customers pay, what waits for them and what they earned. These tests prove each number.
- **What It Solves:**   Real life: Amina saves paybill 123456, two customers say they paid, and she earned KES 12,300 this week. The cards must say exactly that.
- **How To Use:**   cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/paymentsSummary.happy-path.test.js --runInBand THIS WHEN A TEST FAILS   Read the test name as a sentence, find its REAL LIFE line, see who is hurt. 1-3 pay-to card wrong (owner sends customers to the wrong place),   4 waiting wrong, 5 received wrong (owner misjudges earnings), 6 wallet tile wrong, 7 dashboard disagrees, 8 privacy, 9 login, 10 receipt data.
