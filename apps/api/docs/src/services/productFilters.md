# productFilters.js: what "visible", "hidden", "low" and a search word mean

**FILE:** `apps/api/src/services/productFilters.js`   **Added in:** Week 30 Day 3, Products page, step 1
**RELATED FILES:** Code [productFilters.js](../../../src/services/productFilters.js) · used by [products.controller.js](../../../src/controllers/products.controller.js) ([guide](../controllers/products.controller.md)) · shares its rules with [productCounts.service.js](../../../src/services/productCounts.service.js) ([guide](productCounts.service.md)) · stock label in [stockSummary.service.js](../../../src/services/stockSummary.service.js) ([guide](stockSummary.service.md)) · low line `LOW_STOCK_AT` in [stockLabel.js](../../../src/utils/stockLabel.js) · tested by [productFilters.test.js](../../../tests/productFilters.test.js) ([guide](../../tests/productFilters.test.md)), [products.listing.test.js](../../../tests/products.listing.test.js) ([guide](../../tests/products.listing.test.md)), [products.listing.cross-tenant.test.js](../../../tests/isolation/products.listing.cross-tenant.test.js) ([guide](../../tests/isolation/products.listing.cross-tenant.test.md)) · database [037 guide](../../../../../docs/sql/migrations/037_product_marketplace_flag.md)

## 1. WHY THIS FILE EXISTS
The owner's Products page can be narrowed: only what buyers can see, only what is hidden, only what is on the marketplace, only what is low, sold out or not counted, and a search by name or code. This file is the ONE place that says what those words mean: it checks what the browser sent and holds the SQL pieces.

## 2. WHY IMPORTANT
The pills show numbers ("Low stock 3") and the list behind each pill must show exactly 3. That stays true only if the counts and the list use the very same rules, so both import them from here.

## 3. DANGER IF IT IS WRONG OR OMITTED
1. Values must go into the query as parameters (`$4`...`$8`), never glued into the SQL text. A search of `'; DROP TABLE products; --` stays plain text.
2. The search word must have `%` and `_` escaped, or a search for "50%" matches everything.
3. If you copy the low/sold-out rule into another query, the pill and the list drift apart and the owner stops trusting the page.

## 4. WHAT IT SOLVES
"Show me what I need to restock" and "find the blouse" without opening each product. Real life: Wanjiru has 60 products; she taps "Sold out" and sees only those 2.

## 5. SYSTEM DESIGN
```
Phone -> Products page -> GET /v1/products?show=hidden&stock=low&q=blouse
   -> products.controller.js -> parseProductFilters()      <- THIS FILE
   -> SQL = FILTER_SQL + STOCK_TOTALS_JOIN                 <- THIS FILE
   -> Postgres (row level security keeps it to ONE shop)
```
Layer: service (pure rules plus SQL text; no database calls here). In: the query string (all text). Out: `{ ok:true, filters }` or `{ ok:false, details }`. Must never: touch the database or decide which shop's data is visible (row level security does that). Depended on by: the list and the counts. Scale: the stock join is built per shop (RLS limits it), so 10,000 shops cost each the same as 1. Bad input: a 400 naming the field. Two requests at once: reads only.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell (the parser is pure and tested without a database); single source of truth and DRY (words and SQL once); defence in depth (narrow words, parameters, row level security).

## 7. RULES
1. `show`: `visible` (status active) or `hidden` (draft or archived).
2. `marketplace`: `yes` or `no`.
3. `stock`: `low` (1 to `LOW_STOCK_AT` in total), `out` (0 in total and stock rows exist), `none` (no stock rows: "not counted").
4. `q`: trimmed, at most 60 letters; empty means no search.
5. A word not in the list is a 400 naming the field, never ignored.

## 8. WHY IT IS USED
`listProducts` calls it for every list request; the counts use the same SQL pieces and the same rules.

## 9. PRACTICAL EXAMPLE
`?show=visible&stock=low` -> `{ ok:true, filters:{ show:'visible', marketplace:null, stock:'low', q:null } }`. `?stock=empty` -> `{ ok:false, details:{ stock:'Use low, out or none' } }`.

## 10. DECISIONS
- Hidden = draft OR archived (one pill, not two): the owner only needs "buyers can see it" or "cannot".
- Low/out/none judged on the TOTAL across sizes, like `countStockAttention` and the public "Only N left". Rejected: "any size is low" (the pill would disagree with the dashboard card).
- Unknown words are refused (400), not ignored: a typo in the web app shows up in testing instead of silently showing everything.

## 11. WHERE USED
`products.controller.js` (`listProducts`), `productCounts.service.js` (the join), the three test files.

## 12. TRADEOFFS
+ One rule, tested alone. - `ILIKE '%word%'` cannot use an index: fine for one shop's few hundred products; a marketplace-wide search would need a trigram index.

## 13. HOW TO USE
```js
const r = parseProductFilters(req.query);
if (!r.ok) return res.status(400).json({ data:null, error:{ code:'validation', message:'Request validation failed', details:r.details } });
const f = r.filters;
db.query(`SELECT ... FROM products p ${STOCK_TOTALS_JOIN} WHERE p.deleted_at IS NULL ${FILTER_SQL}`,
  [/* $1..$3 are yours */, f.show, f.marketplace, f.stock, likePattern(f.q), LOW_STOCK_AT]);
```
Parameters `$4` to `$8` are reserved for `FILTER_SQL`; your own must be `$1` to `$3` (as the list uses `$1` cursor, `$2` limit, `$3` category). To add a word: add it to the list at the top, add the SQL branch, add a valid and an invalid test.

