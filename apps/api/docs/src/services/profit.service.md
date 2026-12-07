# profit.service.js: profit and best earners

**File:** `apps/api/src/services/profit.service.js`
**Guide:** `apps/api/docs/src/services/profit.service.md`
**Added:** Week 30 Day 7 (Batch C3)

**RELATED FILES**
- [profit.service.js](../../../src/services/profit.service.js): the code
- [profit.controller.md](../controllers/profit.controller.md): checks period and limit, calls this
- [salesPeriods.md](salesPeriods.md): the period windows (today, 7d, 30d, month)
- [salesStats.service.md](salesStats.service.md): the revenue side and the list of counted statuses
- [sales.routes.md](../routes/sales.routes.md): `GET /v1/sales/profit`
- [profit.shape.test.md](../../tests/profit.shape.test.md), [profit.happy-path.test.md](../../tests/profit.happy-path.test.md), [profit.cross-tenant.test.md](../../tests/isolation/profit.cross-tenant.test.md): the tests
- [043_cost_price.md](../../../../../docs/sql/migrations/043_cost_price.md): added `order_items.cost_cents`

## WHY THIS FILE EXISTS
Each sale line remembers what the item cost on the day it was sold (Batch C2). This file adds those lines up into "how much did I really make, and which products earn most?".

## WHY IMPORTANT
It turns cost prices into decisions about what to restock and what to stop buying. A wrong sum sends the owner to buy the wrong stock.

## DANGER
- A sale line with NO cost must never count as a cost of 0. That would show its whole price as profit. Such lines are left out of profit and counted in `missingCost`.
- Only paid, packed, sent and delivered orders count (the same list the Sales page uses).
- Money is whole cents.
- It is the owner's private view. Never expose it on a public route.

## WHAT IT SOLVES (real life)
This month you sold 16 floral dresses (price 1,500, cost 900). The answer says: floral dress KES 9,600 profit, total profit, margin 40%, and "2 products have sales with no cost yet".

## SYSTEM DESIGN
Layer: service, a database read plus a pure shaping function (functional core, imperative shell).
`Owner phone -> web Overview card -> GET /v1/sales/profit -> requireAuth -> withTenant -> profit.controller -> [profit.service] -> Postgres (RLS)`
- In: `db` (shop-scoped), `period`, `limit`. Out: `{ period, profitCents, countedSalesCents, marginPercent, topEarners[], missingCost{products, units} }`.
- Must never open its own connection, read another shop or invent a cost.
- 1 shop vs 10,000 shops: one grouped query over one shop's lines in a window; RLS keeps shops apart. Read only, so two requests at once are fine.

## SYSTEM DESIGN PRINCIPLE
Functional core (`shapeProfit` is pure), single source of truth (periods and statuses imported), defence in depth (RLS plus shop-scoped connection), honest data (unknown stays unknown).

## RULES
1. Count only counted-status orders inside the period window (Nairobi dates).
2. Profit of a line = (unit price - cost) x quantity, only when the cost is set. It can be negative.
3. Margin = profit / sales of the same costed lines, whole percent. No costed sales gives `null`.
4. Products are grouped by the name saved on the sale line.
5. `topEarners` = products with at least one costed unit, biggest profit first, name breaks ties.
6. `missingCost` = sold products with units that have no cost, and those units.

## DECISIONS
- Group by product name because `order_items` stores the name as a snapshot and has no product id (same as the Sales page's best sellers). Cost: renaming a product splits it into two lines in this report.
- Leave uncosted lines out and report them, instead of assuming 0.
- Shape the rows in JS so the maths can be tested without a database.

## TRADEOFFS
Gain: honest, simple, one query. Cost: profit starts only from sales made after costs were entered; older sales and hand-made orders have no cost. Change when owners want to back-fill old sales.

## LINE BY LINE
```js
const localDate = (column) => `(${column} AT TIME ZONE 'Africa/Nairobi')::date`;
```
Turns a timestamp into the Nairobi calendar date, so "today" means the owner's day, not UTC's.

```js
export function shapeProfit(rows, limit = 5) {
  const products = rows.map((r) => ({ name: String(r.name), sold: Number(r.sold) || 0, ... }));
```
One entry per product. `Number(...) || 0` because Postgres returns bigint sums as text, and an odd row must never crash the report.

```js
const costed = products.filter((p) => p.countedUnits > 0);
const profitCents = costed.reduce((sum, p) => sum + p.profitCents, 0);
const countedSalesCents = costed.reduce(...);
```
Only products with at least one costed unit take part. Total profit and the sales those same lines made.

```js
const marginPercent = countedSalesCents > 0 ? Math.round((profitCents / countedSalesCents) * 100) : null;
```
Margin is of the SALES of the costed lines (what shops call margin). `null` while nothing has a cost, so the screen can say "no cost yet" instead of "0%".

```js
.sort((a, b) => b.profitCents - a.profitCents || a.name.localeCompare(b.name))
.slice(0, limit)
```
Biggest profit first; the name breaks ties so the list never jumps around between refreshes. The limit cuts the list but not the totals.

```js
const missing = products.filter((p) => p.sold > p.countedUnits);
```
A product is missing a cost when it sold more units than it has costed units. That includes a product with no cost at all and one with only some costed units (the Hat).

```sql
SUM(oi.quantity) FILTER (WHERE oi.cost_cents IS NOT NULL)
SUM(oi.quantity::bigint * (oi.unit_price_cents - oi.cost_cents)) FILTER (WHERE oi.cost_cents IS NOT NULL)
```
The `FILTER` is the heart of the honesty rule: a missing cost (NULL) is excluded from every sum. `::bigint` stops a big total from overflowing a 32-bit number. A real cost of 0 is NOT NULL, so it counts.

```sql
WHERE o.status = ANY($1::text[]) AND date >= w.s AND date < w.s + w.d
```
Only counted statuses, only inside the window. The statuses go in as a parameter, never glued into the text.

## HOW TO USE
```js
import { readProfit } from '../services/profit.service.js';
const view = await readProfit(req.db, 'month', 5);
```

## REUSE IN FUTURE PROJECTS
1. Salon booking app: profit per service from booking lines that copy the materials cost. Rename `order_items` to `booking_items` and `product_name` to `service_name`; keep `shapeProfit` unchanged.
2. Farm marketplace: profit per crop from sale lines that copy the buying price per kg.
Specific to Rahisisha: Nairobi dates, order statuses, cents. General: snapshot the cost on the line, never assume 0. Checklist: this file, `salesPeriods.js`, a cost column on the line table, the three test files.

## WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Profit looks too high | a cost of 0 saved by mistake | `order_items.cost_cents` | a missing cost must be NULL |
| A product is missing from the list | none of its units had a cost | `missingCost` | enter the cost, future sales will count |
| Differs from the Sales page | Sales page counts all lines; this counts costed lines only | `countedSalesCents` | expected |
| 500 error | migration 043 not run | server log | run `043_cost_price.sql` |

## IF YOU ONLY READ THIS PART
Costed lines only, never assume 0, margin is of costed sales, `null` means "nothing to say yet", and uncosted sales are reported in `missingCost`.
