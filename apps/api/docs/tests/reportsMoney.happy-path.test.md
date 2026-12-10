# reportsMoney.happy-path.test.js

**FILE: apps/api/tests/reportsMoney.happy-path.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/reportsMoney.happy-path.test.js](../../tests/reportsMoney.happy-path.test.js) : the code itself.
- [apps/api/docs/tests/reportsMoney.happy-path.test.md](reportsMoney.happy-path.test.md) : its own guide
- [apps/api/src/controllers/reportsMoney.controller.js](../../src/controllers/reportsMoney.controller.js) : the routes under test (GET /v1/reports/payments, /unpaid, /sales-categories)
- [apps/api/src/services/paymentsReport.service.js](../../src/services/paymentsReport.service.js) : unpaidReport.service.js, salesCategories.service.js  the numbers
- [apps/api/src/utils/csv.js](../../src/utils/csv.js) : the file writer
- [apps/api/tests/helpers/categoryKit.js](../../tests/helpers/categoryKit.js) : apps/api/tests/helpers/orderKit.js  signupTestShop, makeOrder, asShop

## WHY THIS FILE EXISTS

The three money reports (Payments, Unpaid orders, Sales by category) and their CSV download tell an owner where the money is. These tests prove each number, each file and the privacy.

## WHY IMPORTANT

These are numbers an owner may show an accountant. A wrong total, or another shop's order in a list, ends trust in the app.

## DANGER

If the isolation test (9) is removed, a change could leak one shop's takings to another. If test 2 is removed, cancelled or unpaid orders could be counted as money received.

## WHAT IT SOLVES

Real life: Amina has two paid orders today (till KES 3,000 and send money KES 2,000), an old one, a cancelled one and a waiting one. The report must say KES 5,000 from 2 orders.

## SYSTEM DESIGN PRINCIPLE

Test through the public door; one behaviour per test; helpers build data straight in the database; dates moved with SQL, never by waiting.

## SYSTEM DESIGN

Layer: test (real HTTP routes with supertest, real Postgres with row level security). Two shops appear to prove isolation.

## RULES

1. Numbered tests, each with a REAL LIFE line. 2. A fresh shop per file so state never leaks. 3. Never change an expectation to fit the code before asking who it hurts.

## WHY IT IS USED

Run by CI and by you before every push.

## PRACTICAL EXAMPLE

Test 2: five orders exist; only the two paid ones from today are in This month, and by method till and send each show their own money.

## DECISIONS

Dates are moved with SQL (paid_marked_at = now() - interval) instead of waiting, because it is exact and fast. The unpaid CSV test uses a hostile name to prove the formula guard through the real route.

## WHERE USED

npm test in apps/api (and the isolation idea mirrors apps/api/tests/isolation).

## TRADEOFFS

Gain: numbers, files and privacy are pinned. Cost: it builds real shops in Postgres, so the test database must be running (service postgresql start, then the reset script).

## HOW TO USE

cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/reportsMoney.happy-path.test.js --runInBand

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find its REAL LIFE line and see who is hurt. 1 login door, 2-3 payments numbers and range, 4 payments CSV, 5-6 unpaid list and CSV, 7-8 categories, 9 privacy (fix first).

## REUSE IN FUTURE PROJECTS

1. A salon booking app: the same file shape for its takings and unpaid-deposit reports. 2. A school fee tracker: for fees received and outstanding. Copy, rename the tables, keep the isolation test; first test to run: this file.

## WHEN SOMETHING GOES WRONG

Every test fails with 500 or signup errors -> the test database is stopped or empty: start Postgres and rebuild it. One test fails -> read its REAL LIFE line. An isolation test fails -> STOP and fix first: one shop is seeing another shop's data.

## EXPLAINED PIECE BY PIECE

