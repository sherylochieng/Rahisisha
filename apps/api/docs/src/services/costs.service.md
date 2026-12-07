**FILE: apps/api/src/services/costs.service.js** (Week 31 Day 2, Add costs quick list)

RELATED FILES
- [costs.service.js](../../../src/services/costs.service.js) : the code this guide explains.
- [costsParams.md](costsParams.md) : the safe values it receives.
- [salesStats.service.md](salesStats.service.md) : COUNTED_STATUSES, the one list of counted statuses.
- [variants.service.md](variants.service.md) : where a size's cost is normally edited.
- [costs.controller.md](../controllers/costs.controller.md) : calls it with req.db.
- [costs.happy-path.test.md](../../tests/costs.happy-path.test.md), [costs.cross-tenant.test.md](../../tests/isolation/costs.cross-tenant.test.md) : the checks.

## WHY THIS FILE EXISTS
Profit needs a cost price, and many sales were made before one was typed. This file lists products sold without a cost and saves the costs you type: on the product's sizes (for future sales) and, if you want, on the past sales too, so Sales profit shows straight away.

## WHY IMPORTANT
It writes money data in bulk. It only ever fills blanks, never changes a cost that exists, and is all-or-nothing.

## DANGER
- `db` must be `req.db`, or one shop could change another's costs.
- Remove a `cost_cents IS NULL` guard and a save overwrites costs you typed carefully.
- Remove BEGIN/COMMIT and a failure in the middle leaves a half-saved list.
- Remove the status filter and unpaid orders get costs.

## WHAT IT SOLVES
Floral dress sold 24 times with no cost. You type 1200 once; its 24 past sales get cost 1200 and Sales profit appears.

## SYSTEM DESIGN
Layer: service. Flow: `/costs page -> GET or POST /v1/costs -> controller -> [costs.service] -> Postgres (RLS)`. In: db plus safe values. Out: `{ items, list }` or `{ results }`. Never reads req, sends HTTP or accepts a shop id. 1 shop vs 10,000: grouped query, 20 rows a page, a save touches at most 50 products; RLS keeps shops apart. Two saves at once: each UPDATE only fills rows still NULL, so nothing is changed twice.

## SYSTEM DESIGN PRINCIPLE
Defence in depth (RLS plus guards), idempotency, transaction (all or nothing), single source of truth (COUNTED_STATUSES), parameterised queries.

## RULES
1. Only counted statuses (paid, packed, sent, delivered). 2. Only lines with no cost. 3. Only sizes with no cost get the new cost. 4. Products are matched by saved name. 5. The product used is the oldest live one with that name. 6. A product with no sizes cannot hold a cost for future sales: `futureReady` is false so the page tells you to open the product.

## DECISIONS
Costs live on sizes (migration 043), so no migration and no pg_dump are needed. Backfill is optional so you can choose future sales only.

## TRADEOFFS
Past sales get today's cost, so profit is an estimate if the real cost changed. Two products with the same name are one row; change when order lines get a product id.

## HOW TO USE (worked example)
```js
const list = await readMissingCosts(req.db, { page: 1 });
// { items: [{ name:'Floral dress', units:24, priceCents:260000, futureReady:true }], list:{ total:1, page:1, pages:1, pageSize:20 } }
const saved = await saveCosts(req.db, [{ name: 'Floral dress', costCents: 120000 }], true);
// { results: [{ name:'Floral dress', variantsUpdated:3, linesFilled:24, futureReady:true }] }
```

## REUSE IN FUTURE PROJECTS
1. Salon app: services sold without a supply cost; same grouped list, same fill-the-blanks update. 2. Farm marketplace: crops sold without a farm-gate cost. Checklist: this file, params, controller, routes, three tests; rename table and column names. Rahisisha-specific: KES cents, order lines storing names.

## LINE BY LINE
```js
export function shapeMissingCosts(rows = []) { ... }
```
Turns database rows into plain answers (`units`, `priceCents`, `futureReady`). Pure, so it is tested without a database.
```js
SELECT oi.product_name, SUM(oi.quantity), (ARRAY_AGG(oi.unit_price_cents ORDER BY o.created_at DESC))[1], EXISTS(...) , COUNT(*) OVER ()
```
One grouped query: units sold, the latest unit price (what the page shows), whether a live product with this name has live sizes (futureReady), and the total number of products for page numbers. `ORDER BY units DESC` puts the biggest sellers first because they hurt profit most.
```js
if (result.rows.length === 0 && current > 1) { ... }
```
A page past the end (you just filled the last item) moves to the last page instead of showing nothing.
```js
async function saveOne(db, { name, costCents }, backfill)
```
Finds the oldest live product with the name; `UPDATE product_variants ... WHERE cost_cents IS NULL` fills blank sizes only; counts the live sizes for `futureReady`; with backfill, `UPDATE order_items ... FROM orders ... WHERE status = ANY(counted) AND cost_cents IS NULL AND product_name = $3`.
```js
export async function saveCosts(db, items, backfill = false)
```
BEGIN, loop `saveOne`, COMMIT; on any error ROLLBACK and rethrow. Result per product: `variantsUpdated`, `linesFilled`, `futureReady`.

## WHEN SOMETHING GOES WRONG
- List empty but Sales says cost is missing: statuses differ (COUNTED_STATUSES) or the request lacked the shop connection.
- `linesFilled` is 0: lines already had costs, or the name differs (spelling, renamed product).
- 500 on save: the transaction rolled back, nothing changed; read the server log.

## IF YOU ONLY READ THIS PART
Lists counted sales with no cost; saves fill blanks only, in one transaction, on sizes (future) and optionally on past sales.
