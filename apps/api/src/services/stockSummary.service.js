// =============================================================================
// FILE: apps/api/src/services/stockSummary.service.js   (Week 30 Day 3, Batch 4c-3a)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   The shop OWNER's Products list needs one line of stock information per product:
//   "Low", "Sold out" or "In stock", plus the real total ("14 in stock") and how many
//   sizes it has. This file works that out for a whole page of products with ONE
//   query.
//
//   It is the owner's twin of storefrontOptions.service.js (which builds the PUBLIC
//   answer). The difference is who is asking:
//     - A stranger gets labels only, never the total.
//     - The owner is allowed the real total, because it is her own stock.
//   Two files, so a number meant for the owner can never be copied into the public
//   answer by a slip.
//
// WHY IMPORTANT
//   1. The owner must see at a glance which products need restocking. That is the
//      whole point of keeping stock.
//   2. One query for the whole page (not one per product) keeps the Products list
//      fast on a cheap server, even at 100 products per page.
//
// DANGER
//   1. OWNER ONLY. Never call this from a public (storefront) route. It returns
//      stock_total, the real number. The public side uses storefrontOptions.service.js.
//   2. Always pass req.db (the shop-locked connection) so row level security applies.
//   3. A product with NO size rows means "stock not tracked": it must come out as
//      in_stock with stock_total null. It must NEVER come out as 0 or sold out, or
//      every product that existed before the sizes feature would suddenly look empty.
//   4. Removed sizes (deleted_at set) must not count towards the total.
//
// WHAT IT SOLVES
//   Input : readStockSummaries(db, ['p1', 'p2', 'p3'])
//   Output: Map {
//     'p1' => { stock_label: 'low',      stock_total: 3,    sizes_count: 3 },
//     'p2' => { stock_label: 'in_stock', stock_total: 20,   sizes_count: 1 } }
//   p3 has no size rows, so it is NOT in the Map. The caller uses NOT_TRACKED for it.
//
// SYSTEM DESIGN PRINCIPLE
//   "Functional core, imperative shell" again: shapeStockSummaries() is pure (rows in,
//   Map out); readStockSummaries() is the thin database shell. The label rule is NOT
//   repeated here: it comes from utils/stockLabel.js (one source of truth, DRY).
//
// RULES
//   1. stock_label comes from productStockLabel(stocks): sold out only when every size
//      is 0, low when the total is 1 to 3, otherwise in stock.
//   2. stock_total is the sum of every live size's stock (never negative).
//   3. sizes_count is how many live size rows exist (a plain "stock number" row counts
//      as 1).
//   4. Products with no live size rows are left out of the Map on purpose; callers use
//      the exported NOT_TRACKED object.
//   5. ONE query per call, however many ids.
//
// PRACTICAL EXAMPLE
//   Mama Njeri's dress has S=3, M=0, L=0. The list row says: Low, total 3, 3 sizes.
//   Her sandals have no sizes at all: the row says "In stock" with no number, as before.
//
// DECISIONS (and what we rejected)
//   - Rejected: reusing readPublicOptions. It has no total (by design) and returns every
//     size, which the list does not need. A smaller, owner-specific answer is cheaper.
//   - Rejected: SQL SUM() and GROUP BY. We fetch the plain rows and add up in JS so the
//     label rule stays in ONE place (stockLabel.js). A SQL copy of "3 means low" would
//     drift the day the threshold changes.
//   - A plain row (no option values) counts in the total like any other.
//
// WHERE USED
//   controllers/products.controller.js (listProducts). Later: dashboard "low stock"
//   count and the owner Products badge.
//
// TRADEOFFS
//   + One query, tiny code, label rule in one place.
//   - Fetches one row per size (up to 30 per product). A page of 100 products with
//     many sizes could return a few thousand small rows. Fine at our scale; if it ever
//     hurts, move the sum into SQL and keep the label rule in a shared SQL function.
//
// HOW TO USE
//   import { readStockSummaries, NOT_TRACKED } from '../services/stockSummary.service.js';
//   const summaries = await readStockSummaries(req.db, rows.map((r) => r.id));
//   const mine = summaries.get(row.id) ?? NOT_TRACKED;
//
// =============================================================================
// PIECE BY PIECE
//   NOT_TRACKED            = THE "NEVER COUNTED" STICKER: what a product with no sizes shows.
//   shapeStockSummaries    = THE ADDING MACHINE: rows in, one total and label per product out.
//   readStockSummaries     = THE ERRAND: one trip to the database, then the machine.
//   countStockAttention    = (Batch 4c-3a2) THE MORNING WALK ROUND THE SHOP: how many on-sale
//                            products are running low or sold out, for the dashboard card.
// =============================================================================

import { productStockLabel, LOW_STOCK_AT } from '../utils/stockLabel.js';