as/get are small helpers; paidOrder and waitingOrder build orders in the database with the dates and way of paying we want; tests 1-9 follow the list in HOW TO USE THIS WHEN A TEST FAILS.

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
```

WHAT THIS IS: sends a GET as one shop's owner (cookie) and returns the response.

```js
async function paidOrder(shop, { name = 'Wanjiru', cents, method = 'till', daysAgo = 0, status = 'paid', items } = {}) {
  const o = await makeOrder(shop.tenantId, { status, name, items: items || [{ name: 'Scarf', price: cents, qty: 1 }] });
  await asShop(shop.tenantId, `UPDATE orders SET paid_method = $2, paid_marked_at = now() - ($3 || ' days')::interval WHERE id = $1`, [o.orderId, method, String(daysAgo)]);
  return o;
}
```

WHAT THIS IS: makes an order that counts as paid, confirmed `daysAgo` days ago, paid the way we choose.

```js
async function waitingOrder(shop, { name = 'Amina', cents = 100000, daysAgo = 1, saidPaid = false } = {}) {
  const o = await makeOrder(shop.tenantId, { status: 'created', name, items: [{ name: 'Waiting item', price: cents, qty: 1 }] });
  await asShop(shop.tenantId,
    `UPDATE orders SET awaiting_payment_at = now() - ($2 || ' days')::interval, customer_said_paid_at = ${saidPaid ? 'now()' : 'NULL'} WHERE id = $1`,
    [o.orderId, String(daysAgo)]);
  return o;
}
```

WHAT THIS IS: makes an order that is waiting for payment since `daysAgo` days.

```js
let shop;
let other;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
beforeAll(async () => {
  shop = await signupTestShop('MoneyReports');
  other = await signupTestShop('MoneyReportsOther');
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('money reports', () => {
  // REAL LIFE: someone who is not logged in must never read a shop's takings.
  test('1. every report needs a login', async () => {
    for (const url of ['/v1/reports/payments', '/v1/reports/unpaid', '/v1/reports/sales-categories']) {
      expect((await request(app).get(url)).status).toBe(401);
    }
  });

  // REAL LIFE: the report must say KES 5,000 from 2 orders, and not count the old, cancelled or waiting orders.
  test('2. payments counts only paid orders in the period, by day and by method', async () => {
    await paidOrder(shop, { cents: 300000, method: 'till' });
    await paidOrder(shop, { cents: 200000, method: 'send' });
    await paidOrder(shop, { cents: 999900, method: 'till', daysAgo: 70 });
    await paidOrder(shop, { cents: 777700, status: 'cancelled' });
    await waitingOrder(shop, { cents: 555500 });
    const res = await get(shop, '/v1/reports/payments?period=month');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    const d = res.body.data;
    expect(d.totals).toEqual({ cents: 500000, orders: 2, averageCents: 250000 });
    expect(d.byDay).toHaveLength(1);
    expect(d.byDay[0]).toMatchObject({ orders: 2, cents: 500000 });
    expect(d.byMethod).toEqual([{ method: 'till', orders: 1, cents: 300000 }, { method: 'send', orders: 1, cents: 200000 }]);
    expect(d.range.period).toBe('month');
  });

  // REAL LIFE: Pick dates works, a window with no paid orders shows zeros, and bad dates are refused politely.
  test('3. a custom range includes the old order; empty and bad ranges are handled', async () => {
    const today = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
    const old = new Date(Date.now() + 3 * 3600 * 1000 - 80 * 86400000).toISOString().slice(0, 10);
    const wide = await get(shop, `/v1/reports/payments?period=custom&from=${old}&to=${today}`);
    expect(wide.body.data.totals.orders).toBe(3);
    expect(wide.body.data.totals.cents).toBe(1499900);
    const empty = await get(shop, '/v1/reports/payments?period=custom&from=2020-01-01&to=2020-01-31');
    expect(empty.body.data.totals).toEqual({ cents: 0, orders: 0, averageCents: 0 });
    expect(empty.body.data.byDay).toEqual([]);
    expect((await get(shop, '/v1/reports/payments?period=custom&from=2026-12-05&to=2026-12-01')).status).toBe(400);
    expect((await get(shop, '/v1/reports/payments?period=custom&from=2026-02-31&to=2026-03-01')).status).toBe(400);
    expect((await get(shop, '/v1/reports/payments?period=banana')).status).toBe(400);
  });

  // REAL LIFE: the owner downloads the CSV and it opens in Excel with the right columns.
  test('4. payments CSV is a file with a header and a row per day', async () => {
    const res = await get(shop, '/v1/reports/payments?period=month&format=csv');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="payments_\d{4}-\d{2}-\d{2}_to_\d{4}-\d{2}-\d{2}\.csv"/);
    const lines = res.text.replace(/^\uFEFF/, '').trim().split('\r\n');
    expect(lines[0]).toBe('Day,Paid orders,Received (KES)');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toMatch(/^\d{4}-\d{2}-\d{2},2,5000\.00$/);
  });

  // REAL LIFE: the longest wait is first, the days are right, and a paid or cancelled order is not on the list.
  test('5. unpaid lists waiting orders oldest first with days and totals', async () => {
    await waitingOrder(shop, { name: 'Wanjiru', cents: 350000, daysAgo: 5, saidPaid: true });
    await waitingOrder(shop, { name: 'Zawadi', cents: 120000, daysAgo: 2 });
    const res = await get(shop, '/v1/reports/unpaid');
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.rows.map((r) => r.customerName)).toEqual(['Wanjiru', 'Zawadi', 'Amina']);
    expect(d.rows[0]).toMatchObject({ days: 5, saidPaid: true, amountCents: 350000 });
    expect(d.rows[0].orderRef).toMatch(/^ORD-[0-9A-F]{8}$/);
    expect(d.totals).toEqual({ count: 3, totalCents: 1025500, oldestDays: 5 });
  });

  // REAL LIFE: a hostile customer name must not run as a formula, and the file lists who owes what.
  test('6. unpaid CSV guards a hostile name and lists amounts in shillings', async () => {
    await waitingOrder(shop, { name: '=HYPERLINK("http://bad")', cents: 100000, daysAgo: 9 });
    const res = await get(shop, '/v1/reports/unpaid?format=csv');
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toMatch(/unpaid-orders\.csv/);
    const text = res.text.replace(/^\uFEFF/, '');
    expect(text.split('\r\n')[0]).toBe('Order,Customer,Phone,Days waiting,Customer says they paid,Amount (KES)');
    expect(text).toContain("\"'=HYPERLINK(\"\"http://bad\"\")\"");
    expect(text).toContain('3500.00');
  });

  // REAL LIFE: Amina sees what kind of product earns most, and products with no category are not lost.
  test('7. sales by category groups sold lines and keeps No category', async () => {
    const t = shop.tenantId;
    const cats = (await request(app).get('/v1/categories')).body.data;
    await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status, category_id) VALUES ($1, 'Maxi dress', 150000, 'active', $2)`, [t, cats[0].id]);
    await makeOrder(t, { status: 'paid', items: [{ name: 'Maxi dress', price: 150000, qty: 2 }] });
    await makeOrder(t, { status: 'delivered', items: [{ name: 'Mystery thing', price: 40000, qty: 1 }] });
    await makeOrder(t, { status: 'created', items: [{ name: 'Maxi dress', price: 150000, qty: 9 }] });
    const res = await get(shop, '/v1/reports/sales-categories?period=month');
    expect(res.status).toBe(200);
    const d = res.body.data;
    const dress = d.categories.find((c) => c.slug === cats[0].slug);
    expect(dress).toMatchObject({ units: 2, cents: 300000 });
    const none = d.categories.find((c) => c.slug === 'none');
    expect(none.name).toBe('No category');
    expect(none.cents).toBeGreaterThanOrEqual(40000);
    expect(d.totals.cents).toBe(d.categories.reduce((n, c) => n + c.cents, 0));
    expect(d.categories[0].cents).toBeGreaterThanOrEqual(d.categories[d.categories.length - 1].cents);
  });

  // REAL LIFE: bad periods on the category report are refused the same way as on Payments.
  test('8. sales by category refuses a bad period', async () => {
    expect((await get(shop, '/v1/reports/sales-categories?period=nope')).status).toBe(400);
    expect((await get(shop, '/v1/reports/sales-categories?period=custom&from=2026-12-01')).status).toBe(400);
  });

  // REAL LIFE: another shop must see none of Amina's takings, waiting orders or sales. If this fails, stop and fix it first.
  test('9. another shop sees nothing of this shop in any report', async () => {
    // A wide window (about 300 days, inside the 366-day limit) so every order of the first shop would be inside it.
    const day = (offset) => new Date(Date.now() + 3 * 3600 * 1000 - offset * 86400000).toISOString().slice(0, 10);
    const window = `period=custom&from=${day(300)}&to=${day(0)}`;
    const p = (await get(other, `/v1/reports/payments?${window}`)).body.data;
    expect(p.totals.orders).toBe(0);
    expect(p.byMethod).toEqual([]);
    const u = (await get(other, '/v1/reports/unpaid')).body.data;
    expect(u.rows).toEqual([]);
    expect(u.totals).toEqual({ count: 0, totalCents: 0, oldestDays: 0 });
    expect((await get(other, '/v1/reports/unpaid?format=csv')).text).not.toContain('Wanjiru');
    const s = (await get(other, `/v1/reports/sales-categories?${window}`)).body.data;
    expect(s.totals).toEqual({ cents: 0, units: 0 });
  });
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Every test fails with 500 or signup errors -> the test database is stopped or empty: start Postgres and rebuild it. One test fails -> read its REAL LIFE line. An isolation test fails -> STOP and fix first: one shop is seeing another shop's data.

## If you only read this part

- **Why This File Exists:**   The three money reports (Payments, Unpaid orders, Sales by category) and their CSV download tell an owner where the money is. These tests prove each number, each file and the privacy.
- **What It Solves:**   Real life: Amina has two paid orders today (till KES 3,000 and send money KES 2,000), an old one, a cancelled one and a waiting one. The report must say KES 5,000 from 2 orders.
- **How To Use:**   cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/reportsMoney.happy-path.test.js --runInBand THIS WHEN A TEST FAILS   Read the test name as a sentence, find its REAL LIFE line and see who is hurt. 1 login door, 2-3 payments numbers and range, 4 payments CSV, 5-6 unpaid list and CSV, 7-8 categories, 9 privacy (fix first).
