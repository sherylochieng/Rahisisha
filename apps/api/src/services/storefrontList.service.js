// =============================================================================
// FILE: apps/api/src/services/storefrontList.service.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/src/services/storefrontList.service.md   its own guide
//   apps/api/src/controllers/storefront.controller.js       the only caller; checks ?q, ?sort, ?cursor first
//   apps/api/src/services/marketplaceFilters.js             SORT_WORDS and the sort-bound bookmark (reused, DRY)
//   apps/api/src/services/productFilters.js                 likePattern: what % and _ mean in a search (reused)
//   apps/api/src/utils/keysetCursor.js                      the "newest" bookmark (unchanged, old links keep working)
//   apps/api/tests/storefront.search.test.js                proves search, sort and paging
//   apps/api/tests/isolation/storefront.search.cross-tenant.test.js  proves one shop never finds another shop's product
//
// WHY THIS FILE EXISTS
//   The shop page gets the same search bar and sort chips as the marketplace, but for ONE shop. The query lives here so the controller stays thin and the SQL is in one place.
//
// WHY IMPORTANT
//   A shopper in a shop with 200 products cannot scroll to find "blue dress". Search and price sort turn that into one tap.
//
// DANGER
//   1. The ORDER BY text comes from the ORDERS table below, never from the request. If you built it from ?sort directly, anyone could inject SQL.
//   2. db must be the shop-locked connection (req.db). With another connection this would search every shop.
//   3. A bookmark made for one sort must not be used with another: the controller decodes it for the right sort.
//
// WHAT IT SOLVES
//   Real life: "show me your cheapest first" or "do you have a red top?" on the shop's own link.
//
// SYSTEM DESIGN
//   Shopper phone -> storefront route -> controller (checks input) -> THIS service -> Postgres (RLS locks to the shop).
//   Goes in: db, search pattern, category word, sort word, limit, bookmark. Comes out: one page of rows plus the next bookmark.
//   Must never: build SQL text from user input, or read another shop's rows.
//   1 shop or 10,000 shops: every query is limited to one shop by RLS, paged by a keyset bookmark (no OFFSET), 48 rows at most.
//
// SYSTEM DESIGN PRINCIPLE
//   Defence in depth (RLS plus the controller's checks), keyset paging, DRY (sort words and bookmarks shared with the marketplace).
//
// RULES
//   Sorts: newest (default), price_asc, price_desc. Search is on the product name, case-insensitive, with % and _ treated as plain letters.
//
// HOW TO USE
//   const { rows, nextCursor } = await listShelf(req.db, { likeQ: likePattern('dress'), category: null, sort: 'price_asc', limit: 24, cursor: null });
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: search and sort a salon's services by price. Example 2, a farm marketplace: one farm's produce. Copy this file, change the table and columns, keep the ORDERS table idea. Rahisisha-specific: products, KES cents. General: fixed ORDER BY pieces, keyset bookmark. First test to run: "price_asc pages in order".
//
// WHEN SOMETHING GOES WRONG
//   Symptom: page 2 repeats or skips products after changing sort. Cause: the web page kept the old bookmark; it must drop it when sort changes (the controller answers 400 for a mismatch). Symptom: search for "50%" finds everything. Cause: likePattern was bypassed.
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   ORDERS holds the fixed SQL for each sort. listShelf runs the one query, asks for one spare row to know if another page exists, and builds the next bookmark in the format that matches the sort.
// =============================================================================

import { CURSOR_TS_SQL, encodeCursor } from '../utils/keysetCursor.js';
import { encodeMarketCursor } from './marketplaceFilters.js';

// ORDERS: for each sort word, the exact SQL pieces. Fixed text, never built from what the shopper typed.
//   order = how rows are ordered; after = "rows after the bookmark" ($1 = bookmark value, $2 = bookmark id).
// Real life: three fixed sorting rules printed on a card; the shopper only picks the card.
const ORDERS = {
  newest: {
    order: 'created_at DESC, id DESC',
    after: '($1::timestamptz IS NULL OR (created_at, id) < ($1::timestamptz, $2::uuid))',
  },
  price_asc: {
    order: 'price_cents ASC, id ASC',
    after: '($1::int IS NULL OR (price_cents, id) > ($1::int, $2::uuid))',
  },
  price_desc: {
    order: 'price_cents DESC, id DESC',
    after: '($1::int IS NULL OR (price_cents, id) < ($1::int, $2::uuid))',
  },
};

// listShelf(db, params): one page of this shop's active products.
//   params = { likeQ (pattern or null), category (word or null), sort, limit, cursor ({ value, id } or null) }.
//   Returns { rows (at most `limit`), nextCursor (text or null) }.
export async function listShelf(db, { likeQ, category, sort, limit, cursor }) {
  const o = ORDERS[sort];
  const { rows } = await db.query(
    `SELECT id, name, description, price_cents, image_url,
            ${CURSOR_TS_SQL('created_at')} AS cursor_ts
       FROM products
      WHERE status = 'active'
        AND deleted_at IS NULL
        AND ${o.after}
        AND ($4::text IS NULL OR category_id = (SELECT id FROM categories WHERE slug = $4 AND active))
        AND ($5::text IS NULL OR name ILIKE $5)
      ORDER BY ${o.order}
      LIMIT $3`,
    [cursor ? cursor.value : null, cursor ? cursor.id : null, limit + 1, category, likeQ]
  );

  // One spare row tells us another page exists. Real life: asking for 25 to show 24.
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];

  let nextCursor = null;
  if (hasMore) {
    nextCursor =
      sort === 'newest'
        ? encodeCursor(last.cursor_ts, last.id)
        : encodeMarketCursor(sort, String(last.price_cents), last.id);
  }
  return { rows: page, nextCursor };
}
