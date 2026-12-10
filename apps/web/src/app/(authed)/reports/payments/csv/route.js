// =============================================================================
// FILE: apps/web/src/app/(authed)/reports/payments/csv/route.js   (Week 31 Day 4, the payments report CSV download)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/reports.payments.csv.route.md  its own guide
//   apps/web/src/lib/csvProxy.js  does the work
//   apps/web/src/lib/reportsView.js  parseReportSearch, customReady and reportApiPath
//   apps/web/src/app/(authed)/reports/payments/page.js  the page with the Download CSV link
//
// WHY THIS FILE EXISTS
//   The address the Download CSV link opens for the payments report.
//
// WHY IMPORTANT
//   It is the only way the owner gets the report as a file for an accountant.
//
// DANGER
//   A custom range with a missing day must not reach the API (it would answer 400 anyway).
//
// WHAT IT SOLVES
//   Real life: Amina taps Download CSV and her phone saves the file.
//
// SYSTEM DESIGN
//   Layer: route handler. Flow: phone -> [this route] -> csvProxy -> API. Must never: build CSV text itself.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin shell, shared helper (DRY).
//
// RULES
//   Same period words as the page; bad ones fall back to the month; custom needs both days.
//
// WHY IT IS USED
//   The page links here.
//
// PRACTICAL EXAMPLE
//   /reports/payments/csv?period=this_week
//
// DECISIONS
//   Reuse the page parser so the file always matches what the owner sees.
//
// WHERE USED
//   See RELATED FILES.
//
// TRADEOFFS
//   None worth noting; the route is a few lines.
//
// HOW TO USE
//   Link to it with reportCsvHref.
//
// REUSE IN FUTURE PROJECTS
//   1. A salon booking app: Takings and Unpaid deposits reports. 2. A school fee tracker: Fees received and Outstanding. Copy this file, change the words and the API path.
//
// WHEN SOMETHING GOES WRONG
//   400 text on screen -> the custom range is missing a day. Login page -> expired session.
//
// EXPLAINED PIECE BY PIECE
//   Read the address, check it, call csvProxy.
// =============================================================================

import { csvProxy } from '../../../../../lib/csvProxy';
import { parseReportSearch, customReady, reportApiPath } from '../../../../../lib/reportsView';

// GET: reads the same period words as the page, checks them, and downloads the file.
// Real life: /reports/payments/csv?period=last_month -> the file for last month.
export async function GET(request) {
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const state = parseReportSearch(sp);
  // A custom range without both days is a mistake: say so instead of calling the API.
  if (!customReady(state)) return new Response('Pick both days first.', { status: 400 });
  const apiPath = reportApiPath('payments', state);
  return csvProxy(apiPath + (apiPath.includes('?') ? '&' : '?') + 'format=csv');
}
