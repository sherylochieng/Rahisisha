// =============================================================================
// FILE: apps/api/src/services/stockList.service.js   (Week 30 Day 5, Batch C1: the Stock page list; list version 2 in Batch C1b)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/src/services/stockList.service.md
//   Reads:    products, product_variants, categories, inventory_movements (sql/SCHEMA.sql; all but categories have row level security)
//   Imports:  apps/api/src/utils/stockLabel.js (the one rule for low and sold out), apps/api/src/services/stockMovements.service.js (sizeLabel)
//   Used by:  apps/api/src/controllers/stock.controller.js (GET /v1/stock)
//   Siblings: apps/api/src/services/stockSummary.service.js (the same words, for the Products list and the Overview counts)
//   Tested:   apps/api/tests/stock.routes.test.js, apps/api/tests/isolation/stock.cross-tenant.test.js
//
// WHY THIS FILE EXISTS: the owner's Stock page is one list of every product, with its sizes and a total, filtered to All, Running
//   low, Sold out or Not counted, narrowed by category and search, sorted, and cut into pages of 20. This file builds that
//   list, the four pill numbers and the category choices.
// WHY IMPORTANT / DANGER: "low" and "sold out" must mean the same here as on the Products page and the Overview card, or the
//   owner sees "2 running low" in one place and "3" in another. So the words come from stockLabel.js (LOW_STOCK_AT = 3) and
//   the counting rule is copied exactly from countStockAttention (a product is judged by its TOTAL across sizes).
// WHAT IT SOLVES: "What do I have, and what do I need to restock?" in one page.
// SYSTEM DESIGN: service layer, read only. Flow: Stock page -> GET /v1/stock -> controller -> this file -> req.db -> Postgres (RLS).
//   In: req.db and { filter, q, category, sort, page }. Out: { counts, categories, items, page, pageSize, total, pages }.
//   Never: write anything, or use a connection other than req.db.
//   Scale: one query reads the shop's products with sizes (a shop with 500 products and 3 sizes each is 1,500 rows); the answer
//   is one page of 20. 10,000 shops each read only their own rows through RLS.
// SYSTEM DESIGN PRINCIPLE: single source of truth (stockLabel.js), functional core (shapeStockList is a pure function with
//   no database), defence in depth (RLS + req.db).
// RULES
//   1. Every live product that is active or a draft is listed. A product with no size rows is "not counted": total null,
//      label 'not_counted'. (Batch C1b: before this, such products were left out, so 14 of 17 products never showed.)
//   2. Removed sizes (deleted_at), removed products and archived products are left out.
//   3. A counted product's label comes from its TOTAL: 0 or less = sold out, 1 to 3 = low, more = in stock.
//   4. The four pill numbers and the category choices count ALL listed products, never just the ones matching the filter,
//      the search or the category.
//   5. Filters: the pill, then the category ('none' = no category, a slug = that category, an unknown slug = empty list),
//      then the search (name, SKU or category name, case-insensitive contains).
//   6. Sorts: lowest (default: sold out, low, in stock by total, then not counted), newest, oldest, name (A to Z), added
//      (last stock added, newest first). Every sort ends with name then id, so the order never jumps.
//   7. Pages of PAGE_SIZE (20). A page past the end is moved back to the last page; page 1 always exists, even when empty.
// PRACTICAL EXAMPLE: readStockList(db, { filter:'low' }) -> { counts:{ all:24, low:3, out:1 },
//   items:[{ productId, name, total:2, stockLabel:'low', variants:[{ id, label:'One size'... }] }] }.
// DECISIONS
//   - Filtering and searching are done in JavaScript after ONE query, not with several SQL variants. The list is small, one
//     query is easy to test, and the pill counts need the whole list anyway.
//   - Search uses a case-insensitive "contains" with includes(), never SQL LIKE, so a % or _ typed by the owner is just text.
// WHERE USED: stock.controller.js.
// TRADEOFFS: the whole shop is read and then cut to a page in JavaScript. That is fine up to a few thousand products and keeps every rule
//   in one tested function; past that, move the filter, sort and LIMIT into SQL and keep stockLabel.js as the one label rule.
// HOW TO USE
//   const { counts, categories, items, page, pages } = await readStockList(req.db, { filter: 'out', q: 'dress', sort: 'name', page: 1 });
// REUSE IN FUTURE PROJECTS: (a) a pharmacy: same list with an expiry column. (b) a farm marketplace: produce with kilos.
//   Change the table names and the thresholds; keep shapeStockList and its tests.
// WHEN SOMETHING GOES WRONG
//   - Counts differ from the Overview card: someone changed a rule here or in stockSummary.service.js. Both must use stockLabel.js.
//   - A product is missing: it is archived or deleted (a product with no sizes is listed as Not counted).
//   - Sizes in a strange order: the ORDER BY lost created_at.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   STOCK_FILTERS   = the four pill words. STOCK_SORTS = the five sort words. PAGE_SIZE = products per page (20).
//   shapeStockList  = rows from the database -> the answer (pure, easy to test).
//   readStockList   = the one query, then shapeStockList.

