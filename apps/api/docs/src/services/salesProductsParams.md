# **apps/api/src/services/salesProductsParams.js**: safe address words for the Sales products table

*(Week 31 Day 1, Sales page)*

**RELATED FILES**
- [apps/api/src/services/salesProductsParams.js](../../../src/services/salesProductsParams.js): the code this guide explains.
- [salesProducts.service.md](salesProducts.service.md): builds the SQL from these options.
- [salesProducts.controller.md](../controllers/salesProducts.controller.md): calls the parser.
- [salesPeriods.md](salesPeriods.md): the period words. [todayParams.md](todayParams.md): the same idea for Today.
- Test: [salesProductsParams.test.md](../../tests/salesProductsParams.test.md). Web copy of the sort words: `apps/web/src/lib/salesView.js`.

## WHY THIS FILE EXISTS
`GET /v1/sales/products` takes `?period=&q=&sort=&category=&page=`. Whatever is typed in an address bar is untrusted; this pure file turns it into a small safe set of options.

## WHY IMPORTANT
The sort word goes into an `ORDER BY`. Here every sort comes from a fixed list; the search word and category are only ever bound values.

## DANGER
Never put a raw query value into SQL. A new sort is added here, then mapped in `salesProducts.service.js`, then added to the website list.

## WHAT IT SOLVES
`?period=30d&sort=profit&q=dress&page=2` becomes `{ period:'30d', sort:'profit', q:'dress', category:'', page:2 }`. `sort=drop table` becomes `sales`.

## SYSTEM DESIGN
Layer: service helper (pure). Flow: `Owner phone -> Sales page -> GET /v1/sales/products -> controller -> [parseSalesProductsQuery] -> service -> Postgres (RLS)`. In: `req.query`. Out: the options, or `{ error: 'period' }`. Never throws or touches the database. One shop or 10,000: a few string checks.

## SYSTEM DESIGN PRINCIPLE
Allow-list validation; lenient for sort, page and category (old bookmarks keep working); strict for the period (same rule as `/v1/sales`); functional core.

## RULES
1. Missing period means 7d; an unknown word is an error (the controller answers 400). 2. Sort is `sales`, `sold`, `profit` or `name`, else `sales`. 3. `q` trimmed and cut to 60. 4. Category kept, cut to 80 (`none` = no category). 5. Page is a whole number 1 to 1000, else 1.

## THE SORT WORDS
| Word | Meaning |
|---|---|
| sales (default) | most money in |
| sold | most units |
| profit | most profit; products with no cost price go last |
| name | A to Z |

## LINE BY LINE
```js
export const SALES_PRODUCTS_PAGE_SIZE = 20; export const MAX_Q = 60; export const MAX_PAGE = 1000;
```
Rows per page, longest search, highest page.
```js
export const SALES_PRODUCT_SORTS = ['sales', 'sold', 'profit', 'name'];
```
The allow-list; the first word is the default (works even when no cost prices exist yet).
```js
const first = (v) => (Array.isArray(v) ? v[0] : v);  const text = (v) => (typeof first(v) === 'string' ? first(v).trim() : '');
```
Express gives an array for a repeated word and an object for `?q[x]=1`; `text` accepts only strings.
```js
const period = parsePeriod(first(raw.period)); if (period === null) return { error: 'period' };
```
Reuses the one period parser, so `/v1/sales` and this table agree.
```js
return { period, q, sort, category, page };
```
Each word is checked against its rule and falls back to a default.

## HOW TO USE
`const parsed = parseSalesProductsQuery(req.query); if (parsed.error) /* 400 */; else await readSalesProducts(req.db, parsed);`

## REUSE IN FUTURE PROJECTS
- Salon app "services sold": sorts = revenue, bookings, name. - Farm marketplace "produce sold": sorts = revenue, kilos, name.
- Checklist: this file, its test, the service that maps each sort to SQL, the website word list. First test: `tests/salesProductsParams.test.js`.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where | Fix |
|---|---|---|---|
| A sort does nothing | word missing from the allow-list or the service ORDER map | `SALES_PRODUCT_SORTS`, `ORDER_BY` | add it in both |
| Always page 1 | page not a whole number 1 to 1000 | rule 5 | send a valid page |
| 400 on a good address | period not in `PERIODS` | `salesPeriods.js` | add the word |

## IF YOU ONLY READ THIS PART
Untrusted address in, safe options out. Sorts come from a fixed list; the search is only ever a bound value.
