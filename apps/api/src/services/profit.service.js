// =============================================================================
// FILE: apps/api/src/services/profit.service.js   (Week 30 Day 7, Batch C3: profit and best earners)
// =============================================================================
//
// RELATED FILES
//   - apps/api/docs/src/services/profit.service.md ........... this file's guide
//   - apps/api/src/controllers/profit.controller.js .......... checks the period and limit, calls readProfit, sends the answer
//   - apps/api/src/routes/sales.routes.js .................... GET /v1/sales/profit
//   - apps/api/src/services/salesPeriods.js .................. the shared period windows (today, 7d, 30d, month)
//   - apps/api/src/services/salesStats.service.js ............ the revenue side (COUNTED_STATUSES, same windows)
//   - apps/api/tests/profit.shape.test.js .................... pure tests of shapeProfit
//   - apps/api/tests/profit.happy-path.test.js ............... real database tests of the route
//   - apps/api/tests/isolation/profit.cross-tenant.test.js ... another shop never sees my profit
//   - sql/migrations/043_cost_price.sql ...................... added order_items.cost_cents (the cost on the day of the sale)
//
// WHY THIS FILE EXISTS
//   Each sale line now remembers what the item cost on the day it was sold (Batch C2). This file adds those lines up
//   into the owner's answer to "how much did I really make, and which products earn me the most?".
//
// WHY IMPORTANT
//   It turns cost prices into decisions: what to restock, what to stop buying. A wrong sum here means the owner
//   buys the wrong stock.
//
// DANGER
//   - A sale line with NO cost must never count as a zero cost. That would show its whole price as profit.
//     Such lines are left out of the profit and counted in missingCost, so the screen can say so honestly.
//   - Only paid, packed, sent and delivered orders count (the same list the Sales page uses). Unpaid and cancelled ones never do.
//   - Money is whole cents; sums are bigint in SQL and plain numbers here.
//   - This is the OWNER's private view. It must never be exposed on a public route.
//
// WHAT IT SOLVES (real life)
//   This month you sold 16 floral dresses (price 1,500, cost 900) and 9 denim skirts. This file says: floral dress
//   KES 9,600 profit, denim skirt ..., total profit ..., margin ...%. And "2 products have sales with no cost yet".
//
// SYSTEM DESIGN
//   Layer: service (database read) plus a pure shaping function (functional core, imperative shell).
//   Flow: Owner phone -> web Overview card -> GET /v1/sales/profit -> requireAuth -> withTenant -> profit.controller
//         -> [profit.service: readProfit -> shapeProfit] -> Postgres (RLS: this shop's order_items only)
//   In: db (the shop-scoped connection), period, limit. Out: { period, profitCents, countedSalesCents, marginPercent,
//        topEarners[], missingCost{ products, units } }.
//   Must never: open its own connection, read another shop, or invent a cost.
//   1 shop vs 10,000 shops: one grouped query over one shop's lines in a window; RLS keeps shops apart.
//   Two requests at once: read only, so no locks.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell (shapeProfit is pure). Single source of truth (periods and counted statuses are
//   imported, not copied). Defence in depth (RLS plus the shop-scoped connection). Honest data (unknown stays unknown).
//
// RULES
//   1. Count only COUNTED_STATUSES orders inside the period window (Nairobi dates).
//   2. Profit of a line = (unit price - cost) x quantity, only for lines whose cost is set (can be negative).
//   3. Margin = profit / the sales of the same costed lines, whole percent. No costed sales gives null.
//   4. Products are grouped by the name saved on the sale line (same as the best sellers on the Sales page).
//   5. topEarners lists products with at least one costed unit, biggest profit first, name as the tie-breaker.
//   6. missingCost counts sold products that have units with no cost, and those units.
//
// WHY IT IS USED   Called by profit.controller.js for the Overview "Best earners" card and later the Sales page table.
//
// PRACTICAL EXAMPLE
//   readProfit(req.db, 'month', 5) -> { period: 'month', profitCents: 4230000, countedSalesCents: 11000000, marginPercent: 38,
//     topEarners: [{ name: 'Floral dress', sold: 16, countedUnits: 16, profitCents: 960000, marginPercent: 40 }, ...],
//     missingCost: { products: 5, units: 12 } }
//
// DECISIONS
//   - Group by product name, not product id: order_items stores the name as a snapshot and has no product id. Rejected:
//     adding a product id column now (bigger change). Cost: renaming a product splits it into two lines in this report.
//   - Lines without a cost are left out of profit rather than assumed 0, and reported in missingCost.
//   - Rows are shaped in JS (shapeProfit) so the maths can be unit tested without a database.
//
// WHERE USED   see RELATED FILES.
//
// TRADEOFFS
//   Gain: honest, simple, one query. Cost: profit starts only from sales made after costs were entered (older sales and
//   hand-made orders have no cost). Change when owners want to back-fill old sales (a separate tool).
//
// HOW TO USE
//   import { readProfit } from '../services/profit.service.js';
//   const view = await readProfit(req.db, 'month', 5);   // req.db is the shop-scoped connection from withTenant
//
// REUSE IN FUTURE PROJECTS
//   1. Salon booking app: profit per service from booking lines that copy the materials cost. Copy this file, rename
//      order_items to booking_items and product_name to service_name; keep shapeProfit as it is.
//   2. Farm marketplace: profit per crop from sale lines that copy the buying price per kg.
//   Specific to Rahisisha: Nairobi dates, order statuses, cents. General: snapshot cost on the line, never assume 0.
//   Checklist: this file, salesPeriods.js, a cost column on the line table, the three test files.
//
// WHEN SOMETHING GOES WRONG
//   - Profit looks too high: a cost of 0 was saved by mistake on a line (look at order_items.cost_cents). A missing cost must be NULL.
//   - A product is missing from the list: none of its units had a cost, so it is in missingCost, not topEarners.
//   - The numbers differ from the Sales page: the Sales page counts sales of ALL lines; this counts profit of costed lines only.
//   - 500 error: look at the server log; most often the column order_items.cost_cents is missing (run migration 043).
//
// EXPLAINED PIECE BY PIECE
//   shapeProfit = THE ACCOUNTANT: takes the raw rows and works out totals, margin and the ranking.
//   readProfit  = THE FETCHER: asks the database for one row per product, then hands them to the accountant.
// =============================================================================

