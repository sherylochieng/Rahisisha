**FILE: apps/api/src/services/salesPeriods.js**

RELATED FILES
- [salesPeriods.js](../../../src/services/salesPeriods.js) the code
- [salesStats.service.js](../../../src/services/salesStats.service.js) builds its SQL from `PERIOD_SQL`, guide [salesStats.service.md](salesStats.service.md)
- [sales.controller.js](../../../src/controllers/sales.controller.js) reads `?period=` with `parsePeriod`, guide [sales.controller.md](../controllers/sales.controller.md)
- [salesPeriods.test.js](../../../tests/salesPeriods.test.js) tests, guide [salesPeriods.test.md](../../tests/salesPeriods.test.md)

## WHY THIS FILE EXISTS
The Sales page has four tabs: Today, Last 7 days, Last 30 days, This month. This file is the one place that knows those four words and what each means in SQL.

## WHY IMPORTANT / DANGER
A day that starts at the wrong hour (UTC instead of Nairobi) moves late-evening sales to the wrong day. Amina would see Thursday 23:30's sale on Friday. Every day here is a Nairobi day.

## WHAT IT SOLVES
Thursday 23:30 sale counts for Thursday. "Last 7 days" always means today and the 6 days before it, so the chart has exactly 7 bars.

## SYSTEM DESIGN
Layer: service, pure helper (functional core). Flow: `browser -> GET /v1/sales?period=7d -> controller -> parsePeriod -> salesStats.service -> PERIOD_SQL -> Postgres`. In: a word. Out: a valid word, or `null` for a bad one, plus fixed SQL strings. It never pastes the caller's text into SQL: the word only picks a key. Same for 1 shop or 10,000 shops. Principles: single source of truth, least privilege, functional core.

## RULES
Default is `7d`. An unknown or repeated word is refused (`null`), never guessed. Every day is a Nairobi day.

## HOW TO USE
```js
const period = parsePeriod(req.query.period);   // '7d' when missing
if (period === null) return res.status(400).json({ ... });
const { start, days } = PERIOD_SQL[period];     // fixed SQL strings
```

## REUSE IN FUTURE PROJECTS
1. Salon booking app: same four tabs for bookings. Copy the file, change nothing but the time zone if needed.
2. Farm marketplace: harvest sales per week. Copy, add a `season` period by adding to `PERIODS` and `PERIOD_SQL`.
Copy checklist: this file and its test. First test to run: `npm test -- salesPeriods`. Rahisisha-specific: the Nairobi time zone. General: everything else.

## LINE BY LINE
```js
export const PERIODS = ['today', '7d', '30d', 'month'];
```
The four words the owner may choose. The tabs on the page use the same words.
```js
export function parsePeriod(value) { if (value === undefined || value === '') return DEFAULT_PERIOD; if (typeof value !== 'string') return null; return PERIODS.includes(value) ? value : null; }
```
Nothing chosen: the usual (7d). A repeated word arrives as an array in Express, so not a string: refused. Otherwise the word must be in the list, case sensitive.
```js
const TODAY_LOCAL = `(now() AT TIME ZONE 'Africa/Nairobi')::date`;
```
`now()` is a moment. `AT TIME ZONE` shows it as a Nairobi clock time. `::date` keeps only the day. Real life: the date on the wall calendar in the shop.
```js
'7d': { start: `(${TODAY_LOCAL} - 6)`, days: '7' }
```
Start is 6 days before today, and the window has 7 days, so today is the 7th. `month` starts on the 1st and its length is today minus the 1st, plus 1.

## WHEN SOMETHING GOES WRONG
- Numbers a day out near midnight: the time zone string.
- A new word in `PERIODS` but not in `PERIOD_SQL`: the page crashes for that tab. Test 4 in [salesPeriods.test.md](../../tests/salesPeriods.test.md) catches it.

## IF YOU ONLY READ THIS PART
Four words, default 7d, bad words refused, every day is a Nairobi day.

---

## UPDATE (Week 31 Day 1, Sales page): the word "all"
*Added, nothing removed.* `PERIODS` now ends with `all` (All time). Its `PERIOD_SQL` window starts on the Nairobi day of the first counted order (today if there is none) and lasts until today. The four counted statuses are written out in that SQL, because `salesStats.service.js` imports this file (a circle otherwise); test 6 keeps the list equal to `COUNTED_STATUSES`. **Goes wrong:** All time starts on the wrong day -> the status list differs (test 6).
