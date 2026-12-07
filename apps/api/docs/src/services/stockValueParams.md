**FILE: apps/api/src/services/stockValueParams.js** (Week 31 Day 2, Stock report tab A)

RELATED FILES
- [stockValueParams.js](../../../src/services/stockValueParams.js) : the code.
- [stockValue.service.md](stockValue.service.md) : receives the safe options.
- [stockValue.controller.md](../controllers/stockValue.controller.md) : calls it.
- [stockValueParams.test.md](../../tests/stockValueParams.test.md) : the checks.

## WHY THIS FILE EXISTS
The Money in stock tab sends a search word, sort word, category and page in its address. They are checked once here so the service only sees clean values.

## WHY IMPORTANT
A sort word that reached SQL unchecked would be an injection hole. The allow-list is the only source of sort words.

## DANGER
Add a sort word here without its fixed ORDER BY text in the service and the list falls back or breaks.

## WHAT IT SOLVES
`?sort=value&category=dresses&page=2` gives `{ sort:'value', category:'dresses', page:2 }`; `?sort=drop table` gives sort `value`.

## SYSTEM DESIGN
Layer: lib/params (pure functional core). `Stock report -> GET /v1/reports/stock/value -> controller -> [parseStockValueQuery] -> service -> Postgres`. In req.query, out `{ q, sort, category, page }`. Never reads the database or throws. Constant work for 1 or 10,000 shops.

## SYSTEM DESIGN PRINCIPLE
Validate at the edge; allow-lists; functional core; single source of truth for sort words.

## RULES
1. sort is value, units or name, else value. 2. q trimmed, cut to 60. 3. category text up to 80 ('none' means no category). 4. page whole number 1 to 1000, else 1. 5. The first of a repeated word wins.

## DECISIONS / TRADEOFFS
Bad words fall back to defaults instead of a 400, so a hand-edited address never breaks the page. A typo in a sort word is silently ignored.

## HOW TO USE (worked example)
```js
parseStockValueQuery({ sort: 'units', page: '2', q: ' dress ' });
// { q: 'dress', sort: 'units', category: '', page: 2 }
```

## REUSE IN FUTURE PROJECTS
1. Salon app, value of supplies on the shelf: rename the sort words. 2. Farm marketplace, crops in store: same shape. Checklist: this file, controller, service, test; change STOCK_VALUE_SORTS.

## LINE BY LINE
```js
export const STOCK_VALUE_SORTS = ['value', 'units', 'name'];
```
The only words allowed; the first is the default.
```js
const first = (value) => (Array.isArray(value) ? value[0] : value);
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');
```
Express turns repeated words into arrays; take the first and trim; non-text becomes ''.
```js
export function parseStockValueQuery(query = {}) { ... }
```
Builds `{ q, sort, category, page }` with the rules above; never throws.

## WHEN SOMETHING GOES WRONG
A new sort word is ignored: add it to STOCK_VALUE_SORTS and to ORDER_BY in the service.

## IF YOU ONLY READ THIS PART
Checks the address once: three sort words, safe page, short search.