import { PERIOD_SQL } from './salesPeriods.js';
import { COUNTED_STATUSES } from './salesStats.service.js';

// The Nairobi calendar date of a timestamp, same helper idea as salesStats.service.js (Kenya is UTC+3, no daylight saving).
const localDate = (column) => `(${column} AT TIME ZONE 'Africa/Nairobi')::date`;

// shapeProfit(rows, limit): the pure accountant.
//   rows: one per product { name, sold, counted_units, counted_sales, profit } (numbers or numeric strings from pg).
// Returns the answer object described in the header. Never throws on odd rows; unknown numbers become 0.
// Real life: [{ name: 'Dress', sold: 16, counted_units: 16, counted_sales: 2400000, profit: 960000 }] gives margin 40.
export function shapeProfit(rows, limit = 5) {
  const products = rows.map((r) => ({
    name: String(r.name),
    sold: Number(r.sold) || 0,
    countedUnits: Number(r.counted_units) || 0,
    countedSalesCents: Number(r.counted_sales) || 0,
    profitCents: Number(r.profit) || 0,
  }));

  // Products that have at least one costed unit can be ranked.
  const costed = products.filter((p) => p.countedUnits > 0);

  const profitCents = costed.reduce((sum, p) => sum + p.profitCents, 0);
  const countedSalesCents = costed.reduce((sum, p) => sum + p.countedSalesCents, 0);

  // Margin of the costed sales only, whole percent. null while nothing has a cost (never a fake 0).
  const marginPercent = countedSalesCents > 0 ? Math.round((profitCents / countedSalesCents) * 100) : null;

  const topEarners = costed
    .slice()
    .sort((a, b) => b.profitCents - a.profitCents || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map((p) => ({
      name: p.name,
      sold: p.sold,
      countedUnits: p.countedUnits,
      profitCents: p.profitCents,
      marginPercent: p.countedSalesCents > 0 ? Math.round((p.profitCents / p.countedSalesCents) * 100) : null,
    }));

  // Sold products that have units with no cost, and how many units that is.
  const missing = products.filter((p) => p.sold > p.countedUnits);
  const missingCost = {
    products: missing.length,
    units: missing.reduce((sum, p) => sum + (p.sold - p.countedUnits), 0),
  };

  return { profitCents, countedSalesCents, marginPercent, topEarners, missingCost };
}

// readProfit(db, period, limit): the fetcher. One grouped query: for each product name sold inside the window,
// all units, the costed units, the costed sales and the profit of the costed lines.
// The FILTER clauses are what keep a missing cost out of the sums (a missing cost is NULL, never 0).
export async function readProfit(db, period, limit = 5) {
  const { start, days } = PERIOD_SQL[period];
  const windowCte = `WITH w AS (SELECT ${start} AS s, (${days})::int AS d)`;

  const { rows } = await db.query(
    `${windowCte}
     SELECT oi.product_name AS name,
            SUM(oi.quantity)::int AS sold,
            COALESCE(SUM(oi.quantity) FILTER (WHERE oi.cost_cents IS NOT NULL), 0)::int AS counted_units,
            COALESCE(SUM(oi.quantity::bigint * oi.unit_price_cents) FILTER (WHERE oi.cost_cents IS NOT NULL), 0)::bigint AS counted_sales,
            COALESCE(SUM(oi.quantity::bigint * (oi.unit_price_cents - oi.cost_cents)) FILTER (WHERE oi.cost_cents IS NOT NULL), 0)::bigint AS profit
       FROM w
      CROSS JOIN order_items oi
       JOIN orders o ON o.id = oi.order_id
      WHERE o.status = ANY($1::text[])
        AND ${localDate('o.created_at')} >= w.s
        AND ${localDate('o.created_at')} <  w.s + w.d
      GROUP BY oi.product_name`,
    [COUNTED_STATUSES]
  );

  return { period, ...shapeProfit(rows, limit) };
}
