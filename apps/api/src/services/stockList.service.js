// =============================================================================
// FILE: apps/api/src/services/stockList.service.js   (Week 30 Day 5, Batch C1: the Stock page list)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/src/services/stockList.service.md
//   Reads:    products, product_variants (sql/SCHEMA.sql; both have row level security)
//   Imports:  apps/api/src/utils/stockLabel.js (the one rule for low and sold out), apps/api/src/services/stockMovements.service.js (sizeLabel)
//   Used by:  apps/api/src/controllers/stock.controller.js (GET /v1/stock)
//   Siblings: apps/api/src/services/stockSummary.service.js (the same words, for the Products list and the Overview counts)
//   Tested:   apps/api/tests/stock.routes.test.js, apps/api/tests/isolation/stock.cross-tenant.test.js
//
// WHY THIS FILE EXISTS: the owner's Stock page is one list of every product she counts, with its sizes and a total, filtered
//   to All, Running low or Sold out. This file builds that list and the three pill numbers.
// WHY IMPORTANT / DANGER: "low" and "sold out" must mean the same here as on the Products page and the Overview card, or the
//   owner sees "2 running low" in one place and "3" in another. So the words come from stockLabel.js (LOW_STOCK_AT = 3) and
//   the counting rule is copied exactly from countStockAttention (a product is judged by its TOTAL across sizes).
// WHAT IT SOLVES: "What do I have, and what do I need to restock?" in one page.
// SYSTEM DESIGN: service layer, read only. Flow: Stock page -> GET /v1/stock -> controller -> this file -> req.db -> Postgres (RLS).
//   In: req.db, a pill word ('all' | 'low' | 'out') and an optional search word. Out: { counts, items }.
//   Never: write anything, or use a connection other than req.db.
//   Scale: one query reads the shop's products with sizes (a shop with 500 products and 3 sizes each is 1,500 rows); the answer
//   is cut to 200 products. 10,000 shops each read only their own rows through RLS.
// SYSTEM DESIGN PRINCIPLE: single source of truth (stockLabel.js), functional core (shapeStockList is a pure function with
//   no database), defence in depth (RLS + req.db).
// RULES
//   1. Only products with at least one size row are listed; a product with no stock numbers is "not counted" and left out.
//   2. Removed sizes (deleted_at) and removed products are left out; archived products are left out too.
//   3. A product's label comes from its TOTAL: 0 or less = sold out, 1 to 3 = low, more = in stock.
//   4. The three pill numbers count ALL listed products, not just the ones matching the search.
//   5. The list is A to Z by product name, then oldest size first, so it never jumps around.
// PRACTICAL EXAMPLE: readStockList(db, { filter:'low' }) -> { counts:{ all:24, low:3, out:1 },
//   items:[{ productId, name, total:2, stockLabel:'low', variants:[{ id, label:'One size'... }] }] }.
// DECISIONS
//   - Filtering and searching are done in JavaScript after ONE query, not with several SQL variants. The list is small, one
//     query is easy to test, and the pill counts need the whole list anyway.
//   - Search uses a case-insensitive "contains" with includes(), never SQL LIKE, so a % or _ typed by the owner is just text.
// WHERE USED: stock.controller.js.
// TRADEOFFS: a shop with thousands of products would want pagination; today the cut at 200 plus the search box is enough.
// HOW TO USE
//   const { counts, items } = await readStockList(req.db, { filter: 'out', q: 'dress' });
// REUSE IN FUTURE PROJECTS: (a) a pharmacy: same list with an expiry column. (b) a farm marketplace: produce with kilos.
//   Change the table names and the thresholds; keep shapeStockList and its tests.
// WHEN SOMETHING GOES WRONG
//   - Counts differ from the Overview card: someone changed a rule here or in stockSummary.service.js. Both must use stockLabel.js.
//   - A product is missing: it has no size rows (not counted), is archived or is deleted.
//   - Sizes in a strange order: the ORDER BY lost created_at.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   STOCK_FILTERS   = the three pill words.
//   MAX_ITEMS       = the cut-off (200 products).
//   shapeStockList  = rows from the database -> the answer (pure, easy to test).
//   readStockList   = the one query, then shapeStockList.

import { stockLabel } from '../utils/stockLabel.js';
import { sizeLabel } from './stockMovements.service.js';

// The three pills on the Stock page. Real life: the tabs on a stock book: All, Running low, Sold out.
export const STOCK_FILTERS = ['all', 'low', 'out'];

// The most products one answer holds. Real life: a page of the stock book, not the whole cupboard.
export const MAX_ITEMS = 200;

// shapeStockList(rows, { filter, q }): rows of (product, size) -> { counts, items }. Pure: no database, no clock.
//   rows = [{ product_id, name, status, variant_id, option1_value, option2_value, stock }] in the order we want.
// Real life: sorting the size tags into piles, one pile per product, then reading each pile's total.
export function shapeStockList(rows, { filter = 'all', q = '' } = {}) {
  // 1. One pile per product (a Map keeps the first-seen order, which is the A to Z order of the query).
  const piles = new Map();
  for (const r of rows) {
    if (!piles.has(r.product_id)) {
      piles.set(r.product_id, { productId: r.product_id, name: r.name, status: r.status, total: 0, variants: [] });
    }
    const pile = piles.get(r.product_id);
    // Math.max(0, n): a bad negative number (the table forbids it) could never lower the total, same as stockSummary.
    pile.total += Math.max(0, r.stock);
    pile.variants.push({ id: r.variant_id, label: sizeLabel(r), stock: r.stock, stockLabel: stockLabel(r.stock) });
  }

  // 2. Each pile gets its words (sold_out, low, in_stock) from the shared rule.
  const all = [...piles.values()].map((p) => ({ ...p, stockLabel: stockLabel(p.total) }));

  // 3. The pill numbers count everything listed, before any search or pill is applied.
  const counts = {
    all: all.length,
    low: all.filter((p) => p.stockLabel === 'low').length,
    out: all.filter((p) => p.stockLabel === 'sold_out').length,
  };

  // 4. Apply the pill, then the search (case-insensitive "contains"), then the cut-off.
  const wanted = { all: () => true, low: (p) => p.stockLabel === 'low', out: (p) => p.stockLabel === 'sold_out' }[filter] ?? (() => true);
  const needle = String(q ?? '').trim().toLowerCase();
  const items = all
    .filter(wanted)
    .filter((p) => needle === '' || p.name.toLowerCase().includes(needle))
    .slice(0, MAX_ITEMS);

  return { counts, items };
}

// readStockList(db, { filter, q }): the Stock page's list for this shop.
// Real life: opening the stock book.
export async function readStockList(db, { filter = 'all', q = '' } = {}) {
  // ONE query: every live size of every live, non-archived product. No user text goes into the SQL.
  const { rows } = await db.query(
    `SELECT p.id AS product_id, p.name, p.status,
            v.id AS variant_id, v.option1_value, v.option2_value, v.stock
       FROM products p
       JOIN product_variants v ON v.product_id = p.id AND v.deleted_at IS NULL
      WHERE p.deleted_at IS NULL
        AND p.status IN ('active', 'draft')
      ORDER BY p.name, v.created_at, v.id`
  );
  return shapeStockList(rows, { filter, q });
}
