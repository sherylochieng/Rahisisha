# route.js

**FILE: apps/web/src/app/(authed)/reports/payments/csv/route.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/app/(authed)/reports/payments/csv/route.js](../../../src/app/%28authed%29/reports/payments/csv/route.js) : the code itself.
- [apps/web/docs/src/app/reports.payments.csv.route.md](reports.payments.csv.route.md) : its own guide
- [apps/web/src/lib/csvProxy.js](../../../src/lib/csvProxy.js) : does the work
- [apps/web/src/lib/reportsView.js](../../../src/lib/reportsView.js) : parseReportSearch, customReady and reportApiPath
- [apps/web/src/app/(authed)/reports/payments/page.js](../../../src/app/%28authed%29/reports/payments/page.js) : the page with the Download CSV link

## WHY THIS FILE EXISTS

The address the Download CSV link opens for the payments report.

## WHY IMPORTANT

It is the only way the owner gets the report as a file for an accountant.

## DANGER

A custom range with a missing day must not reach the API (it would answer 400 anyway).

## WHAT IT SOLVES

Real life: Amina taps Download CSV and her phone saves the file.

## SYSTEM DESIGN PRINCIPLE

Thin shell, shared helper (DRY).

## SYSTEM DESIGN

Layer: route handler. Flow: phone -> [this route] -> csvProxy -> API. Must never: build CSV text itself.

## RULES

Same period words as the page; bad ones fall back to the month; custom needs both days.

## WHY IT IS USED

The page links here.

## PRACTICAL EXAMPLE

/reports/payments/csv?period=this_week

## DECISIONS

Reuse the page parser so the file always matches what the owner sees.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

None worth noting; the route is a few lines.

## HOW TO USE

Link to it with reportCsvHref.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: Takings and Unpaid deposits reports. 2. A school fee tracker: Fees received and Outstanding. Copy this file, change the words and the API path.

## WHEN SOMETHING GOES WRONG

400 text on screen -> the custom range is missing a day. Login page -> expired session.

## EXPLAINED PIECE BY PIECE

Read the address, check it, call csvProxy.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { csvProxy } from '../../../../../lib/csvProxy';
import { parseReportSearch, customReady, reportApiPath } from '../../../../../lib/reportsView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export async function GET(request) {
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const state = parseReportSearch(sp);
  // A custom range without both days is a mistake: say so instead of calling the API.
  if (!customReady(state)) return new Response('Pick both days first.', { status: 400 });
  const apiPath = reportApiPath('payments', state);
  return csvProxy(apiPath + (apiPath.includes('?') ? '&' : '?') + 'format=csv');
}
```

GET: reads the same period words as the page, checks them, and downloads the file. Real life: /reports/payments/csv?period=last_month -> the file for last month.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

400 text on screen -> the custom range is missing a day. Login page -> expired session.

## If you only read this part

- **Why This File Exists:**   The address the Download CSV link opens for the payments report.
- **What It Solves:**   Real life: Amina taps Download CSV and her phone saves the file.
- **How To Use:**   Link to it with reportCsvHref.
