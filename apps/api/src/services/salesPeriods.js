// =============================================================================
// FILE: apps/api/src/services/salesPeriods.js   (Week 30 Day 5, Overview and Sales)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/src/services/salesPeriods.md
//   Used by:  apps/api/src/services/salesStats.service.js (builds the SQL from these pieces),
//             apps/api/src/controllers/sales.controller.js (reads ?period= with parsePeriod)
//   Tested:   apps/api/tests/salesPeriods.test.js
//
// UPDATE (Week 31 Day 1, Sales page): a fifth word, 'all' (All time), was ADDED at the end of PERIODS with its own PERIOD_SQL entry.
//   Nothing else changed.
//
// WHY THIS FILE EXISTS: the Sales page lets the owner pick Today, Last 7 days, Last 30 days or This month. This file
//   is the ONE place that knows those four words and what each one means in SQL, so the controller and the service
//   cannot disagree.
// WHY IMPORTANT / DANGER: a day that starts at the wrong hour (UTC instead of Nairobi) moves late-evening sales to
//   the wrong day; the owner would see "yesterday's" sale as today's. All days here are NAIROBI days.
// WHAT IT SOLVES: Amina sells a dress at 23:30 on Thursday. It must count for Thursday, not Friday.
// SYSTEM DESIGN: service layer, a pure helper (functional core, no database). Flow:
//   browser -> GET /v1/sales?period=7d -> controller -> parsePeriod -> salesStats.service -> periodSql -> Postgres.
//   In: a word (or nothing). Out: a valid word, or null for a bad one; and fixed SQL strings.
//   It must never put the caller's text into SQL: the word only PICKS one of the fixed strings below.
// SYSTEM DESIGN PRINCIPLE: single source of truth (the four words live here only), least privilege (no user text in
//   SQL), functional core (pure, easy to test).
// RULES: default is 7d; an unknown word is refused (null), never guessed; every day is a Nairobi day.
// HOW TO USE: const period = parsePeriod(req.query.period); if (period === null) -> 400;
//   const { start, days } = PERIOD_SQL[period];  then use `${start}` and `${days}` inside a query.
// REUSE IN FUTURE PROJECTS: a salon app can reuse the same four periods for bookings; a farm marketplace for
//   harvest sales. Change the time zone string and nothing else.
// WHEN SOMETHING GOES WRONG: the numbers are one day out near midnight = the time zone string is wrong; a new period
//   is added in PERIODS but not in PERIOD_SQL = the controller accepts it and the query crashes (the test checks both
//   lists have the same words).
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   PERIODS     = the four words the owner may choose.
//   DEFAULT     = what we use when nothing is chosen.
//   parsePeriod = checks the word.
//   PERIOD_SQL  = for each word, the first day of the window and how many days it has.

// The words the Sales page may send. Real life: the four tabs above the numbers.
// (Week 31 Day 1, Sales page) 'all' = all time, from the day of the first counted order until today. The word is added at the END,
// so the order of the four tabs the owner already knows does not change.
export const PERIODS = ['today', '7d', '30d', 'month', 'all'];

// No word chosen: the last 7 days. Real life: the tab that is lit when the page opens.
export const DEFAULT_PERIOD = '7d';

// parsePeriod(value): missing or empty -> DEFAULT_PERIOD; an allowed word -> that word; anything else -> null.
// A repeated word (?period=a&period=b arrives as an array) is nonsense, so null.
// Real life: a clerk who sees a blank slip (use the usual), a valid choice (use it) or nonsense (send it back).
export function parsePeriod(value) {
  if (value === undefined || value === '') return DEFAULT_PERIOD;
  if (typeof value !== 'string') return null;
  return PERIODS.includes(value) ? value : null;
}

// TODAY_LOCAL: today's date on a Nairobi clock. Real life: the date written on the wall calendar in the shop.
const TODAY_LOCAL = `(now() AT TIME ZONE 'Africa/Nairobi')::date`;

// MONTH_START: the first day of this month, Nairobi time.
const MONTH_START = `date_trunc('month', now() AT TIME ZONE 'Africa/Nairobi')::date`;

// PERIOD_SQL: for each word, `start` (the first Nairobi day in the window) and `days` (how many days it covers).
// These are fixed strings written by us. The caller's word only picks a key; it is never pasted in.
// Real life: for "Last 7 days", start = 6 days ago and days = 7, so today is the 7th day.
const ALL_START = `COALESCE((SELECT MIN((created_at AT TIME ZONE 'Africa/Nairobi')::date) FROM orders WHERE status IN ('paid','packed','sent','delivered')), ${TODAY_LOCAL})`;

export const PERIOD_SQL = {
  today: { start: TODAY_LOCAL,                days: '1' },
  '7d':  { start: `(${TODAY_LOCAL} - 6)`,     days: '7' },
  '30d': { start: `(${TODAY_LOCAL} - 29)`,    days: '30' },
  month: { start: MONTH_START,                days: `(${TODAY_LOCAL} - ${MONTH_START} + 1)` },
  // (Week 31 Day 1) all time: the window starts on the Nairobi day of the shop's first counted order (today if there is none yet)
  // and lasts until today. The four counted statuses are written out here because salesStats.service.js imports THIS file
  // (importing back would be a circle); tests/salesPeriods.test.js checks the list stays equal to COUNTED_STATUSES.
  all:   { start: ALL_START,                  days: `(${TODAY_LOCAL} - ${ALL_START} + 1)` },
};