## 14. REUSE IN FUTURE PROJECTS
(a) Salon app: filter services by "online booking on/off" and a name search. Copy `parseProductFilters`, rename the three word lists and the table. (b) Farm marketplace: filter crops by "in season", "sold out". Same shape. Snippet for another project: `const r = parseFilters(req.query, { status: ['open','closed'] })`. Checklist: copy this file and `productFilters.test.js`, rename fields, keep the escaping and the parameters; first test: `npm test -- productFilters`. Rahisisha-specific: `LOW_STOCK_AT`, "hidden = not active". General: the rest.

## 15. LINE BY LINE
```js
export const SHOW_WORDS = ['visible', 'hidden'];
export const MARKETPLACE_WORDS = ['yes', 'no'];
export const STOCK_WORDS = ['low', 'out', 'none'];
```
The allowed answers, one list per filter, exported so tests and the web side use the same words. A new word is one edit here.
```js
export const MAX_SEARCH_LENGTH = 60;
```
A cap so a giant string never reaches the database.
```js
function pick(value, allowed) {
  if (value === undefined || value === '') return null;
  if (typeof value !== 'string') return undefined;
  return allowed.includes(value) ? value : undefined;
}
```
Three answers: `null` = not asked (missing or empty), the word = valid, `undefined` = asked but not allowed. An array (`?show=a&show=b`) is "not a string", so it is refused instead of guessed.
```js
export function parseProductFilters(query = {}) { ... }
```
Calls `pick` for `show`, `marketplace`, `stock`; collects every bad field into `details` (so the page can show all mistakes at once); handles `q`: must be text, trimmed, at most 60 letters, empty after trimming means no search. If any detail exists it returns `{ ok:false, details }`, else `{ ok:true, filters:{ show, marketplace, stock, q } }`.
```js
export function likePattern(q) {
  if (q === null || q === undefined) return null;
  return `%${q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}
```
Puts a backslash in front of `\`, `%` and `_` so they mean themselves, then wraps the word in `%...%` (matches anywhere in the name). `null` stays `null` so the SQL condition is skipped. Example: `50%` becomes `%50\%%`.
```js
export const STOCK_TOTALS_JOIN = `LEFT JOIN ( SELECT product_id, SUM(GREATEST(stock, 0)) AS total FROM product_variants WHERE deleted_at IS NULL GROUP BY product_id ) s ON s.product_id = p.id`;
```
Glues "total in stock" to each product (alias `s`). `GREATEST(stock, 0)` counts negatives as 0, like `stockSummary.service.js`. A product with no stock rows gets no match, so `s.product_id` is NULL: that IS the "not counted" test. `LEFT JOIN` keeps such products in the list.
```js
export const FILTER_SQL = `AND ($4::text IS NULL OR ...) AND ($5 ...) AND ($6 ...) AND ($7 ...)`;
```
Four optional sieves. Each is "true unless asked": a `NULL` parameter lets everything through. `$4` show, `$5` marketplace, `$6` stock, `$7` search pattern (name or SKU, `ILIKE`), `$8` the low line.

## 16. WHEN SOMETHING GOES WRONG
- Pill says 3, list has 2: a rule was copied elsewhere; make it import from here.
- A search for "50%" returns everything: `likePattern` lost its escaping (test 13 of `productFilters.test.js` fails).
- Every list call is a 400 after a web change: the web sends a word not in the lists; compare with the three exported lists.
- SQL error mentioning `$6` or `$8`: the caller passed fewer than eight parameters.

## 17. IF YOU ONLY READ THIS PART
This file is the dictionary for the Products page filters: the allowed words, the tidy-up of the search, and the SQL for each. Change a meaning here once and the list and the pill numbers both follow. Never write the values into the SQL; always pass them as parameters.


---

## UPDATE (Week 30 Day 5): sort newest / oldest

Added to [productFilters.js](../../../src/services/productFilters.js), nothing removed:
- `SORT_WORDS = ['newest','oldest']` and `DEFAULT_SORT = 'newest'`.
- `SORT_SQL`: for each word, the cursor condition and the matching `ORDER BY`. The cursor is still the last product's id; the SQL looks up that product's `created_at` and compares `(created_at, id)` as a pair. The id breaks ties. The caller's word only picks a key; it is never pasted into SQL, so there is no injection.
- `parseProductFilters` now also returns `sort` (default `newest`) and refuses other words with `details.sort = 'Use newest or oldest'`.

Real life: Amina adds a dress. With the old id order it could be page 5; now it is first. Tapping Oldest first shows her first-ever product first.

LINE BY LINE: `($1::uuid IS NULL OR (p.created_at, p.id) < (SELECT cp.created_at, cp.id FROM products cp WHERE cp.id = $1::uuid))` means: no cursor, take everything; with a cursor, take products that come after that product in the chosen direction. `ORDER BY p.created_at DESC, p.id DESC` is the same direction.

When something goes wrong: page 2 repeats a product = comparison direction and ORDER BY disagree. Page 2 is empty = the cursor product does not exist (bad bookmark).
