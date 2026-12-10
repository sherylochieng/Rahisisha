# paymentsSearch.happy-path.test.js

**FILE: apps/api/tests/paymentsSearch.happy-path.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/paymentsSearch.happy-path.test.js](../../tests/paymentsSearch.happy-path.test.js) : the code itself.
- [apps/api/docs/tests/paymentsSearch.happy-path.test.md](paymentsSearch.happy-path.test.md) : its own guide
- [apps/api/src/controllers/paymentsList.controller.js](../../src/controllers/paymentsList.controller.js) : GET /v1/payments with q, from and to
- [apps/api/src/utils/orderOwnerRules.js](../../src/utils/orderOwnerRules.js) : buildSearchClause, the search rule shared with Orders
- [apps/api/src/services/manualPaymentParams.js](../../src/services/manualPaymentParams.js) : parsePaymentsFilter (q, from, to)
- [apps/api/tests/helpers/categoryKit.js](../../tests/helpers/categoryKit.js) : apps/api/tests/helpers/orderKit.js  signupTestShop, makeOrder, asShop

## WHY THIS FILE EXISTS

Owners now search Payments by customer name, phone, order number, M-Pesa code or amount, and filter by the day the order was paid. These tests pin every way of finding an order.

## WHY IMPORTANT

"Which payment was KES 3,500 from Wanjiru on Tuesday?" is the question asked at the end of every month. A search that misses an order or shows another shop's order is worse than none.

## DANGER

If the isolation test (9) is removed, a search could leak another shop's customers. If test 8 is removed, a typed quote or percent sign could break the query or match everything.

## WHAT IT SOLVES

Real life: Amina types 0712345678 and sees only that customer's paid orders, with the total of just those orders.

## SYSTEM DESIGN PRINCIPLE

Test through the public door; one way of searching per test; dates moved with SQL.

## SYSTEM DESIGN

Layer: test (real HTTP routes with supertest, real Postgres with row level security). Two shops appear to prove isolation.

## RULES

1. Numbered tests, each with a REAL LIFE line. 2. The totals must follow the same filters as the rows. 3. Never change an expectation to fit the code before asking who it hurts.

## WHY IT IS USED

Run by CI and by you before every push, so a change to orders or the shared search cannot silently break Payments.

## PRACTICAL EXAMPLE

Test 5: the amount 3500 (and KES 3,500) finds the order whose total is KES 3,500, and only that one.

## DECISIONS

The search rule is shared with Orders (buildSearchClause), so this file also proves Orders and Payments find the same orders (test 10).

## WHERE USED

npm test in apps/api.

## TRADEOFFS

Gain: every way of searching is pinned. Cost: it builds real shops in Postgres, so the test database must be running.

## HOW TO USE

cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/paymentsSearch.happy-path.test.js --runInBand

THIS WHEN A TEST FAILS
  1 name, 2 phone, 3 order number, 4 M-Pesa code, 5 amount, 6 day filter, 7 bad input, 8 quotes and percent signs, 9 privacy (fix first), 10 Orders agrees.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: search past bookings by client name, phone, booking number or amount. 2. A school fee tracker: search payments by parent, phone, receipt or amount. Copy, rename the tables, keep the isolation test; first test to run: this file.

## WHEN SOMETHING GOES WRONG

Every test fails with 500 or signup errors -> the test database is stopped or empty. One search test fails -> check buildSearchClause in orderOwnerRules.js and the totals query in paymentsList.controller.js. Test 9 fails -> STOP: one shop sees another.

## EXPLAINED PIECE BY PIECE

