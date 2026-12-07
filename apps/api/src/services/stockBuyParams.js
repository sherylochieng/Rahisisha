/**
 * FILE: apps/api/src/services/stockBuyParams.js   (Week 31 Day 2, Stock report tab C "What to buy": the address words)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/stockBuyParams.md : the guide for this file.
 *  - apps/api/src/services/stockBuy.service.js : receives the safe options.
 *  - apps/api/src/controllers/stockBuy.controller.js : calls it with req.query.
 *  - apps/api/tests/stockBuyParams.test.js : the checks.
 *  - apps/web/src/lib/stockBuyView.js : the web twin of the filter words (a test keeps them equal).
 *
 * WHY THIS FILE EXISTS: the What to buy tab can narrow the list to sold out sizes or running low sizes. That one word is checked here, once.
 * WHY IMPORTANT: it is the only input of the report, so it must never reach the database unchecked.
 * DANGER: add a filter word here without handling it in stockBuy.service.js and the list silently shows everything.
 * WHAT IT SOLVES: ?filter=out gives { filter: 'out' }; ?filter=zzz becomes 'all'.
 *
 * SYSTEM DESIGN: layer = lib/params (pure functional core). Flow: What to buy tab -> GET /v1/reports/stock/buy -> controller -> [parse] -> service
 *      -> Postgres. In: req.query. Out: { filter }. Never reads the database or throws.
 * SYSTEM DESIGN PRINCIPLE: validate at the edge, allow-list, functional core, single source of truth for the words.
 * RULES: 1) filter is all, out or low; anything else is all. 2) the first of a repeated word wins.
 * DECISIONS: a bad word falls back instead of returning 400, like the other report endpoints.
 * HOW TO USE: parseStockBuyQuery({ filter: 'low' }) -> { filter: 'low' }.
 * REUSE IN FUTURE PROJECTS: 1) Salon app "supplies to reorder". 2) Farm marketplace "seed to restock". Copy this file, change the words.
 * WHEN SOMETHING GOES WRONG: a filter does nothing -> the word is missing from STOCK_BUY_FILTERS or from the service.
 *
 * EXPLAINED PIECE BY PIECE: STOCK_BUY_FILTERS, first, parseStockBuyQuery.
 */

// The words the filter pills send. First = default.
export const STOCK_BUY_FILTERS = ['all', 'out', 'low'];

// first: ?filter=a&filter=b arrives as an array; take the first, trimmed ('' for non-text).
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');

// parseStockBuyQuery(query): address words -> safe options. Never throws.
// Real life: { filter: ['low', 'out'] } -> { filter: 'low' }; { filter: 'zzz' } -> { filter: 'all' }.
export function parseStockBuyQuery(query = {}) {
  const filter = text((query ?? {}).filter);
  return { filter: STOCK_BUY_FILTERS.includes(filter) ? filter : STOCK_BUY_FILTERS[0] };
}
