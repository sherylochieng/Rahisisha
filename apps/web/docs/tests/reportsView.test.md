# reportsView.test.mjs

**FILE: apps/web/tests/reportsView.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/reportsView.test.mjs](../../tests/reportsView.test.mjs) : the code itself.
- [apps/web/docs/tests/reportsView.test.md](reportsView.test.md) : its own guide
- [apps/web/src/lib/reportsView.js](../../src/lib/reportsView.js) : tested
- [apps/web/src/lib/paymentReminder.js](../../src/lib/paymentReminder.js) : tested
- [apps/web/src/lib/stockReportView.js](../../src/lib/stockReportView.js) : REPORTS_HUB is checked

## WHY THIS FILE EXISTS

Pins every rule behind the Payments received, Unpaid orders and Sales by category pages and the WhatsApp reminder.

## WHY IMPORTANT

Real life: if the Pick dates rule breaks, a custom range with one day could call the API and show an error page.

## DANGER

If this test is deleted or weakened, a broken report or search can reach an owner unnoticed: wrong totals, a lost filter or a message to the wrong number.

## WHAT IT SOLVES

Real life: if the Pick dates rule breaks, a custom range with one day could call the API and show an error page.

## SYSTEM DESIGN PRINCIPLE

Functional core tests (pure functions need no browser); source-text wiring checks with comments removed so a comment cannot fake a pass.

## SYSTEM DESIGN

Layer: test. Flow: node --test -> [this file] -> pure lib functions or source text. In: nothing. Out: pass or fail. Must never: call the network, a database or the real clock.

## RULES

Plain node:test, imports end in .js, one real-life comment above every test.

## WHY IT IS USED

Runs in the web test suite (node --test "tests/*.test.mjs") before every commit.

## PRACTICAL EXAMPLE

cd apps/web ; node --test tests/reportsView.test.mjs

## DECISIONS

Text checks for wiring instead of a browser test: fast, no installs, and they fail with a clear name.

## WHERE USED

Web test suite.

## TRADEOFFS

Gain: fast and exact. Cost: wiring checks read source text, so renaming a symbol means updating the test.

## HOW TO USE

cd apps/web ; node --test tests/reportsView.test.mjs

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: copy the structure to test its Takings report rules. 2. A school fee tracker: same for Fees reports. Change the imports and the expected words.

## WHEN SOMETHING GOES WRONG

A failing parse test means the address rules changed; a failing view test means a total, a percent or a label changed. Open the named function in reportsView.js.

## EXPLAINED PIECE BY PIECE