as/search are helpers; paid builds a paid order with a name, amount and way of paying; tests follow HOW TO USE THIS WHEN A TEST FAILS.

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
const get = (shop, url) => request(app).get(url).set('Cookie', shop.cookie);
// WHAT THIS IS: the Payments list for a query string, as a body.
const list = async (shop, qs = '') => (await get(shop, `/v1/payments${qs}`)).body;
// WHAT THIS IS: makes a paid order for a named customer, paid `daysAgo` days ago.
async function paid(shop, { name, cents, method = 'till', daysAgo = 0 }) {
  const o = await makeOrder(shop.tenantId, { status: 'paid', name, items: [{ name: 'Item', price: cents, qty: 1 }] });
  await asShop(shop.tenantId, `UPDATE orders SET paid_method = $2, paid_marked_at = now() - ($3 || ' days')::interval WHERE id = $1`, [o.orderId, method, String(daysAgo)]);
  return o;
}
const names = (body) => body.data.map((r) => r.customerName).sort();
```

WHAT THIS IS: sends a GET as one shop's owner (cookie).

```js
let shop;
let other;
let wanjiru;
let amina;
let zawadi;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
beforeAll(async () => {
  shop = await signupTestShop('PaySearch');
  other = await signupTestShop('PaySearchOther');
  wanjiru = await paid(shop, { name: 'Wanjiru Njoroge', cents: 350000, method: 'till', daysAgo: 0 });
  amina = await paid(shop, { name: 'Amina Hassan', cents: 120000, method: 'send', daysAgo: 10 });
  zawadi = await paid(shop, { name: 'Zawadi Otieno', cents: 80000, method: 'till', daysAgo: 40 });
  await asShop(shop.tenantId, `UPDATE orders SET mpesa_code = 'OWNERCODE1' WHERE id = $1`, [zawadi.orderId]);
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('Payments search and day filter', () => {
  // REAL LIFE: Amina types part of a name, in any letter case, and the rows and the total follow.
  test('1. search by name narrows the rows and the totals together', async () => {
    const b = await list(shop, '?q=wanjiru');
    expect(names(b)).toEqual(['Wanjiru Njoroge']);
    expect(b.totals).toEqual({ count: 1, totalCents: 350000 });
    const all = await list(shop);
    expect(all.totals).toEqual({ count: 3, totalCents: 550000 });
  });

  // REAL LIFE: she types the phone the way she writes it (0712...), and it finds the stored 254712... number.
  test('2. search by phone number, local or international', async () => {
    const local = `0${wanjiru.customerPhone.slice(3)}`;
    expect(names(await list(shop, `?q=${local}`))).toEqual(['Wanjiru Njoroge']);
    expect(names(await list(shop, `?q=${wanjiru.customerPhone}`))).toEqual(['Wanjiru Njoroge']);
  });

  // REAL LIFE: the order number on screen is ORD-AB12CD34; typing it (or #ab12) finds the order.
  test('3. search by order number, with or without ORD- and #', async () => {
    const ref = `ORD-${wanjiru.orderId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    expect(names(await list(shop, `?q=${ref}`))).toEqual(['Wanjiru Njoroge']);
    expect(names(await list(shop, `?q=%23${wanjiru.orderId.replace(/-/g, '').slice(0, 6)}`))).toEqual(['Wanjiru Njoroge']);
  });

  // REAL LIFE: an M-Pesa message gives a code; she pastes it and finds the order, whether the customer paid by STK or she typed the code.
  test('4. search by M-Pesa code, from the payment attempt or typed by the owner', async () => {
    expect(names(await list(shop, `?q=${wanjiru.receipt}`))).toEqual(['Wanjiru Njoroge']);
    expect(names(await list(shop, '?q=ownercode1'))).toEqual(['Zawadi Otieno']);
  });

  // REAL LIFE: "who paid KES 3,500?" is answered by typing 3500, 3,500 or KES 3,500.
  test('5. search by amount', async () => {
    for (const q of ['3500', '3,500', 'KES 3500']) {
      expect(names(await list(shop, `?q=${encodeURIComponent(q)}`))).toEqual(['Wanjiru Njoroge']);
    }
    expect((await list(shop, '?q=3501')).data).toEqual([]);
  });

  // REAL LIFE: "what came in last week?" is the paid day, not the day the order was placed; the range can be open at one end and combined with a way of paying.
  test('6. from and to filter by the day paid, with the totals following', async () => {
    const day = (offset) => new Date(Date.now() + 3 * 3600 * 1000 - offset * 86400000).toISOString().slice(0, 10);
    expect(names(await list(shop, `?from=${day(15)}&to=${day(5)}`))).toEqual(['Amina Hassan']);
    expect(names(await list(shop, `?from=${day(15)}`))).toEqual(['Amina Hassan', 'Wanjiru Njoroge']);
    expect(names(await list(shop, `?to=${day(30)}`))).toEqual(['Zawadi Otieno']);
    const combo = await list(shop, `?from=${day(60)}&method=till`);
    expect(names(combo)).toEqual(['Wanjiru Njoroge', 'Zawadi Otieno']);
    expect(combo.totals).toEqual({ count: 2, totalCents: 430000 });
    expect(names(await list(shop, `?q=amina&from=${day(60)}&to=${day(0)}`))).toEqual(['Amina Hassan']);
  });

  // REAL LIFE: junk in the address bar gets a clear 400, not a crash.
  test('7. bad search or day values are refused', async () => {
    expect((await get(shop, `/v1/payments?q=${'a'.repeat(61)}`)).status).toBe(400);
    expect((await get(shop, '/v1/payments?from=yesterday')).status).toBe(400);
    expect((await get(shop, '/v1/payments?from=2026-12-05&to=2026-12-01')).status).toBe(400);
    expect((await get(shop, '/v1/payments?from=2026-02-31')).status).toBe(400);
  });

  // REAL LIFE: a percent sign, an underscore or a quote typed in the box is just text, never "match everything" or a broken query.
  test('8. special characters are treated as plain text', async () => {
    for (const q of ['%', '_', "'; DROP TABLE orders; --", '\\']) {
      const res = await get(shop, `/v1/payments?q=${encodeURIComponent(q)}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
    }
    expect((await list(shop)).totals.count).toBe(3);
  });

  // REAL LIFE: another shop cannot find Amina's customers by name, phone, code or amount. If this fails, stop and fix it first.
  test('9. another shop finds nothing of this shop', async () => {
    await paid(other, { name: 'Other Customer', cents: 350000 });
    expect(names(await list(other, '?q=wanjiru'))).toEqual([]);
    expect(names(await list(other, `?q=${wanjiru.receipt}`))).toEqual([]);
    expect(names(await list(other, '?q=3500'))).toEqual(['Other Customer']);
    expect((await list(other, '?q=3500')).totals).toEqual({ count: 1, totalCents: 350000 });
  });

  // REAL LIFE: the Waiting tab and the Orders page use the same search, so a name or amount finds the same waiting order everywhere.
  test('10. Orders search finds a waiting order by name, ORD- number and amount', async () => {
    const w = await makeOrder(shop.tenantId, { status: 'created', name: 'Halima Waiting', items: [{ name: 'Basket', price: 275000, qty: 1 }] });
    await asShop(shop.tenantId, `UPDATE orders SET awaiting_payment_at = now() WHERE id = $1`, [w.orderId]);
    const ref = `ORD-${w.orderId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    for (const q of ['halima', ref, '2750']) {
      const res = await get(shop, `/v1/orders?view=waiting&q=${encodeURIComponent(q)}`);
      expect(res.status).toBe(200);
      expect(JSON.stringify(res.body.data)).toContain('Halima Waiting');
    }
    const none = await get(shop, '/v1/orders?view=waiting&q=nobodyhere');
    expect(none.body.data).toEqual([]);
  });
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Every test fails with 500 or signup errors -> the test database is stopped or empty. One search test fails -> check buildSearchClause in orderOwnerRules.js and the totals query in paymentsList.controller.js. Test 9 fails -> STOP: one shop sees another.

## If you only read this part

- **Why This File Exists:**   Owners now search Payments by customer name, phone, order number, M-Pesa code or amount, and filter by the day the order was paid. These tests pin every way of finding an order.
- **What It Solves:**   Real life: Amina types 0712345678 and sees only that customer's paid orders, with the total of just those orders.
- **How To Use:**   cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/paymentsSearch.happy-path.test.js --runInBand THIS WHEN A TEST FAILS   1 name, 2 phone, 3 order number, 4 M-Pesa code, 5 amount, 6 day filter, 7 bad input, 8 quotes and percent signs, 9 privacy (fix first), 10 Orders agrees.
