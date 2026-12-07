/**
 * FILE: apps/api/src/services/stockValueParams.js   (Week 31 Day 2, Stock report tab A "Money in stock": safe words in)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/stockValueParams.md : the guide for this file.
 *  - apps/api/src/controllers/stockValue.controller.js : calls parseStockValueQuery.
 *  - apps/api/src/services/stockValue.service.js : receives the safe options.
 *  - apps/api/src/services/todayParams.js : likePattern lives there (the search word is turned into a safe pattern in the service).
 *  - apps/api/tests/stockValueParams.test.js : the checks.
 *
 * WHY THIS FILE EXISTS: the Stock report page sends a search word, a sort word, a category and a page number in its address. They are
 *      checked here once so the service only gets clean values.
 * WHY IMPORTANT: a sort word that reached SQL unchecked would be an injection hole. The allow-list below is the only source of sort words.
 * DANGER: add a sort word here without adding its fixed ORDER BY text in the service and the list silently falls back or crashes.
 * WHAT IT SOLVES: ?sort=value&category=dresses&page=2 -> { sort:'value', category:'dresses', page:2 }; ?sort=drop%20table -> sort 'value'.
 *
 * SYSTEM DESIGN: layer = lib/params (pure functional core). Flow: Stock report page -> GET /v1/reports/stock/value -> controller ->
 *      [parseStockValueQuery] -> service -> Postgres. In: req.query. Out: { q, sort, category, page }. Never reads the database or throws.
 *      One shop or 10,000: constant work.
 * SYSTEM DESIGN PRINCIPLE: validate at the edge; allow-lists; functional core; single source of truth for the sort words.
 * RULES: 1) sort is value, units or name; anything else is value. 2) q is trimmed and cut to 60 characters. 3) category is text up to 80
 *      characters ('none' = no category). 4) page is a whole number 1 to 1000, else 1. 5) the first of a repeated word is used.
 * DECISIONS: invalid words fall back to defaults instead of a 400, like the Sales products list, so a hand-edited address never breaks the page.
 * WHERE USED: stockValue.controller.js. TRADEOFFS: a typo in a sort word is silently ignored (the page shows the default).
 *
 * HOW TO USE: const options = parseStockValueQuery(req.query);   // always safe
 * REUSE IN FUTURE PROJECTS: 1) Salon app "supplies value" report: rename sort words. 2) Farm marketplace "crops in store": same shape.
 *      Checklist: this file, controller, service, test; change STOCK_VALUE_SORTS.
 * WHEN SOMETHING GOES WRONG: a new sort word is ignored -> it is missing from STOCK_VALUE_SORTS or from ORDER_BY in the service.
 *
 * EXPLAINED PIECE BY PIECE: constants, first/text helpers, parseStockValueQuery.
 */

// Rows per page (the web page uses the same number; a web test compares them).
export const STOCK_VALUE_PAGE_SIZE = 20;
export const MAX_Q = 60;
export const MAX_PAGE = 1000;

// The only sort words. value = money tied up at cost, units = how many on the shelf, name = A to Z.
export const STOCK_VALUE_SORTS = ['value', 'units', 'name'];

// first(value): ?page=1&page=2 arrives as an array; take the first.
const first = (value) => (Array.isArray(value) ? value[0] : value);
// text(value): a trimmed string or ''.
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');

// parseStockValueQuery(query): address words -> safe options. Never throws.
export function parseStockValueQuery(query = {}) {
  const raw = query ?? {};
  const sortWord = text(raw.sort);
  const n = Number(text(raw.page));
  return {
    q: text(raw.q).slice(0, MAX_Q),
    sort: STOCK_VALUE_SORTS.includes(sortWord) ? sortWord : STOCK_VALUE_SORTS[0],
    category: text(raw.category).slice(0, 80),
    page: Number.isInteger(n) && n >= 1 && n <= MAX_PAGE ? n : 1,
  };
}
