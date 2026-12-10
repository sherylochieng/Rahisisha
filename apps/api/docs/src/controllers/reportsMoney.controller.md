# reportsMoney.controller.js

**FILE: apps/api/src/controllers/reportsMoney.controller.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/controllers/reportsMoney.controller.js](../../../src/controllers/reportsMoney.controller.js) : the code itself.
- [apps/api/docs/src/controllers/reportsMoney.controller.md](reportsMoney.controller.md) : its own guide
- [apps/api/tests/reportsMoney.happy-path.test.js](../../../tests/reportsMoney.happy-path.test.js) : tested by (two shops, CSV, bad input, no cookie)
- [apps/api/src/routes/reports.routes.js](../../../src/routes/reports.routes.js) : mounts GET /payments, /unpaid and /sales-categories
- [apps/api/src/services/paymentsReport.service.js](../../../src/services/paymentsReport.service.js) : the Payments numbers
- [apps/api/src/services/unpaidReport.service.js](../../../src/services/unpaidReport.service.js) : the Unpaid orders list
- [apps/api/src/services/salesCategories.service.js](../../../src/services/salesCategories.service.js) : the category totals
- [apps/api/src/services/reportRange.js](../../../src/services/reportRange.js) : parseReportRange (which days)
- [apps/api/src/utils/csv.js](../../../src/utils/csv.js) : toCsv and csvFileName for ?format=csv
- [apps/web/src/lib/reportsView.js](../../../../web/src/lib/reportsView.js) : the web side that calls these three URLs

## WHY THIS FILE EXISTS

Three reports answer money questions: what came in, who still owes, and what kind of product earns. This is the thin HTTP layer in front of them, with the CSV download.

## WHY IMPORTANT

It is where a bad request is refused politely, where the CSV file headers are set, and where a shop's numbers leave the server.

## DANGER

1. Without the mount behind requireAuth and withTenant (in app.js), anyone could read a shop's takings. 2. A CSV built without the helper could run a hostile customer name as a spreadsheet formula.
  3. Caching these answers could show an owner yesterday's money, so they are no-store.

## WHAT IT SOLVES

Real life: Amina presses Download CSV on Unpaid orders; her browser saves unpaid-orders.csv that opens cleanly in Excel.

## SYSTEM DESIGN PRINCIPLE

Separation of concerns (parse, read, shape), defence in depth (auth, row level security, validation), DRY (one range parser, one CSV helper).

## SYSTEM DESIGN

Architecture: controller layer (thin). Flow: Reports page or download link -> Next.js -> GET /v1/reports/... -> requireAuth + withTenant -> [this controller] -> service -> Postgres (RLS).
  In: the query words. Out: { data, error } JSON, or a CSV file when ?format=csv. Must never: hold SQL, or trust a date it has not parsed.
  Scale: each call is one or two small grouped queries limited to 366 days or 200 rows; 10,000 shops never see each other's rows.

## RULES

1. Read only. 2. Bad query words answer 400 in the usual validation shape. 3. Every answer is no-store. 4. Money is cents in JSON and shillings with two decimals in CSV.

## WHY IT IS USED

The Reports pages and their CSV download links call these three handlers.

## PRACTICAL EXAMPLE

GET /v1/reports/payments?period=month -> { data: { range, totals, byDay, byMethod }, error: null }
  GET /v1/reports/payments?period=custom&from=2026-12-01&to=2026-12-05&format=csv -> a text/csv file

## DECISIONS

One controller file for the three money reports (each handler is short and they share the CSV and range code) instead of three nearly identical files.

## WHERE USED

apps/api/src/routes/reports.routes.js.

## TRADEOFFS

Gain: shared helpers in one place. Cost: one file with three handlers. If it grows past about 250 lines, split by report.

## HOW TO USE

Mounted at /v1/reports. Send the cookie. ?period=this_week|month|last_month|custom (+ from and to), ?format=csv.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: /reports/takings and /reports/unpaid-deposits. 2. A school fee tracker: /reports/fees-received and /reports/outstanding.
  Copy checklist: this file, the three services, reportRange.js, csv.js; first test to run: reportsMoney.happy-path.test.js.

## WHEN SOMETHING GOES WRONG

Symptom: 400 on a custom range. Cause: missing or backwards days, or more than 366 days; the details name the field.
  Symptom: 401. Cause: no cookie. Symptom: CSV opens with strange letters. Cause: the byte order mark was removed from csv.js.