A small helper, then one test per rule, each with a REAL LIFE comment.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReportSearch, customReady, reportHref, reportApiPath, reportCsvHref, barPercent, rangeLine, paymentsReportView, unpaidReportView, categoriesReportView, REPORT_PERIOD_CHIPS } from '../src/lib/reportsView.js';
import { reminderMessage, reminderHref } from '../src/lib/paymentReminder.js';
import { REPORTS_HUB } from '../src/lib/stockReportView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
test('parseReportSearch falls back to the month and ignores junk', () => {
  assert.deepEqual(parseReportSearch({ period: 'banana', from: 'x' }), { period: 'month', from: null, to: null, view: 'day' });
  assert.deepEqual(parseReportSearch(undefined), { period: 'month', from: null, to: null, view: 'day' });
});
// REAL LIFE: Amina types the days the wrong way round; she still gets her range.
test('parseReportSearch swaps a backwards custom range and keeps view', () => {
  const s = parseReportSearch({ period: 'custom', from: '2026-12-05', to: '2026-12-01', view: 'method' });
  assert.deepEqual(s, { period: 'custom', from: '2026-12-01', to: '2026-12-05', view: 'method' });
});
// REAL LIFE: days from a named period are ignored so a stale address cannot change the period.
test('parseReportSearch ignores from/to unless custom', () => {
  assert.equal(parseReportSearch({ period: 'this_week', from: '2026-12-01', to: '2026-12-02' }).from, null);
});
// REAL LIFE: a custom range missing a day must not call the API (it would answer 400).
test('customReady', () => {
  assert.equal(customReady({ period: 'custom', from: null, to: null }), false);
  assert.equal(customReady({ period: 'custom', from: '2026-12-01', to: '2026-12-02' }), true);
  assert.equal(customReady({ period: 'month', from: null, to: null }), true);
});
// REAL LIFE: the web pills must name the same periods the API understands.
test('period chips are the four API periods in order', () => {
  assert.deepEqual(REPORT_PERIOD_CHIPS.map((c) => c.key), ['this_week', 'month', 'last_month', 'custom']);
});
// REAL LIFE: shared links keep only what differs from the defaults.
test('reportHref and API/CSV paths', () => {
  assert.equal(reportHref('/reports/payments', {}), '/reports/payments');
  assert.equal(reportHref('/reports/payments', { period: 'custom', from: '2026-12-01', to: '2026-12-05', view: 'method' }), '/reports/payments?period=custom&from=2026-12-01&to=2026-12-05&view=method');
  assert.equal(reportApiPath('payments', { period: 'last_month' }), '/reports/payments?period=last_month');
  assert.equal(reportApiPath('unpaid', {}), '/reports/unpaid');
  assert.equal(reportCsvHref('payments', { period: 'custom', from: '2026-12-01', to: '2026-12-05' }), '/reports/payments/csv?period=custom&from=2026-12-01&to=2026-12-05');
  assert.equal(reportCsvHref('unpaid', {}), '/reports/unpaid/csv');
});
// REAL LIFE: a wrong bar misleads at a glance.
test('barPercent', () => {
  assert.equal(barPercent(300, 300), 100);
  assert.equal(barPercent(200, 300), 67);
  assert.equal(barPercent(1, 1000), 3);
  assert.equal(barPercent(0, 300), 0);
  assert.equal(barPercent(5, 0), 0);
});
test('rangeLine', () => {
  assert.equal(rangeLine(null), '');
  assert.match(rangeLine({ from: '2026-12-01', to: '2026-12-09' }), / to /);
  assert.doesNotMatch(rangeLine({ from: '2026-12-01', to: '2026-12-01' }), / to /);
});
// REAL LIFE: the Payments report is the numbers shown to an accountant.
test('paymentsReportView shapes tiles, days and methods', () => {
  const v = paymentsReportView({ totals: { orders: 2, cents: 500000, averageCents: 250000 }, byDay: [{ day: '2026-12-08', orders: 2, cents: 500000 }], byMethod: [{ method: 'till', orders: 1, cents: 300000 }, { method: 'send', orders: 1, cents: 200000 }, { method: null, orders: 0, cents: 0 }] });
  assert.equal(v.empty, false);
  assert.deepEqual(v.tiles.map((t) => t.label), ['Received', 'Paid orders', 'Average order']);
  assert.equal(v.tiles[0].value, 'KES 5,000.00');
  assert.equal(v.methodRows[0].percent, 100);
  assert.equal(v.methodRows[1].percent, 67);
  assert.equal(v.methodRows[2].label, 'Not recorded');
  assert.equal(v.dayRows[0].orders, '2 orders');
});
test('paymentsReportView survives nothing', () => {
  assert.equal(paymentsReportView(null).empty, true);
  assert.equal(paymentsReportView({}).tiles[0].value, 'KES 0.00');
});
// REAL LIFE: the owner sees who owes and for how long.
test('unpaidReportView', () => {
  const v = unpaidReportView({ totals: { count: 1, totalCents: 350000, oldestDays: 5 }, rows: [{ orderId: 'a', orderRef: 'ORD-AB12CD34', customerName: null, customerPhone: '254712345678', amountCents: 350000, days: 0, saidPaid: true }] });
  assert.equal(v.empty, false);
  assert.equal(v.tiles[0].attention, true);
  assert.equal(v.tiles[2].value, '5 days');
  assert.equal(v.rows[0].name, 'Customer');
  assert.equal(v.rows[0].daysText, 'today');
  assert.equal(v.rows[0].saidPaid, true);
  assert.equal(unpaidReportView({ totals: { count: 0 }, rows: [] }).tiles[2].value, '-');
});
// REAL LIFE: the biggest category fills the bar.
test('categoriesReportView', () => {
  const v = categoriesReportView({ totals: { cents: 100, units: 3 }, categories: [{ slug: 'dresses', name: 'Dresses', units: 1, cents: 100 }, { slug: 'none', name: 'No category', units: 2, cents: 50 }] });
  assert.equal(v.rows[0].percent, 100);
  assert.equal(v.rows[1].percent, 50);
  assert.equal(v.rows[0].units, '1 item');
  assert.equal(categoriesReportView({}).empty, true);
});
// REAL LIFE: the reminder must be friendly, name the order, and never link to a blank number.
test('reminderMessage names shop, order and amount', () => {
  const m = reminderMessage({ customerName: 'Wanjiru', orderRef: 'ORD-AB12CD34', amountCents: 350000 }, 'Zawadi Fashions');
  assert.match(m, /Hello Wanjiru/);
  assert.match(m, /Zawadi Fashions/);
  assert.match(m, /ORD-AB12CD34/);
  assert.match(m, /KES 3,500/);
  assert.match(m, /waiting for payment/);
  assert.match(reminderMessage({}, ''), /our shop/);
});
test('reminderHref is a wa.me link only for a valid phone', () => {
  assert.match(reminderHref({ customerPhone: '254712345678', orderRef: 'X' }, 'S'), /^https:\/\/wa\.me\/254712345678\?text=/);
  assert.equal(reminderHref({ customerPhone: '', orderRef: 'X' }, 'S'), '');
  assert.equal(reminderHref({ customerPhone: null }, 'S'), '');
  assert.equal(reminderHref(null, 'S'), '');
});
// REAL LIFE: the hub must open the three reports.
test('hub lists the three money reports', () => {
  const hrefs = REPORTS_HUB.map((r) => r.href);
  for (const h of ['/reports/payments', '/reports/unpaid', '/reports/sales', '/reports/stock']) assert.ok(hrefs.includes(h));
});
```

REAL LIFE: a junk address must show this month, never an error page.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

A failing parse test means the address rules changed; a failing view test means a total, a percent or a label changed. Open the named function in reportsView.js.

## If you only read this part

- **Why This File Exists:**   Pins every rule behind the Payments received, Unpaid orders and Sales by category pages and the WhatsApp reminder.
- **What It Solves:**   Real life: if the Pick dates rule breaks, a custom range with one day could call the API and show an error page.
- **How To Use:**   cd apps/web ; node --test tests/reportsView.test.mjs THIS WHEN A TEST FAILS   Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed.
