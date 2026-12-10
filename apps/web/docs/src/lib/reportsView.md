# reportsView.js

**FILE: apps/web/src/lib/reportsView.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/reportsView.js](../../../src/lib/reportsView.js) : the code itself.
- [apps/web/docs/src/lib/reportsView.md](reportsView.md) : its own guide
- [apps/web/tests/reportsView.test.mjs](../../../tests/reportsView.test.mjs) : tested by
- [apps/web/src/app/(authed)/reports/payments/page.js](../../../src/app/%28authed%29/reports/payments/page.js) : unpaid/page.js, sales/page.js  the three report pages that use it
- [apps/web/src/components/owner/reports/ReportPeriodBar.js](../../../src/components/owner/reports/ReportPeriodBar.js) : draws the period pills with these chips
- [apps/web/src/lib/paymentsView.js](../../../src/lib/paymentsView.js) : methodLabel (the owner's words for Till, Paybill and so on)
- [apps/web/src/lib/format.js](../../../src/lib/format.js) : formatKes and formatNairobiDay
- [apps/web/src/lib/paymentReminder.js](../../../src/lib/paymentReminder.js) : the WhatsApp reminder text for an unpaid row
- [apps/api/src/services/reportRange.js](../../../../api/src/services/reportRange.js) : the API twin of the period words (a test keeps them equal)
- [apps/api/src/controllers/reportsMoney.controller.js](../../../../api/src/controllers/reportsMoney.controller.js) : the three endpoints these functions read

## WHY THIS FILE EXISTS

Every sentence, address and number on the three money report pages is a plain function here, so the pages stay thin and each rule is tested without a browser.

## WHY IMPORTANT

Reports are the numbers an owner shows an accountant. A wrong percent bar or a period that silently becomes another one would mislead.

## DANGER

1. If the period words drift from the API, a pill silently shows another period. 2. A missing day on Pick dates must not call the API (it would answer 400). 3. A bar built from a wrong total misleads at a glance.

## WHAT IT SOLVES

Real life: Amina opens /reports/payments?period=last_month&view=method and sees November by way of paying, with Till at 71% and a Download CSV link for the same month.

## SYSTEM DESIGN PRINCIPLE

Functional core, thin shell; single source of truth for period words and addresses; DRY across the three reports.

## SYSTEM DESIGN

Layer: lib (pure functions, no React, no fetch). Flow: page reads the address -> [parseReportSearch] -> reportApiPath -> API -> [paymentsReportView] -> components.
  In: the page address and the API answer. Out: ready-to-draw objects. Must never: fetch, or sum money (totals come from the API).

## RULES

1. Default period is month. 2. Custom needs two real days, else the page asks for them and does not call the API. 3. Money is formatted with formatKes, never summed here. 4. A bar is a percent of the biggest row, at least 3 percent when there is money.

## WHY IT IS USED

Used by all three report pages and the CSV download links.

## PRACTICAL EXAMPLE

reportHref("/reports/payments", { period: "custom", from: "2026-12-01", to: "2026-12-05", view: "method" }) -> /reports/payments?period=custom&from=2026-12-01&to=2026-12-05&view=method

## DECISIONS

Bars are a percent of the biggest row (not of the total) so the top row always fills the width and small rows stay readable.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: one place for all report words. Cost: three reports share one file; split it if it passes about 300 lines.

## HOW TO USE

1. const state = parseReportSearch(searchParams). 2. fetch reportApiPath("payments", state). 3. const view = paymentsReportView(data). 4. draw view with components.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: Takings report with the same period pills and By day rows. 2. A school fee tracker: Fees received and Outstanding reports. Copy this file and reportRange.js on the API; change the words.

## WHEN SOMETHING GOES WRONG

Symptom: a pill opens the wrong period -> compare REPORT_PERIOD_CHIPS with REPORT_PERIODS in reportRange.js on the API. Symptom: bars look empty -> check barPercent and that cents are numbers.

## EXPLAINED PIECE BY PIECE

Piece 1 the period chips. Piece 2 reading the address. Piece 3 making addresses. Piece 4 the range sentence. Pieces 5-7 shape each report for drawing.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { formatKes, formatNairobiDay } from './format.js';
import { methodLabel, realDay } from './paymentsView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const REPORT_PERIOD_CHIPS = [
  { key: 'this_week', label: 'This week' },
  { key: 'month', label: 'This month' },
  { key: 'last_month', label: 'Last month' },
  { key: 'custom', label: 'Pick dates' },
];
export const DEFAULT_REPORT_PERIOD = 'month';
export const REPORT_VIEWS = ['day', 'method'];
```

PIECE 1: the period chips, in the order the owner sees them. key = the word the API understands.

```js
export function parseReportSearch(sp) {
  const s = sp && typeof sp === 'object' ? sp : {};
  const first = (v) => (Array.isArray(v) ? v[0] : v);
  const p = first(s.period);
  const period = REPORT_PERIOD_CHIPS.some((c) => c.key === p) ? p : DEFAULT_REPORT_PERIOD;
  let from = period === 'custom' ? realDay(first(s.from)) : null;
  let to = period === 'custom' ? realDay(first(s.to)) : null;
  if (from && to && from > to) [from, to] = [to, from];
  const v = first(s.view);
  return { period, from, to, view: REPORT_VIEWS.includes(v) ? v : 'day' };
}
```

PIECE 2: parseReportSearch(sp) -> { period, from, to, view } from the page address. Junk is ignored, never an error page. A backwards custom range is swapped. view is day unless the address says method. Real life: ?period=custom&from=2026-12-05&to=2026-12-01 -> from 2026-12-01, to 2026-12-05.

```js
export function customReady(state) {
  return state.period !== 'custom' || Boolean(state.from && state.to);
}
```

customReady(state) -> true when the API can be asked: every named period, or a custom range with both days.

```js
export function reportHref(base, { period = DEFAULT_REPORT_PERIOD, from = null, to = null, view = 'day' } = {}) {
  const parts = [];
  if (period !== DEFAULT_REPORT_PERIOD) parts.push(`period=${encodeURIComponent(period)}`);
  if (period === 'custom' && from) parts.push(`from=${encodeURIComponent(from)}`);
  if (period === 'custom' && to) parts.push(`to=${encodeURIComponent(to)}`);
  if (view !== 'day') parts.push(`view=${encodeURIComponent(view)}`);
  return parts.length ? `${base}?${parts.join('&')}` : base;
}
function rangeQuery({ period = DEFAULT_REPORT_PERIOD, from = null, to = null } = {}) {
  let q = `period=${encodeURIComponent(period)}`;
  if (period === 'custom') q += `&from=${encodeURIComponent(from || '')}&to=${encodeURIComponent(to || '')}`;
  return q;
}
export function reportApiPath(kind, state) {
  return kind === 'unpaid' ? '/reports/unpaid' : `/reports/${kind}?${rangeQuery(state)}`;
}
export function reportCsvHref(kind, state) {
  return kind === 'unpaid' ? '/reports/unpaid/csv' : `/reports/${kind}/csv?${rangeQuery(state)}`;
}
```

PIECE 3: reportHref(base, state) -> a page address that keeps only what differs from the defaults. reportApiPath(kind, state) -> the API address. reportCsvHref(kind, state) -> the download address (the web app's own CSV route). Real life: month and day (the defaults) give plain /reports/payments.

```js
export function rangeLine(range) {
  if (!range || !range.from || !range.to) return '';
  return range.from === range.to ? formatNairobiDay(range.from) : `${formatNairobiDay(range.from)} to ${formatNairobiDay(range.to)}`;
}
```

PIECE 4: rangeLine(range) -> "Tue, 1 Dec 2026 to Wed, 9 Dec 2026", or '' without a range.

```js
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function barPercent(cents, biggest) {
  if (!Number.isFinite(cents) || cents <= 0 || !Number.isFinite(biggest) || biggest <= 0) return 0;
  return Math.max(3, Math.min(100, Math.round((cents / biggest) * 100)));
}
```

barPercent(cents, biggest) -> 0 to 100, at least 3 when there is money so a small row still shows a sliver.

```js
export function paymentsReportView(data) {
  const d = data && typeof data === 'object' ? data : {};
  const t = d.totals && typeof d.totals === 'object' ? d.totals : {};
  const orders = Number.isInteger(t.orders) ? t.orders : 0;
  const cents = Number.isInteger(t.cents) ? t.cents : 0;
  const days = Array.isArray(d.byDay) ? d.byDay : [];
  const methods = Array.isArray(d.byMethod) ? d.byMethod : [];
  const biggestMethod = methods.reduce((m, r) => Math.max(m, r.cents || 0), 0);
  return {
    empty: orders === 0,
    rangeText: rangeLine(d.range),
    tiles: [
      { label: 'Received', value: formatKes(cents), hint: plural(orders, 'paid order', 'paid orders') },
      { label: 'Paid orders', value: String(orders), hint: '' },
      { label: 'Average order', value: formatKes(Number.isInteger(t.averageCents) ? t.averageCents : 0), hint: '' },
    ],
    dayRows: days.map((r) => ({ key: r.day, label: formatNairobiDay(r.day), orders: plural(r.orders, 'order', 'orders'), amount: formatKes(r.cents) })),
    methodRows: methods.map((r) => ({
      key: r.method,
      label: methodLabel(r.method) || 'Not recorded',
      orders: plural(r.orders, 'order', 'orders'),
      amount: formatKes(r.cents),
      percent: barPercent(r.cents, biggestMethod),
    })),
  };
}
```

PIECE 5: paymentsReportView(data) -> { empty, tiles, dayRows, methodRows, rangeText } for the Payments report. Real life: 46 orders, KES 84,300 -> tiles Received KES 84,300, Paid orders 46, Average order KES 1,833.

```js
export function unpaidReportView(data) {
  const d = data && typeof data === 'object' ? data : {};
  const t = d.totals && typeof d.totals === 'object' ? d.totals : {};
  const count = Number.isInteger(t.count) ? t.count : 0;
  const rows = Array.isArray(d.rows) ? d.rows : [];
  const daysText = (n) => (n <= 0 ? 'today' : plural(n, 'day', 'days'));
  return {
    empty: count === 0,
    tiles: [
      { label: 'Waiting', value: plural(count, 'order', 'orders'), hint: '', attention: count > 0 },
      { label: 'Owed to you', value: formatKes(Number.isInteger(t.totalCents) ? t.totalCents : 0), hint: '' },
      { label: 'Oldest', value: count === 0 ? '-' : daysText(Number.isInteger(t.oldestDays) ? t.oldestDays : 0), hint: '' },
    ],
    rows: rows.map((r) => ({
      key: r.orderId,
      ref: r.orderRef,
      name: r.customerName || 'Customer',
      amount: formatKes(r.amountCents),
      days: Number.isInteger(r.days) ? r.days : 0,
      daysText: daysText(Number.isInteger(r.days) ? r.days : 0),
      saidPaid: r.saidPaid === true,
      row: r,
    })),
  };
}
```

PIECE 6: unpaidReportView(data) -> { empty, tiles, rows } for Unpaid orders. Each row has days text, a hint when the customer says they paid, and the ids the buttons need. Real life: 7 orders owing KES 12,400, the oldest waiting 5 days.

```js
export function categoriesReportView(data) {
  const d = data && typeof data === 'object' ? data : {};
  const t = d.totals && typeof d.totals === 'object' ? d.totals : {};
  const cats = Array.isArray(d.categories) ? d.categories : [];
  const biggest = cats.reduce((m, c) => Math.max(m, c.cents || 0), 0);
  return {
    empty: cats.length === 0,
    rangeText: rangeLine(d.range),
    tiles: [
      { label: 'Sold', value: formatKes(Number.isInteger(t.cents) ? t.cents : 0), hint: '' },
      { label: 'Items sold', value: String(Number.isInteger(t.units) ? t.units : 0), hint: '' },
    ],
    rows: cats.map((c) => ({ key: c.slug, label: c.name, units: plural(c.units, 'item', 'items'), amount: formatKes(c.cents), percent: barPercent(c.cents, biggest) })),
  };
}
```

PIECE 7: categoriesReportView(data) -> { empty, tiles, rows } for Sales by category, each row with a bar percent. Real life: Dresses KES 41,000 fills the bar, Shoes KES 22,500 is 55%.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a pill opens the wrong period -> compare REPORT_PERIOD_CHIPS with REPORT_PERIODS in reportRange.js on the API. Symptom: bars look empty -> check barPercent and that cents are numbers.

## If you only read this part

- **Why This File Exists:**   Every sentence, address and number on the three money report pages is a plain function here, so the pages stay thin and each rule is tested without a browser.
- **What It Solves:**   Real life: Amina opens /reports/payments?period=last_month&view=method and sees November by way of paying, with Till at 71% and a Download CSV link for the same month.
- **How To Use:**   1. const state = parseReportSearch(searchParams). 2. fetch reportApiPath("payments", state). 3. const view = paymentsReportView(data). 4. draw view with components.
