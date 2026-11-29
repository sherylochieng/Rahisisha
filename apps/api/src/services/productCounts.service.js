// =============================================================================
// FILE: apps/api/src/services/productCounts.service.js   (Week 30 Day 3, Products page, step 1)
// =============================================================================
//
// RELATED FILES
//   Guide:        apps/api/docs/src/services/productCounts.service.md
//   Called by:    apps/api/src/controllers/products.controller.js (getProductCounts)
//   Route:        apps/api/src/routes/products.routes.js (GET /v1/products/summary)
//   Same rules:   apps/api/src/services/productFilters.js (STOCK_TOTALS_JOIN, LOW_STOCK_AT use)
//   Stock line:   apps/api/src/utils/stockLabel.js (LOW_STOCK_AT)
//   Older cousin: apps/api/src/services/stockSummary.service.js (countStockAttention: active only)
//   Tested by:    apps/api/tests/products.listing.test.js,
//                 apps/api/tests/isolation/products.listing.cross-tenant.test.js
//
// WHY THIS FILE EXISTS
//   The Products page shows pills with numbers ("All 12", "Hidden 2", "Low stock 3") and a
//   "Needs your attention" box. One question to the database answers all of them.
//
// WHY IMPORTANT
//   If the numbers came from loading every product, a shop with hundreds would be slow and
//   the page could only count what it had loaded so far (the list is paged).
//
// DANGER
//   1. Use req.db only (row level security): the numbers are for ONE shop. pool.query would
//      count every shop's products together.
//   2. The rules MUST match the list filters in productFilters.js. If a pill says 3 and the
//      list shows 2, the owner stops trusting the page. The isolation and listing tests
//      check pill == list for every pill.
//   3. Soft-deleted products are never counted (deleted_at IS NULL).
//
// WHAT IT SOLVES
//   "How many products do I have, how many can buyers see, how many are hidden, on the
//   marketplace, running low, sold out, or never counted?" in one cheap request.
//
// SYSTEM DESIGN
//   Layer: service (one read query). Flow:
//     Products page -> GET /v1/products/summary -> products.controller.js
//       -> readProductCounts(req.db)   <- THIS FILE -> Postgres (one shop only)
//   Goes in: a tenant-scoped db. Comes out: {all, visible, hidden, marketplace, low,
//   soldOut, notCounted} as plain numbers. Must never: take a shop id from the caller.
//   Scale: one grouped scan of one shop's products and stock rows; 10,000 shops each pay
//   only for their own. Two requests at once: read only.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth (same words and join as the list), aggregate in the database
//   (one query, not a loop), least privilege (the tenant-scoped connection).
//
// RULES
//   1. visible = status active; hidden = draft or archived (every product is one of them).
//   2. low / soldOut / notCounted use the TOTAL across sizes, as in productFilters.js.
//   3. Counts cover ALL statuses, so each pill equals what its filter lists.
//   4. The numbers come back as real numbers, not text (Postgres COUNT is a bigint string).
//
// WHY IT IS USED
//   The Products page reads it once per visit and after each change.
//
// PRACTICAL EXAMPLE
//   A shop with 5 products: 4 active, 1 draft; one is on the marketplace; one has 2 left,
//   one has 0, one never counted  ->  { all:5, visible:4, hidden:1, marketplace:1, low:1,
//   soldOut:1, notCounted:1 }.
//
// DECISIONS
//   - Separate from countStockAttention (dashboard, active products only): that card is
//     about what buyers see; this page is about everything the owner has. Rejected:
//     changing the old one, the dashboard would change meaning.
//   - One query with FILTER (WHERE ...) instead of seven queries.
//
// WHERE USED
//   products.controller.js -> getProductCounts.
//
// TRADEOFFS
//   + One round trip. - Counts are computed live, so they cost a little on every visit; if
//     a shop ever has thousands of products, cache them.
//
// HOW TO USE
//   const counts = await readProductCounts(req.db);
//   res.json({ data: counts, error: null });
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon app: counts for services "online / hidden / needs staff assigned".
//   (b) A school fee app: counts of students "paid / partly / owing".
//   Copy the FILTER (WHERE ...) pattern, rename the conditions. General: all of it.
//   Rahisisha-specific: stock and marketplace words.
//
// WHEN SOMETHING GOES WRONG
//   - Numbers are strings ("3") in the web page: the Number() conversion was removed.
//   - A pill count differs from its list: a rule changed in only one of the two files.
//   - Another shop's products are counted: someone used pool.query instead of req.db.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   1. readProductCounts = ask the database seven questions in ONE trip.
//   2. COUNT(*) FILTER (WHERE ...) = "count only the rows that match this condition".
//   3. the stock totals join = the same stocktake sheet the list uses.
//   4. Number(...) = turn the database's text numbers into real numbers.

import { LOW_STOCK_AT } from '../utils/stockLabel.js';
import { STOCK_TOTALS_JOIN } from './productFilters.js';

// readProductCounts(db): the seven numbers for the Products page.
//   db = req.db (locked to ONE shop by row level security).
//   Returns { all, visible, hidden, marketplace, low, soldOut, notCounted }.
export async function readProductCounts(db) {
  // One query, seven counts. $1 is the "running low" line so it is never typed twice.
  // Real life: one walk along the shelves with seven tally counters, not seven walks.
  const { rows } = await db.query(
    `SELECT COUNT(*)                                                    AS total,
            COUNT(*) FILTER (WHERE p.status = 'active')                 AS visible,
            COUNT(*) FILTER (WHERE p.status <> 'active')                AS hidden,
            COUNT(*) FILTER (WHERE p.list_in_marketplace)               AS marketplace,
            COUNT(*) FILTER (WHERE s.total > 0 AND s.total <= $1::int)  AS low,
            COUNT(*) FILTER (WHERE s.total <= 0)                        AS sold_out,
            COUNT(*) FILTER (WHERE s.product_id IS NULL)                AS not_counted
       FROM products p
       ${STOCK_TOTALS_JOIN}
      WHERE p.deleted_at IS NULL`,
    [LOW_STOCK_AT]
  );

  const r = rows[0];
  // COUNT comes back as text from the driver; the page wants numbers.
  return {
    all:        Number(r.total),
    visible:    Number(r.visible),
    hidden:     Number(r.hidden),
    marketplace: Number(r.marketplace),
    low:        Number(r.low),
    soldOut:    Number(r.sold_out),
    notCounted: Number(r.not_counted),
  };
}