## EXPLAINED PIECE BY PIECE

refuse builds the 400 reply. sendCsv sends a file. kes turns cents into shillings for CSV. Then one handler per report.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { parseReportRange } from '../services/reportRange.js';
import { readPaymentsReport } from '../services/paymentsReport.service.js';
import { readUnpaidReport } from '../services/unpaidReport.service.js';
import { readSalesByCategory } from '../services/salesCategories.service.js';
import { toCsv, csvFileName } from '../utils/csv.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const refuse = (res, message, details) =>
  res.status(400).json({ data: null, error: { code: 'validation', message, ...(details ? { details } : {}) } });
```

refuse(res, message, details): the usual 400 shape used across the API.

```js
const kes = (cents) => (Number(cents) / 100).toFixed(2);
```

kes(cents) -> '3500.00'. CSV shows shillings as a plain number so a spreadsheet can add the column up.

```js
function sendCsv(res, name, text) {
  res.set('Cache-Control', 'no-store');
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${name}"`);
  res.send(text);
}
```

sendCsv(res, name, text): send a downloadable file. Real life: the browser saves it as payments_2026-12-01_to_2026-12-09.csv.

```js
const wantsCsv = (req) => req.query.format === 'csv';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export async function getPaymentsReport(req, res) {
  const r = parseReportRange(req.query);
  if (!r.ok) return refuse(res, 'Request validation failed', r.details);
  const { period, from, to } = r.value;
  const report = await readPaymentsReport(req.db, { from, to });

  if (wantsCsv(req)) {
    const rows = report.byDay.map((d) => ({ day: d.day, orders: d.orders, kes: kes(d.cents) }));
    return sendCsv(res, csvFileName('payments', from, to), toCsv(
      [{ key: 'day', label: 'Day' }, { key: 'orders', label: 'Paid orders' }, { key: 'kes', label: 'Received (KES)' }],
      rows,
    ));
  }
  res.set('Cache-Control', 'no-store');
  res.json({ data: { range: { period, from, to }, ...report }, error: null });
}
```

HANDLER 1: GET /v1/reports/payments  (money received, by day and by method)

```js
export async function getUnpaidReport(req, res) {
  const report = await readUnpaidReport(req.db);

  if (wantsCsv(req)) {
    const rows = report.rows.map((o) => ({
      ref: o.orderRef, name: o.customerName, phone: o.customerPhone, days: o.days, said: o.saidPaid ? 'Yes' : 'No', kes: kes(o.amountCents),
    }));
    return sendCsv(res, csvFileName('unpaid-orders'), toCsv(
      [
        { key: 'ref', label: 'Order' }, { key: 'name', label: 'Customer' }, { key: 'phone', label: 'Phone' },
        { key: 'days', label: 'Days waiting' }, { key: 'said', label: 'Customer says they paid' }, { key: 'kes', label: 'Amount (KES)' },
      ],
      rows,
    ));
  }
  res.set('Cache-Control', 'no-store');
  res.json({ data: report, error: null });
}
```

HANDLER 2: GET /v1/reports/unpaid  (orders waiting for payment, oldest first)

```js
export async function getSalesCategories(req, res) {
  const r = parseReportRange(req.query);
  if (!r.ok) return refuse(res, 'Request validation failed', r.details);
  const { period, from, to } = r.value;
  const report = await readSalesByCategory(req.db, { from, to });
  res.set('Cache-Control', 'no-store');
  res.json({ data: { range: { period, from, to }, ...report }, error: null });
}
```

HANDLER 3: GET /v1/reports/sales-categories  (what kind of product earns most)

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: 400 on a custom range. Cause: missing or backwards days, or more than 366 days; the details name the field.
  Symptom: 401. Cause: no cookie. Symptom: CSV opens with strange letters. Cause: the byte order mark was removed from csv.js.

## If you only read this part

- **Why This File Exists:**   Three reports answer money questions: what came in, who still owes, and what kind of product earns. This is the thin HTTP layer in front of them, with the CSV download.
- **What It Solves:**   Real life: Amina presses Download CSV on Unpaid orders; her browser saves unpaid-orders.csv that opens cleanly in Excel.
- **How To Use:**   Mounted at /v1/reports. Send the cookie. ?period=this_week|month|last_month|custom (+ from and to), ?format=csv.