import { stockLabel } from '../utils/stockLabel.js';
import { sizeLabel } from './stockMovements.service.js';

// The four pills on the Stock page. 'uncounted' = products with no stock number yet.
// Real life: the tabs on a stock book: All, Running low, Sold out, Not counted.
export const STOCK_FILTERS = ['all', 'low', 'out', 'uncounted'];

// The sort words. Real life: how the owner wants the stock book ordered.
export const STOCK_SORTS = ['lowest', 'newest', 'oldest', 'name', 'added'];

// Products on one page. Real life: one page of the stock book.
export const PAGE_SIZE = 20;

// The label rank used by the "lowest" sort: sold out first, then low, then in stock, then not counted last.
const LOWEST_RANK = { sold_out: 0, low: 1, in_stock: 2, not_counted: 3 };

// time(value): any date-like value -> milliseconds (0 when missing), so sorting never throws on a null.
const time = (value) => (value ? new Date(value).getTime() : 0);

// byName(a, b): A to Z, then id, the tie-break every sort ends with. Real life: alphabetical order, so equal items never swap.
const byName = (a, b) => a.name.localeCompare(b.name) || String(a.productId).localeCompare(String(b.productId));

// SORTERS: one comparison function per sort word.
const SORTERS = {
  // lowest: by label rank, then by the total (2 before 5), then name.
  lowest: (a, b) => LOWEST_RANK[a.stockLabel] - LOWEST_RANK[b.stockLabel] || (a.total ?? 0) - (b.total ?? 0) || byName(a, b),
  newest: (a, b) => time(b.createdAt) - time(a.createdAt) || byName(a, b),
  oldest: (a, b) => time(a.createdAt) - time(b.createdAt) || byName(a, b),
  name: byName,
  // added: the product whose stock was added most recently first; never-added ones last.
  added: (a, b) => time(b.lastAddedAt) - time(a.lastAddedAt) || byName(a, b),
};

