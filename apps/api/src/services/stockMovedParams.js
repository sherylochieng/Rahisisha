/**
 * FILE: apps/api/src/services/stockMovedParams.js   (Week 31 Day 2, Stock report tab B "What moved": safe words in)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/stockMovedParams.md : the guide for this file.
 *  - apps/api/src/controllers/stockMoved.controller.js : calls parseStockMovedQuery.
 *  - apps/api/src/services/stockMoved.service.js : receives the safe options.
 *  - apps/api/src/services/salesPeriods.js : PERIOD_SQL, the Nairobi-day windows these period words use.
 *  - apps/api/tests/stockMovedParams.test.js : the checks.
 *
 * WHY THIS FILE EXISTS: the What moved tab sends a period, a search word, a sort word, a category and a page. They are checked once here.
 * WHY IMPORTANT: the period word chooses a SQL window and the sort word chooses ORDER BY text; both must come only from allow-lists.
 * DANGER: add a period or sort word here without its SQL in salesPeriods.js or stockMoved.service.js and the report breaks or falls back.
 * WHAT IT SOLVES: ?period=month&sort=sold -> { period:'month', sort:'sold', ... }; ?period=forever -> the default 30d.
 *
 * SYSTEM DESIGN: layer = lib/params (pure functional core). Flow: What moved tab -> GET /v1/reports/stock/moved -> controller ->
 *      [parseStockMovedQuery] -> service -> Postgres. In: req.query. Out: { period, q, sort, category, page }. Never reads the database or throws.
 * SYSTEM DESIGN PRINCIPLE: validate at the edge; allow-lists; functional core; single source of truth for the words.
 * RULES: 1) period is 7d, 30d or month, else 30d. 2) sort is moved, sold, added or name, else moved. 3) q trimmed, cut to 60.
 *      4) category up to 80 characters ('none' = no category). 5) page whole number 1 to 1000, else 1. 6) first of a repeated word wins.
 * DECISIONS: only three periods (Today has too little to say; All time would scan the whole stock book). Bad words fall back instead of a 400.
 * WHERE USED: stockMoved.controller.js. TRADEOFFS: a typo is silently ignored.
 *
 * HOW TO USE: const options = parseStockMovedQuery(req.query);   // always safe
 * REUSE IN FUTURE PROJECTS: 1) Salon app "supplies used" report. 2) Farm marketplace "crops in and out". Checklist: this file, controller, service, test.
 * WHEN SOMETHING GOES WRONG: a period is ignored -> missing from STOCK_MOVED_PERIODS; a sort is ignored -> missing from ORDER_BY in the service.
 */

export const STOCK_MOVED_PAGE_SIZE = 20;
export const MAX_Q = 60;
export const MAX_PAGE = 1000;

// The periods this report offers (all exist in salesPeriods.js PERIOD_SQL). First = default is NOT used; DEFAULT_MOVED_PERIOD is.
export const STOCK_MOVED_PERIODS = ['7d', '30d', 'month'];
export const DEFAULT_MOVED_PERIOD = '30d';

// The sort words. moved = added + sold + lost (the most activity first).
export const STOCK_MOVED_SORTS = ['moved', 'sold', 'added', 'name'];

// first/text: ?page=1&page=2 arrives as an array; take the first, trimmed ('' for non-text).
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');

// parseStockMovedQuery(query): address words -> safe options. Never throws.
export function parseStockMovedQuery(query = {}) {
  const raw = query ?? {};
  const period = text(raw.period);
  const sort = text(raw.sort);
  const n = Number(text(raw.page));
  return {
    period: STOCK_MOVED_PERIODS.includes(period) ? period : DEFAULT_MOVED_PERIOD,
    q: text(raw.q).slice(0, MAX_Q),
    sort: STOCK_MOVED_SORTS.includes(sort) ? sort : STOCK_MOVED_SORTS[0],
    category: text(raw.category).slice(0, 80),
    page: Number.isInteger(n) && n >= 1 && n <= MAX_PAGE ? n : 1,
  };
}