// What a product with no size rows looks like. Frozen so nobody can change it by accident
// (it is shared by every product that has no sizes).
export const NOT_TRACKED = Object.freeze({
  stock_label: 'in_stock',
  stock_total: null,   // null, not 0: "we do not know", which is different from "none left"
  sizes_count: 0,
});

// -----------------------------------------------------------------------------
// shapeStockSummaries(rows)  (PURE)
//   rows = [{ product_id, stock }, ...]  one row per live size
//   returns Map: product id -> { stock_label, stock_total, sizes_count }
// -----------------------------------------------------------------------------
export function shapeStockSummaries(rows) {
  // First collect every product's stock numbers into its own list.
  // Real life: one pile of size tags per dress.
  const piles = new Map();
  for (const row of rows) {
    if (!piles.has(row.product_id)) piles.set(row.product_id, []);
    piles.get(row.product_id).push(row.stock);
  }

  // Then add up each pile and ask the shared rule for the label.
  const result = new Map();
  for (const [productId, stocks] of piles) {
    result.set(productId, {
      stock_label: productStockLabel(stocks),
      // Math.max(0, n) mirrors productStockLabel: a bad negative number (the database
      // forbids it) could never lower the total.
      stock_total: stocks.reduce((sum, n) => sum + Math.max(0, n), 0),
      sizes_count: stocks.length,
    });
  }
  return result;
}

// -----------------------------------------------------------------------------
// readStockSummaries(db, productIds)  (the database shell)
// -----------------------------------------------------------------------------
export async function readStockSummaries(db, productIds) {
  // An empty page needs no trip.
  if (productIds.length === 0) return new Map();

  // ONE query for every product on the page.
  //   product_id = ANY($1::uuid[])  : "is the id in my list" ($1 is the whole array)
  //   deleted_at IS NULL            : removed sizes do not count
  // No ORDER BY: adding up does not care about order.
  const { rows } = await db.query(
    `SELECT product_id, stock
       FROM product_variants
      WHERE product_id = ANY($1::uuid[]) AND deleted_at IS NULL`,
    [productIds]
  );

  return shapeStockSummaries(rows);
}

// -----------------------------------------------------------------------------
// countStockAttention(db)   (Batch 4c-3a2: the dashboard's "needs restocking" card)
//
//   Real life: every morning the owner walks round the shop and asks two questions:
//   "How many things are nearly gone?" and "How many are gone?". This answers both
//   with ONE query, without fetching a single size row into JavaScript.
//
//   Returns { low: number, soldOut: number }.
//
//   WHICH PRODUCTS COUNT
//     - status = 'active' only. A draft or archived product is not on sale, so being
//       empty is not an emergency. (A sold-out draft would just make the number scary.)
//     - not removed (deleted_at IS NULL).
//     - it must have at least one live size row. A product with NO size rows is "stock
//       not tracked" and is never counted (it is not empty, it is uncounted).
//
//   WHY THE LABEL RULE IS REPEATED IN SQL (and how we keep it honest)
//     For ONE page of products, readStockSummaries fetches the rows and the label comes
//     from stockLabel.js (single source of truth). The dashboard looks at EVERY product
//     in the shop, which could mean thousands of rows, so here the adding up is done by
//     the database. The threshold is NOT written as a number in the SQL: it is passed in
//     as $1 from LOW_STOCK_AT, so changing the constant changes both places. And a test
//     (tests/dashboard.stock.test.js, "SQL agrees with stockLabel") checks every total from
//     0 to 6 against stockLabel(), so if the two rules ever drift apart the build fails.
// -----------------------------------------------------------------------------
export async function countStockAttention(db) {
  const { rows } = await db.query(
    // The inner query makes ONE row per product: its total stock (never negative).
    // GREATEST(v.stock, 0) mirrors Math.max(0, n) in shapeStockSummaries.
    // The outer query counts how many of those totals fall in each band.
    //   COUNT(*) FILTER (WHERE ...) = "count only the rows that match this condition".
    `SELECT COUNT(*) FILTER (WHERE t.total <= 0)                  AS sold_out,
            COUNT(*) FILTER (WHERE t.total > 0 AND t.total <= $1) AS low
       FROM (
             SELECT SUM(GREATEST(v.stock, 0)) AS total
               FROM product_variants v
               JOIN products p ON p.id = v.product_id
              WHERE v.deleted_at IS NULL
                AND p.deleted_at IS NULL
                AND p.status = 'active'
              GROUP BY v.product_id
            ) t`,
    [LOW_STOCK_AT]
  );
  // COUNT comes back from Postgres as text ("3"), so turn it into a real number.
  return { low: Number(rows[0].low), soldOut: Number(rows[0].sold_out) };
}
