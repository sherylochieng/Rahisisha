# reportsInterest.controller.js

**FILE: apps/api/src/controllers/reportsInterest.controller.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/controllers/reportsInterest.controller.js](../../../src/controllers/reportsInterest.controller.js) : the code itself.
- [apps/api/docs/src/controllers/reportsInterest.controller.md](reportsInterest.controller.md) : its own guide
- [apps/api/src/services/interestReport.service.js](../../../src/services/interestReport.service.js) : the data
- [apps/api/src/services/reportRange.js](../../../src/services/reportRange.js) : parseReportRange
- [apps/api/src/routes/reports.routes.js](../../../src/routes/reports.routes.js) : mounts it
- [apps/api/tests/interest.happy-path.test.js](../../../tests/interest.happy-path.test.js) : tests it
- [apps/web/src/lib/interestView.js](../../../../web/src/lib/interestView.js) : reads this answer

## WHY THIS FILE EXISTS

The owner endpoint for the Interest and visits report.

## WHY IMPORTANT

The Overview tile and the report page both read it.

## DANGER

It must sit behind requireAuth and withTenant (the reports mount does). It must answer no-store so numbers are never stale.

## WHAT IT SOLVES

Real life: Amina opens Reports, Interest and visits, last month.

## SYSTEM DESIGN PRINCIPLE

Separation of concerns (HTTP here, rules in reportRange, SQL in the service).

## SYSTEM DESIGN

Layer: controller. Flow: web page -> /v1/reports/interest -> requireAuth, withTenant -> [getInterestReport] -> service -> Postgres.
  In: period (and from, to). Out: { data: { range, totals, byDay, topProducts } }. Must never: build SQL or skip the range checks.

## RULES

Same period rules as the money reports. A bad range is a 400 with details.

## WHY IT IS USED

The Interest and visits page and the Overview tile.

## PRACTICAL EXAMPLE

GET /v1/reports/interest?period=last_month

## DECISIONS

A separate small controller file rather than growing reportsMoney.controller.js: interest is not money.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: each file does one job. Cost: one more file.

## HOW TO USE

router.get("/interest", asyncHandler(getInterestReport));

## REUSE IN FUTURE PROJECTS

1. A salon booking app: count taps on Book and Call and the bookings made. 2. A farm produce marketplace: count taps on Contact farmer and orders. Copy the file, rename the event words.

## WHEN SOMETHING GOES WRONG

Symptom: 400. Cause: a custom range without two real days, or longer than 366 days. Symptom: 401. Cause: not logged in.

## EXPLAINED PIECE BY PIECE

Read the range, ask the service, answer JSON.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { parseReportRange } from '../services/reportRange.js';
import { readInterestReport } from '../services/interestReport.service.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export async function getInterestReport(req, res) {
  // Step 1: the same period words as the money reports.
  const r = parseReportRange(req.query);
  if (!r.ok) {
    return res.status(400).json({ data: null, error: { code: 'validation', message: 'Request validation failed', details: r.details } });
  }
  const { period, from, to } = r.value;
  // Step 2: count. Never cached: an owner refreshing wants the newest taps.
  const report = await readInterestReport(req.db, { from, to });
  res.set('Cache-Control', 'no-store');
  res.json({ data: { range: { period, from, to }, ...report }, error: null });
}
```

getInterestReport: GET /v1/reports/interest?period=month (or period=custom&from=YYYY-MM-DD&to=YYYY-MM-DD)

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: 400. Cause: a custom range without two real days, or longer than 366 days. Symptom: 401. Cause: not logged in.

## If you only read this part

- **Why This File Exists:**   The owner endpoint for the Interest and visits report.
- **What It Solves:**   Real life: Amina opens Reports, Interest and visits, last month.
- **How To Use:**   router.get("/interest", asyncHandler(getInterestReport));
