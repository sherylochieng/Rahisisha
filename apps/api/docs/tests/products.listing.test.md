# products.listing.test.js: marketplace switch, filters, search and counts, with the database

**FILE:** `apps/api/tests/products.listing.test.js`   **Added in:** Week 30 Day 3, Products page, step 1
**RELATED FILES:** Code [products.listing.test.js](../../tests/products.listing.test.js) · tests [products.controller.js](../../src/controllers/products.controller.js) ([guide](../src/controllers/products.controller.md)), [productFilters.js](../../src/services/productFilters.js) ([guide](../src/services/productFilters.md)), [productCounts.service.js](../../src/services/productCounts.service.js) ([guide](../src/services/productCounts.service.md)), [products.routes.js](../../src/routes/products.routes.js) ([guide](../src/routes/products.routes.md)) · database [037 guide](../../../../docs/sql/migrations/037_product_marketplace_flag.md) · siblings [productFilters.test.js](../../tests/productFilters.test.js) ([guide](productFilters.test.md)), [products.listing.cross-tenant.test.js](../../tests/isolation/products.listing.cross-tenant.test.js) ([guide](isolation/products.listing.cross-tenant.test.md)) · helper [categoryKit.js](../../tests/helpers/categoryKit.js) (`signupTestShop`)

## 1. WHY THIS FILE EXISTS
The Products page needs a marketplace switch per product, filters, a search and counts for the pills. These 22 tests prove all of it against the real database.

## 2. WHY IMPORTANT
A wrong filter hides a sold-out product from the "restock" list or shows hidden products as visible; a wrong count makes a pill disagree with its list.

## 3. DANGER
1. `PATCH {listInMarketplace:false}` turned into "not sent" makes the switch impossible to turn off (tests 5, 11).
2. The summary route placed under `/:id` would answer 404 (test 1).
3. Counting a whole list is fragile (new shops start with sample products); this file searches for its own unique word.

## 4. WHAT IT SOLVES
The switch (default off, create, set, turn off, kept on other edits, bad value), every filter alone and combined (including the edge: exactly 3 is low, 4 is not), the search (case, code, `%`), paging through a filtered list, bad words (400), pill == list, and delete.

## 5. SYSTEM DESIGN
Layer: route-level test. Flow: supertest -> app -> `req.db` (one shop, row level security) -> Postgres. Scale: one test shop with 9 products. Never leaves assumptions for other tests: it builds its own shop.

## 6. SYSTEM DESIGN PRINCIPLE
"Each test file builds its own world", found by a unique search word. Single source of truth: pill == list.

## 7. RULES
No hard-coded phones; never count a whole list without the unique word (test 20 compares two answers from the same shop instead); never edit a test just to pass.

## 8. WHY IT IS USED / WHERE USED
`cd apps/api && npm test -- products.listing` and in CI.

## 9. PRACTICAL EXAMPLE
Wanjiru has 9 products. She taps "Low stock" and sees exactly the two with 3 or fewer; the pill said 2. Test 20 checks pill and list agree for every pill.

## 10. DECISIONS
Stock is set through the real variants API (PUT), the path the owner's form uses. The world has two edge products, `three` (3 left, low) and `four` (4 left, not low), because a deliberate break of `<=` to `<` slipped past the first version of the tests.

## 11. TRADEOFFS
+ Real database and real SQL. - Leaves one test shop behind (`scripts/reset-db.sh` clears it).

## 12. HOW TO USE
`cd apps/api && npm test -- products.listing` -> expect 22 passed. To add a filter: add a product to the world if needed, then a test with the exact names expected.

## 13. REUSE IN FUTURE PROJECTS
(a) Salon app: build a small world of services, filter it, compare pill with list. (b) Farm marketplace: same for crops. Copy `create`, `ask`, `names` and the beforeAll world; change the fields. Checklist: copy the test and its helper (`signupTestShop`), run `npm test -- <name>` first.

