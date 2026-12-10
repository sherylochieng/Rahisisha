# reportRange.js

**FILE: apps/api/src/services/reportRange.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/services/reportRange.js](../../../src/services/reportRange.js) : the code itself.
- [apps/api/docs/src/services/reportRange.md](reportRange.md) : its own guide
- [apps/api/tests/reportRange.test.js](../../../tests/reportRange.test.js) : tested by
- [apps/api/src/controllers/reportsMoney.controller.js](../../../src/controllers/reportsMoney.controller.js) : turns a report request into a date range with parseReportRange
- [apps/api/src/services/manualPaymentParams.js](../../../src/services/manualPaymentParams.js) : reuses parseIsoDay and daysBetween for the Payments from/to filter
- [apps/web/src/lib/reportsView.js](../../../../web/src/lib/reportsView.js) : the web twin: the same period words (a test keeps them equal)

## WHY THIS FILE EXISTS

Every report needs "which days?". This turns the words This week, This month, Last month or Pick dates into one from-day and one to-day, in Nairobi time.

## WHY IMPORTANT

A report that starts a day late or ends a day early shows the wrong money. Nairobi is three hours ahead of UTC, so after 9pm the server's "today" is already tomorrow in Kenya.

## DANGER

1. Using the server's own date shifts every report near midnight. 2. A huge custom range (years) makes a slow query for one shop. 3. An impossible date such as 2026-02-31 must be refused, not rolled to March.

## WHAT IT SOLVES

Real life: it is 11pm on 31 December in Nairobi. This month still means December, not January.

## SYSTEM DESIGN PRINCIPLE

Functional core with the clock injected; validate at the edge; single source of truth for period words.

## SYSTEM DESIGN

Architecture: pure functional core (service layer, no database). Flow: controller -> [parseReportRange] -> { period, from, to } -> SQL BETWEEN.
  In: the query words and the current time. Out: ok with a range, or details of what is wrong. Must never: query the database or read the clock by itself (the time is passed in so tests can fix it).
  Scale: constant time; the 366-day limit keeps every report query small.

## RULES

1. Days are Nairobi calendar days, written YYYY-MM-DD. 2. This week starts on Monday. 3. A custom range needs both days, from not after to, and at most 366 days. 4. The default period is month.

## WHY IT IS USED

Called on every report request, and by the Payments list for its optional from and to.

## PRACTICAL EXAMPLE

parseReportRange({ period: 'last_month' }, new Date('2026-12-09T10:00:00Z')) -> { ok: true, value: { period: 'last_month', from: '2026-11-01', to: '2026-11-30' } }

## DECISIONS

Plain date arithmetic on UTC midnights instead of a date library: Kenya has no daylight saving, so adding three hours is exact and there is nothing to install.

## WHERE USED

reportsMoney.controller.js and manualPaymentParams.js.

## TRADEOFFS

Gain: no dependency, easy to test. Cost: this is Kenya-only; for a country with daylight saving, use a time zone library. Change it if you ever leave East Africa.

## HOW TO USE

const r = parseReportRange(req.query); if (!r.ok) return 400 with r.details; then use r.value.from and r.value.to as bound dates.

## REUSE IN FUTURE PROJECTS

1. A salon booking app in Kampala (also UTC+3): copy as is. 2. A school fee tracker in Lagos (UTC+1): change NAIROBI_OFFSET_HOURS to 1.
  Copy checklist: this file and reportRange.test.js; first test to run: reportRange.test.js.

## WHEN SOMETHING GOES WRONG

Symptom: a report is a day off near midnight. Cause: the offset or the "now" passed in. Look at nairobiToday and its test.
  Symptom: 400 on a custom range. Cause: missing day, wrong order, or more than 366 days; the details say which.

## EXPLAINED PIECE BY PIECE

Piece 1 the words. Piece 2 today in Nairobi. Piece 3 checking one day. Piece 4 counting days. Piece 5 the named periods. Piece 6 the parser.

