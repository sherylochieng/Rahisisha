/**
 * FILE: apps/api/src/services/customersParams.js   (Week 31 Day 2, Customers page: the address words)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/customersParams.md : the guide for this file.
 *  - apps/api/src/services/customers.service.js : receives the safe options.
 *  - apps/api/src/controllers/customers.controller.js : calls it with req.query and req.params.
 *  - apps/api/tests/customersParams.test.js : the checks.
 *  - apps/web/src/lib/customersView.js : the web twin of the words and the two day limits (a test keeps them equal).
 *
 * WHY THIS FILE EXISTS: the Customers page sends a filter, a search word, a sort word and a page. They are checked once here, and the two
 *      rules "new" and "gone quiet" are named once, so the API and the web use the same numbers.
 * WHY IMPORTANT: the sort word chooses ORDER BY text and the day limits go into SQL, so they must come only from fixed lists and constants.
 * DANGER: add a filter or sort word here without handling it in customers.service.js and it silently falls back. Change a day limit here and
 *      the web twin must change with it (the test fails if they differ).
 * WHAT IT SOLVES: ?filter=quiet&sort=recent gives { filter:'quiet', sort:'recent', ... }; ?sort=zzz becomes 'spent'.
 *
 * SYSTEM DESIGN: layer = lib/params (pure functional core). Flow: Customers page -> GET /v1/customers -> controller -> [parse] -> service ->
 *      Postgres. In: req.query. Out: { filter, q, sort, page }. Never reads the database or throws.
 * SYSTEM DESIGN PRINCIPLE: validate at the edge, allow-lists, single source of truth for the words and the day limits, functional core.
 * RULES: 1) filter is all, new, repeat or quiet, else all. 2) sort is spent, orders, recent or name, else spent. 3) q is trimmed and cut to 60.
 *      4) page is 1 to 1000, else 1. 5) the first of a repeated word wins. 6) a customer is NEW when their first paid order was fewer than
 *      CUSTOMER_NEW_DAYS ago and GONE QUIET when their last paid order was CUSTOMER_QUIET_DAYS or more ago.
 * DECISIONS: bad words fall back instead of a 400, like the other reports. The day limits are constants so a shop setting can replace them later.
 * HOW TO USE: parseCustomersQuery({ filter: 'quiet', page: '2' }) -> { filter:'quiet', q:'', sort:'spent', page:2 }.
 * REUSE IN FUTURE PROJECTS: 1) Salon app: clients who have not booked in 60 days. 2) Farm marketplace: buyers who stopped ordering. Copy this
 *      file; change the words and the day limits.
 * WHEN SOMETHING GOES WRONG: a sort does nothing -> the word is in this list but not in ORDER_BY in the service.
 *
 * EXPLAINED PIECE BY PIECE: constants, first/text, parseCustomersQuery, isCustomerId.
 */

// Rows per page. The web twin must equal it.
export const CUSTOMERS_PAGE_SIZE = 20;
export const MAX_Q = 60;
export const MAX_PAGE = 1000;

// A customer is NEW when their first paid order was fewer than this many days ago; GONE QUIET when the last was this many days ago or more.
export const CUSTOMER_NEW_DAYS = 30;
export const CUSTOMER_QUIET_DAYS = 60;

// The words the tiles and the sort box send. First = default.
export const CUSTOMER_FILTERS = ['all', 'new', 'repeat', 'quiet'];
export const CUSTOMER_SORTS = ['spent', 'orders', 'recent', 'name'];

// first/text: ?page=1&page=2 arrives as an array; take the first, trimmed ('' for non-text).
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');

// parseCustomersQuery(query): address words -> safe options. Never throws.
export function parseCustomersQuery(query = {}) {
  const raw = query ?? {};
  const filter = text(raw.filter);
  const sort = text(raw.sort);
  const n = Number(text(raw.page));
  return {
    filter: CUSTOMER_FILTERS.includes(filter) ? filter : CUSTOMER_FILTERS[0],
    q: text(raw.q).slice(0, MAX_Q),
    sort: CUSTOMER_SORTS.includes(sort) ? sort : CUSTOMER_SORTS[0],
    page: Number.isInteger(n) && n >= 1 && n <= MAX_PAGE ? n : 1,
  };
}

// isCustomerId(value): is this a real-looking uuid? A bad id is a 404, never a database error.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isCustomerId = (value) => typeof value === 'string' && UUID.test(value);