// shapeStockList(rows, options): rows of (product, size) -> the whole answer. Pure: no database, no clock.
//   rows = [{ product_id, name, sku, status, image_url, created_at, category_slug, category_name, last_added_at,
//             variant_id, option1_value, option2_value, stock }]; the variant fields are null for a product with no sizes.
//   options = { filter, q, category, sort, page } (the controller already checked them).
// Real life: sorting the size tags into piles, one pile per product, then choosing and ordering the piles for one page.
export function shapeStockList(rows, { filter = 'all', q = '', category = '', sort = 'lowest', page = 1 } = {}) {
  // 1. One pile per product. A row with no variant_id is a product with no sizes: an empty pile ("not counted").
  const piles = new Map();
  for (const r of rows) {
    if (!piles.has(r.product_id)) {
      piles.set(r.product_id, {
        productId: r.product_id,
        name: r.name,
        sku: r.sku ?? null,
        status: r.status,
        imageUrl: r.image_url ?? null,
        categorySlug: r.category_slug ?? null,
        categoryName: r.category_name ?? null,
        createdAt: r.created_at ?? null,
        lastAddedAt: r.last_added_at ?? null,
        counted: false,
        total: 0,
        variants: [],
      });
    }
    if (r.variant_id) {
      const pile = piles.get(r.product_id);
      pile.counted = true;
      // Math.max(0, n): a bad negative number (the table forbids it) could never lower the total, same as stockSummary.
      pile.total += Math.max(0, r.stock);
      pile.variants.push({ id: r.variant_id, label: sizeLabel(r), stock: r.stock, stockLabel: stockLabel(r.stock) });
    }
  }

  // 2. Each pile gets its words from the shared rule. A product that was never counted has no total, not a zero:
  //    "we do not know" is different from "none left" (the same idea as stockSummary's NOT_TRACKED).
  const all = [...piles.values()].map((p) => ({
    ...p,
    total: p.counted ? p.total : null,
    stockLabel: p.counted ? stockLabel(p.total) : 'not_counted',
  }));

  // 3. The pill numbers and the category choices count everything listed, before any filter, search or category.
  const counts = {
    all: all.length,
    low: all.filter((p) => p.stockLabel === 'low').length,
    out: all.filter((p) => p.stockLabel === 'sold_out').length,
    notCounted: all.filter((p) => p.stockLabel === 'not_counted').length,
  };
  const byCategory = new Map();
  for (const p of all) {
    const key = p.categorySlug ?? 'none';
    if (!byCategory.has(key)) byCategory.set(key, { slug: key, name: p.categorySlug ? p.categoryName : 'No category', count: 0 });
    byCategory.get(key).count += 1;
  }
  // Named categories A to Z, then "No category" last.
  const categories = [...byCategory.values()].sort((a, b) => (a.slug === 'none') - (b.slug === 'none') || a.name.localeCompare(b.name));

  // 4. The pill, then the category, then the search. includes() and never SQL LIKE: a % typed by the owner is plain text.
  const wanted = {
    all: () => true,
    low: (p) => p.stockLabel === 'low',
    out: (p) => p.stockLabel === 'sold_out',
    uncounted: (p) => p.stockLabel === 'not_counted',
  }[filter] ?? (() => true);
  const wantedCategory = (p) => !category || (category === 'none' ? p.categorySlug === null : p.categorySlug === category);
  const needle = String(q ?? '').trim().toLowerCase();
  const matchesSearch = (p) =>
    needle === '' || [p.name, p.sku ?? '', p.categoryName ?? ''].some((text) => text.toLowerCase().includes(needle));
  const chosen = all.filter(wanted).filter(wantedCategory).filter(matchesSearch).sort(SORTERS[sort] ?? SORTERS.lowest);

  // 5. One page. Page 1 always exists (an empty list is one empty page); a page past the end moves back to the last one.
  const total = chosen.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(Math.max(1, Number.isInteger(page) ? page : 1), pages);
  const items = chosen.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return { counts, categories, items, page: current, pageSize: PAGE_SIZE, total, pages };
}

// readStockList(db, options): the Stock page's list for this shop.
// Real life: opening the stock book.
export async function readStockList(db, options = {}) {
  // ONE query: every live, non-archived product, with its category, its live sizes (none = not counted) and the last time stock
  // was added by hand. No user text goes into the SQL; filtering and paging happen in shapeStockList.
  const { rows } = await db.query(
    `SELECT p.id AS product_id, p.name, p.sku, p.status, p.image_url, p.created_at,
            c.slug AS category_slug, c.name AS category_name,
            la.last_added_at,
            v.id AS variant_id, v.option1_value, v.option2_value, v.stock
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN product_variants v ON v.product_id = p.id AND v.deleted_at IS NULL
       LEFT JOIN (
              SELECT pv.product_id, MAX(m.created_at) AS last_added_at
                FROM inventory_movements m
                JOIN product_variants pv ON pv.id = m.variant_id
               WHERE m.type = 'import'
               GROUP BY pv.product_id
            ) la ON la.product_id = p.id
      WHERE p.deleted_at IS NULL
        AND p.status IN ('active', 'draft')
      ORDER BY p.name, p.id, v.created_at, v.id`
  );
  return shapeStockList(rows, options);
}