## 14. HOW TO USE THIS WHEN A TEST FAILS
| # | Test says | Who is hurt | First thing to check |
|---|---|---|---|
| 1 | summary needs login, answers 200 | owner: pills blank | route order in `products.routes.js` |
| 2 | made without switch = off | everyone: products public by mistake | column default (037) |
| 3 | created already on marketplace | owner: tick ignored | INSERT `$9` in `createProduct` |
| 4 | PATCH can switch on | owner | `listInMarketplace` in `ProductCreate` zod and UPDATE |
| 5 | PATCH can switch OFF (false) | owner: cannot undo | `?? null` (not `\|\| null`) in `updateProduct` |
| 6 | PATCH without it keeps it | owner: a price edit silently changes marketplace | COALESCE in UPDATE |
| 7 | non-boolean refused | developer | zod `z.boolean()` |
| 8 | list carries the flag | owner: switches show wrong | SELECT `p.list_in_marketplace` |
| 9 | show=visible | owner: hidden shown as visible | `FILTER_SQL` `$4` |
| 10 | show=hidden (draft+archived) | owner | `FILTER_SQL` `$4` |
| 11 | marketplace yes / no | owner | `FILTER_SQL` `$5` |
| 12 | stock=low incl. exactly 3 | owner: misses restock | `<= $8` boundary |
| 13 | stock=out | owner | `s.total <= 0` |
| 14 | stock=none | owner: "not counted" wrong | `s.product_id IS NULL` |
| 15 | filters combine | owner | each condition ANDed |
| 16 | search ignores capitals, part of name | owner | `ILIKE` and `likePattern` |
| 17 | search finds SKU | owner | `p.sku ILIKE $7` |
| 18 | `%` means the letter | owner: every product returned | escaping |
| 19 | paging through filtered list | owner with many products | cursor + filters together |
| 20 | pill == list | owner trusts the page | the rule differs between counts and filters |
| 21 | deleted leaves counts and list | owner | `deleted_at IS NULL` |
| 22 | bad word is a 400 naming field | developer | `parseProductFilters` details |

## 15. LINE BY LINE
```js
const WORD = `Lst${rand}`;
```
A unique word in every product name made here, so searches find only this file's products (a new shop also holds sample products).
```js
async function create(key, extra, stock) { ... }
```
Makes one product through `POST /v1/products` named `<WORD> <key>`, with a SKU from the key. If `stock` is a number it saves one stock row through `PUT /v1/products/:id/variants` (the real path); if `stock` is `undefined` no row is saved, which is exactly "stock not counted".
```js
const ask = (query = '') => request(app).get(`/v1/products?limit=100&q=${WORD}...`)
const names = (res) => res.body.data.map((p) => p.name.replace(`${WORD} `, '')).sort();
```
`ask` always adds the unique word. `names` turns a response into a sorted list of short keys, so each test compares plain lists like `['draft','low']`.
```js
await create('plenty', { status: 'active' }, 10);   // visible, off marketplace
await create('low',    { status: 'active', listInMarketplace: true }, 2);
await create('out',    { status: 'active' }, 0);
await create('none',   { status: 'active' });         // never counted
await create('draft',  { status: 'draft', listInMarketplace: true }, 10);
await create('archived', { status: 'archived' }, 5);
await create('50% off', ...); await create('three', ..., 3); await create('four', ..., 4);
```
Nine products, each a different case. Test 20 is the key one:
```js
expect(counts.low).toBe(await len('stock=low'));
```
The pill number must equal the number of rows its filter returns, for all seven pills.

## 16. WHEN SOMETHING GOES WRONG
- 404 on `/v1/products/summary`: the route is under `/:id`.
- "column list_in_marketplace does not exist": the test database was built before migration 037; run `scripts/reset-db.sh`.
- Test 12 fails only at the edge: someone changed `<=` to `<`.
- A name list is longer than expected: another file's products share the unique word (they should not).

## 17. IF YOU ONLY READ THIS PART
22 tests on the real database prove: the marketplace switch works both ways, each filter returns exactly the right products (including the edge at 3), the search is safe, and every pill number equals its list. If test 20 fails, the counts and the filters stopped sharing a rule.
