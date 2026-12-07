/**
 * FILE: apps/api/src/services/salesProductsParams.js   (Week 31 Day 1, Sales page: products table, address words)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/salesProductsParams.md : the guide for this file.
 *  - apps/api/src/services/salesProducts.service.js : builds the SQL from the options returned here.
 *  - apps/api/src/controllers/salesProducts.controller.js : calls parseSalesProductsQuery with req.query.
 *  - apps/api/src/services/salesPeriods.js : parsePeriod, the period words (today, 7d, 30d, month, all).
 *  - apps/api/src/services/todayParams.js : the same "safe words" idea and likePattern for the search word.
 *  - apps/api/tests/salesProductsParams.test.js : checks every rule here.
 *  - apps/web/src/lib/salesView.js : the web copy of the sort words (a web test keeps both lists equal).
 *
 * WHY THIS FILE EXISTS: GET /v1/sales/products takes ?period=&q=&sort=&category=&page=. Everything in an address bar is untrusted.
 *      This pure file turns it into a small safe set of options, so the SQL only ever sees allowed words.
 * WHY IMPORTANT: the sort word goes into an ORDER BY. A visitor's own text there would be an injection hole. Every sort here is
 *      picked from a fixed list; the search word and category are only ever bound parameters.
 * DANGER: never put a raw query value into SQL text. A new sort is added HERE (the list), then mapped in salesProducts.service.js.
 * WHAT IT SOLVES: ?period=30d&sort=profit&q=dress&page=2 -> { period:'30d', sort:'profit', q:'dress', category:'', page:2 }.
 *      A typo such as sort=drop table becomes the default sort.
 *
 * SYSTEM DESIGN: layer = service helper (pure, no database, no clock). Flow: Owner phone -> Sales page -> GET /v1/sales/products?...
 *      -> controller -> [parseSalesProductsQuery] -> options -> salesProducts.service -> Postgres (RLS). In: req.query.
 *      Out: { period, q, sort, category, page } or { error } when the period word is unknown. Never throws or touches the database.
 * SYSTEM DESIGN PRINCIPLE: allow-list validation, lenient parsing for sort/page/category (old bookmarks keep working), strict for
 *      the period (the same rule as /v1/sales), functional core.
 * RULES: 1) period: missing means 7d (the default); an unknown word is an error (the controller answers 400).
 *      2) sort is one of sales, sold, profit, name; anything else is sales. 3) q is trimmed and cut to 60 characters.
 *      4) category is a slug of at most 80 characters ('none' = no category). 5) page is a whole number from 1 to 1000, else 1.
 * DECISIONS: default sort is "sales" (most money in), because it works even when no cost prices are saved yet.
 * WHERE USED: salesProducts.controller.js. TRADEOFFS: a typo in sort silently shows the default instead of an error.
 *
 * HOW TO USE: const parsed = parseSalesProductsQuery(req.query); if (parsed.error) -> 400; else readSalesProducts(db, parsed).
 * REUSE IN FUTURE PROJECTS: any report table with a period, search, sort and pages. Salon app: rows = services, sorts = bookings,
 *      revenue, name. School fee tracker: rows = classes. Checklist: this file, its test, the service that maps each sort to SQL.
 * WHEN SOMETHING GOES WRONG: a sort has no effect -> its word is missing from SALES_PRODUCT_SORTS or from the service ORDER map.
 *      Page always 1 -> page was not a whole number from 1 to 1000.
 *
 * EXPLAINED PIECE BY PIECE: the constants, small text helpers, then parseSalesProductsQuery.
 */

import { parsePeriod } from './salesPeriods.js';

// SALES_PRODUCTS_PAGE_SIZE: rows per page. Real life: 20 products on the screen, then page numbers.
export const SALES_PRODUCTS_PAGE_SIZE = 20;

// MAX_Q / MAX_PAGE: longest search word and highest page number we accept.
export const MAX_Q = 60;
export const MAX_PAGE = 1000;

// SALES_PRODUCT_SORTS: the sort words. The FIRST is the default.
//   sales = most money in, sold = most units, profit = most profit (products with no cost price go last), name = A to Z.
export const SALES_PRODUCT_SORTS = ['sales', 'sold', 'profit', 'name'];

// first(value): Express gives an array when a word repeats; take the first. text(value): a trimmed string or ''.
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');

// parseSalesProductsQuery(query): the address words -> safe options. Never throws.
// Real life: { period: 'abc' } -> { error: 'period' } so the controller can answer 400 like /v1/sales does.
export function parseSalesProductsQuery(query = {}) {
  const raw = query ?? {};
  const period = parsePeriod(first(raw.period));
  if (period === null) return { error: 'period' };

  const sortWord = text(raw.sort);
  const pageNumber = Number(text(raw.page));
  return {
    period,
    q: text(raw.q).slice(0, MAX_Q),
    sort: SALES_PRODUCT_SORTS.includes(sortWord) ? sortWord : SALES_PRODUCT_SORTS[0],
    category: text(raw.category).slice(0, 80),
    page: Number.isInteger(pageNumber) && pageNumber >= 1 && pageNumber <= MAX_PAGE ? pageNumber : 1,
  };
}