PIECE 1: the period words. 'custom' means the owner picked from and to.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const REPORT_PERIODS = ['this_week', 'month', 'last_month', 'custom'];
export const DEFAULT_REPORT_PERIOD = 'month';
export const MAX_RANGE_DAYS = 366;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const NAIROBI_OFFSET_HOURS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;
```

Kenya is UTC+3 all year.

```js
const toText = (d) => d.toISOString().slice(0, 10);
```

Turn a UTC-midnight date into 'YYYY-MM-DD'.

```js
export function nairobiToday(now = new Date()) {
  return toText(new Date(now.getTime() + NAIROBI_OFFSET_HOURS * 60 * 60 * 1000));
}
```

PIECE 2: nairobiToday(now) -> today's date in Nairobi as 'YYYY-MM-DD'. Real life: 2026-12-31T21:30:00Z is already 1 January in Nairobi, so this returns 2027-01-01.

```js
export function parseIsoDay(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const d = new Date(`${text}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || toText(d) !== text ? null : text;
}
```

PIECE 3: parseIsoDay(text) -> the same text if it is a real calendar day, otherwise null. Real life: '2026-02-31' is refused (there is no 31 February); '2026-12-09' is kept.

```js
export function daysBetween(from, to) {
  return Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / DAY_MS) + 1;
}
```

PIECE 4: daysBetween(from, to) -> how many days the range covers, counting both ends. Real life: 2026-12-01 to 2026-12-01 is 1 day; 2026-12-01 to 2026-12-09 is 9 days.

```js
export function namedRange(period, today) {
  const t = new Date(`${today}T00:00:00Z`);
  if (period === 'this_week') {
    const sinceMonday = (t.getUTCDay() + 6) % 7;
    return { from: toText(new Date(t.getTime() - sinceMonday * DAY_MS)), to: today };
  }
  if (period === 'last_month') {
    const first = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 1, 1));
    const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 0));
    return { from: toText(first), to: toText(last) };
  }
  return { from: toText(new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1))), to: today };
}
```

PIECE 5: namedRange(period, today) -> { from, to } for a named period. Real life: today = Wednesday 2026-12-09: this_week = 2026-12-07 to 2026-12-09 (Monday to today), month = 2026-12-01 to 2026-12-09, last_month = 2026-11-01 to 2026-11-30.

```js
export function parseReportRange(query, now = new Date()) {
  const q = query && typeof query === 'object' ? query : {};
  const details = {};
  let period = DEFAULT_REPORT_PERIOD;
  if (q.period !== undefined && q.period !== '') {
    if (typeof q.period !== 'string' || !REPORT_PERIODS.includes(q.period)) {
      details.period = `period must be one of: ${REPORT_PERIODS.join(', ')}`;
    } else period = q.period;
  }
  if (Object.keys(details).length > 0) return { ok: false, details };

  if (period !== 'custom') return { ok: true, value: { period, ...namedRange(period, nairobiToday(now)) } };

  const from = parseIsoDay(q.from);
  const to = parseIsoDay(q.to);
  if (!from) details.from = 'from must be a real day written YYYY-MM-DD';
  if (!to) details.to = 'to must be a real day written YYYY-MM-DD';
  if (from && to) {
    if (from > to) details.to = 'to cannot be before from';
    else if (daysBetween(from, to) > MAX_RANGE_DAYS) details.to = `the range can be at most ${MAX_RANGE_DAYS} days`;
  }
  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, value: { period, from, to } };
}
```

PIECE 6: parseReportRange(query, now) -> { ok:true, value:{ period, from, to } } or { ok:false, details }. Real life: ?period=custom&from=2026-12-01&to=2026-12-05 -> that range; ?period=banana -> details.period says what is allowed.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a report is a day off near midnight. Cause: the offset or the "now" passed in. Look at nairobiToday and its test.
  Symptom: 400 on a custom range. Cause: missing day, wrong order, or more than 366 days; the details say which.

## If you only read this part

- **Why This File Exists:**   Every report needs "which days?". This turns the words This week, This month, Last month or Pick dates into one from-day and one to-day, in Nairobi time.
- **What It Solves:**   Real life: it is 11pm on 31 December in Nairobi. This month still means December, not January.
- **How To Use:**   const r = parseReportRange(req.query); if (!r.ok) return 400 with r.details; then use r.value.from and r.value.to as bound dates.
