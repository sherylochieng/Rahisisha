// =============================================================================
// FILE: apps/api/src/services/marketplace.service.js   (Week 30 Day 3, marketplace data API (step 3))
//
// UPDATE (Week 31 Day 5, products search by town and a Verified filter)
//   listMarketplaceProducts: the search word now also matches the shop town (type nairobi and see products from Nairobi shops, as the shops search already does), and a new $8 verified switch keeps only products from verified shops. Both are plain parameters, never spliced into the SQL. Everything else is unchanged.
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/src/services/marketplace.service.md  its own guide
//   apps/api/src/services/marketplaceSession.js  opens the window
//   apps/api/src/services/marketplaceFilters.js  bookmark helper
//   apps/api/src/controllers/marketplace.controller.js  calls these functions
//   sql/migrations/038_marketplace_read.sql  database rules behind it
//   apps/api/src/utils/stockLabel.js  stock number to word
//   apps/api/src/utils/keysetCursor.js  timestamp text for bookmarks
//   apps/api/tests/marketplace.routes.test.js  tests it end to end
//   apps/api/tests/isolation/marketplace.cross-tenant.test.js  proves isolation
//
// WHY THIS FILE EXISTS
//   The marketplace home page needs three things: a page of products from every listed shop, the categories that have products, and the newest shops. This file holds the SQL for all three, and the single definition of what "listed" means.
//
// WHY IMPORTANT
//   It decides what strangers can see. A mistake here is either an empty marketplace or a leak of private details, so it is written to expose only public fields.
//
// DANGER
//   1. If LISTED_WHERE lost a condition, hidden products could show (the database policies would still catch most, which is why both exist).
//   2. If stock were returned as a number instead of a word, competitors could count a shop's stock.
//   3. If SQL were built from buyer text, anyone could inject SQL. Here only fixed SORTS text is spliced in; all buyer values go in as $1..$7 parameters.
//
// WHAT IT SOLVES
//   Real life: the checklist a clerk ticks before a dress may stand in the high-street window: product on, shop on, not taken down, in stock. Then the clerk writes only the label (name, price, photo, shop), never the stockroom ledger.
//
// SYSTEM DESIGN
//   Layer: service (SQL).
//   Buyer phone -> web page (later step) -> GET /v1/marketplace/products
//     -> publicRateLimit (brake) -> marketplace.routes -> marketplace.controller (checks input, sets cache)
//     -> [[ marketplace.service ]] (the SQL) -> marketplaceSession (opens the read-only window)
//     -> Postgres policies "marketplace_read" (migration 038) -> only listed rows come back
//   In: checked params. Out: plain objects with public fields only. Must never: select sku, description, exact stock, tenant_id, WhatsApp number or owner details.
//   Scale: keyset paging (no OFFSET) and partial indexes keep page 1000 as fast as page 1 with thousands of shops. Bad input is stopped earlier. Two requests at once are independent reads.
//   Neighbours: marketplaceSession (window), marketplaceFilters (cursor), utils/stockLabel and utils/keysetCursor (reused).
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth for "listed" (LISTED_FROM/LISTED_WHERE), defence in depth (policy + WHERE), keyset pagination, parameterised SQL, least data (public fields only), DRY (stockLabel and CURSOR_TS_SQL reused).
//
// RULES
//   - A product shows only when product active, not deleted, switched on, not blocked, HAS A PHOTO (image_url); shop active, not blocked, opted in; and not sold out.
//   - The photo rule is a display rule (an empty grey box spoils the page), so it lives in this file and not in the database policies.
//   - A product with no stock rows counts as in stock ("never counted").
//   - Sold-out is judged from stock totals only (reservation holds are private to each shop, so they are not counted).
//   - Fetch limit+1 rows; the extra one says another page exists.
//   - Return only the listed public fields.
//
// WHY IT IS USED
//   Called by marketplace.controller.js. Without it the SQL would sit in controllers.
//
// PRACTICAL EXAMPLE
//   listMarketplaceProducts({q:null, likeQ:null, category:'clothing', shop:null, town:null, sort:'newest', limit:24, cursor:null}) -> {products:[{id,name,price_cents,image_url,stock_label,category,shop:{name,slug,town,verified}}], nextCursor}.
//
// DECISIONS
//   - Reuse CURSOR_TS_SQL so timestamps keep microseconds (otherwise paging skips rows).
//   - Counting stock without reservation holds: stock_reservations is isolated per shop; the cost is that an item held in someone's cart still shows. Accepted for browsing.
//   - Shop-level and product-level checks both written in SQL even though policies exist: if a policy is ever dropped by mistake, the WHERE still protects.
//
// WHERE USED
//   Used by: marketplace.controller.js. Tested by: tests/marketplace.routes.test.js (24 tests) and isolation/marketplace.cross-tenant.test.js.
//
// TRADEOFFS
//   Gain: one place for the rule. Cost: a lateral join per product row for stock totals (fine with the index; revisit if pages slow down). Change it when: services join the marketplace or featured shops need ranking.
//
// HOW TO USE
//   const { products, nextCursor } = await listMarketplaceProducts(params); const cats = await listMarketplaceCategories(); const shops = await listMarketplaceShops(12);
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a school fees app: a public list of schools with open places. Replace LISTED_WHERE with your own "published" rule and keep the page + cursor shape.
//   Example 2, a farm produce market: replace products with produce, tenants with farms.
//   Rahisisha-specific: brand_profiles, M-Pesa. General: LISTED_WHERE, keyset, fetch limit+1.
//   Checklist: copy this file, the session helper, filters, controller, routes and tests; run the isolation test first.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a product that should show is missing. Check, in order: status, deleted_at, list_in_marketplace, image_url (no photo = not shown), shop list_in_marketplace, tenants.status, marketplace_blocked_at, stock total.
//   Symptom: page 2 repeats rows. Cause: cursor value lost microseconds; check CURSOR_TS_SQL.
//   Symptom: 500 "column does not exist". Cause: migration 038 not run.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   LISTED_FROM/LISTED_WHERE define listed. SORTS holds fixed SQL for each sort. listMarketplaceProducts builds the query with parameters $1..$7, fetches limit+1, shapes public fields, makes the bookmark. listMarketplaceCategories counts listed products per category. listMarketplaceShops groups by shop, newest listing first.
// =============================================================================


// withMarketplaceRead opens the read-only window; encodeMarketCursor makes the next-page bookmark; CURSOR_TS_SQL keeps timestamp microseconds so paging never skips a row; stockLabel turns a stock number into the word the buyer sees.
import { withMarketplaceRead } from './marketplaceSession.js';
import { encodeMarketCursor } from './marketplaceFilters.js';
import { encodeShopCursor } from './marketplaceShopFilters.js';
import { CURSOR_TS_SQL } from '../utils/keysetCursor.js';
import { stockLabel } from '../utils/stockLabel.js';

// LISTED_FROM + LISTED_WHERE: the ONE definition of "this product is on the marketplace".
// The database rules (migration 038) already hide everything else; these conditions repeat the same
// rule on purpose, so a mistake in one place is caught by the other (defence in depth).
//   p = product, t = its shop, b = the shop's business card, c = its category (may be none),
//   tot = how many stock rows it has and the total left (never sent out as a number).
// A product shows when ALL are true: product active, not deleted, switched on for the marketplace and not
// blocked by head office; it has a photo; the shop active, not blocked, and has switched the marketplace on; and it is not sold out.
// The photo rule is about looks, not privacy, so it lives here and not in the database policies: a product
// without a photo would be an empty grey box on the marketplace homepage (decided with Sheryl, Week 30 Day 3).
// Real life: the checklist the clerk ticks before a dress goes into the shop window on the high street.
const LISTED_FROM = `
  FROM products p
  JOIN tenants t          ON t.id = p.tenant_id
  JOIN brand_profiles b   ON b.tenant_id = p.tenant_id
  LEFT JOIN categories c  ON c.id = p.category_id AND c.active
  LEFT JOIN LATERAL (
    SELECT COUNT(*)::int AS n, COALESCE(SUM(GREATEST(v.stock, 0)), 0)::int AS total
      FROM product_variants v
     WHERE v.product_id = p.id AND v.deleted_at IS NULL
  ) tot ON TRUE`;

// The conditions half of the rule above (see the explanation above LISTED_FROM). Every line is one tick on the clerk's checklist.
const LISTED_WHERE = `
  WHERE p.status = 'active'
    AND p.deleted_at IS NULL
    AND p.list_in_marketplace
    AND p.marketplace_blocked_at IS NULL
    AND p.image_url IS NOT NULL
    AND t.status = 'active'
    AND t.marketplace_blocked_at IS NULL
    AND b.list_in_marketplace
    AND (tot.n = 0 OR tot.total > 0)`;

// SORTS: for each sort word, the exact SQL pieces. Fixed text, never built from what the buyer typed.
//   order  = how rows are ordered      after = "rows after the bookmark"      cursorValue = the value to remember
const SORTS = {
  newest: {
    order: 'p.created_at DESC, p.id DESC',
    after: '($6::timestamptz IS NULL OR (p.created_at, p.id) < ($6::timestamptz, $7::uuid))',
    cursorValue: CURSOR_TS_SQL('p.created_at'),
  },
  price_asc: {
    order: 'p.price_cents ASC, p.id ASC',
    after: '($6::int IS NULL OR (p.price_cents, p.id) > ($6::int, $7::uuid))',
    cursorValue: 'p.price_cents::text',
  },
  price_desc: {
    order: 'p.price_cents DESC, p.id DESC',
    after: '($6::int IS NULL OR (p.price_cents, p.id) < ($6::int, $7::uuid))',
    cursorValue: 'p.price_cents::text',
  },
};

// listMarketplaceProducts(params): one page of products from every listed shop.
//   params = the checked values from parseMarketplaceQuery().
//   Returns { products, nextCursor }. Each product has only public fields.
export async function listMarketplaceProducts(params) {
  const sort = SORTS[params.sort];
  return withMarketplaceRead(async (db) => {
    const { rows } = await db.query(
      `SELECT p.id, p.name, p.price_cents, p.image_url,
              ${sort.cursorValue} AS cursor_value,
              tot.n AS stock_rows, tot.total AS stock_total,
              t.name AS shop_name, t.slug AS shop_slug, (t.verified_at IS NOT NULL) AS shop_verified,
              b.town AS shop_town,
              c.slug AS category_slug, c.name AS category_name
         ${LISTED_FROM}
         ${LISTED_WHERE}
          AND ($1::text IS NULL OR p.name ILIKE $1 OR t.name ILIKE $1 OR b.town ILIKE $1)
          AND ($2::text IS NULL OR c.slug = $2)
          AND ($3::text IS NULL OR t.slug = $3)
          AND ($4::text IS NULL OR lower(b.town) = $4)
          AND (NOT $8::boolean OR t.verified_at IS NOT NULL)
          AND ${sort.after}
        ORDER BY ${sort.order}
        LIMIT $5`,
      [
        params.likeQ,
        params.category,
        params.shop,
        params.town,
        params.limit + 1,                       // one spare row tells us another page exists
        params.cursor ? params.cursor.value : null,
        params.cursor ? params.cursor.id : null,
        params.verified === true,               // (Week 31 Day 5) only verified shops when switched on
      ]
    );

// hasMore: we asked for one spare row; if it exists there is another page. page: the rows we actually return. last: the final row, which becomes the bookmark.
    // Real life: asking for 25 to show 24, so we know whether to draw a Next button.
    const hasMore = rows.length > params.limit;
    const page = hasMore ? rows.slice(0, params.limit) : rows;
    const last = page[page.length - 1];

    const products = page.map((r) => ({
      id: r.id,
      name: r.name,
      price_cents: r.price_cents,
      image_url: r.image_url,
      // ONE word, never the number. A product whose stock was never counted is simply "in_stock".
      stock_label: r.stock_rows === 0 ? 'in_stock' : stockLabel(r.stock_total),
      category: r.category_slug ? { slug: r.category_slug, name: r.category_name } : null,
      shop: { name: r.shop_name, slug: r.shop_slug, town: r.shop_town, verified: r.shop_verified },
    }));

// The answer: the page of products and the bookmark for the next page (null on the last page).
    return {
      products,
      nextCursor: hasMore ? encodeMarketCursor(params.sort, last.cursor_value, last.id) : null,
    };
  });
}

// listMarketplaceCategories(): the categories that have at least one listed product, with how many.
//   Returns [{ slug, name, count }] in the usual category order. For the pills on the marketplace home.
export async function listMarketplaceCategories() {
  return withMarketplaceRead(async (db) => {
    const { rows } = await db.query(
      `SELECT c.slug, c.name, COUNT(*)::int AS count
         ${LISTED_FROM}
         ${LISTED_WHERE}
          AND c.id IS NOT NULL
        GROUP BY c.slug, c.name, c.sort_order
        ORDER BY c.sort_order, c.name`
    );
    return rows;
  });
}

// listMarketplaceShops(limit): shops that have at least one listed product, newest listing first.
//   Returns [{ name, slug, town, short_description, verified, product_count }]. For "New shops".
//   Never the WhatsApp number, the owner or anything private.
export async function listMarketplaceShops(limit) {
  return withMarketplaceRead(async (db) => {
    const { rows } = await db.query(
      `SELECT t.name, t.slug, b.town, b.short_description,
              (t.verified_at IS NOT NULL) AS verified,
              COUNT(*)::int AS product_count,
              MAX(p.created_at) AS newest
         ${LISTED_FROM}
         ${LISTED_WHERE}
        GROUP BY t.id, t.name, t.slug, b.town, b.short_description, t.verified_at
        ORDER BY newest DESC, t.slug
        LIMIT $1`,
      [limit]
    );
    return rows.map(({ newest, ...shop }) => shop);
  });
}

// =============================================================================
// (Week 30 Day 3, marketplace shops filters) ADDED: shops search and towns.
// The older listMarketplaceShops above is unchanged (the home page still uses it).
// =============================================================================

// SHOP_SORTS: fixed SQL for each shop sort (never built from user words).
//   newest: the shop with the newest listed product first. most_products: the shop with the most listed products first.
//   Both end with t.slug ASC so two shops never tie. `after` is the keyset rule: only shops after the bookmark.
const SHOP_SORTS = {
  newest: {
    order: 'MAX(p.created_at) DESC, t.slug ASC',
    after: '($6::timestamptz IS NULL OR MAX(p.created_at) < $6::timestamptz OR (MAX(p.created_at) = $6::timestamptz AND t.slug > $7::text))',
    cursorValue: CURSOR_TS_SQL('MAX(p.created_at)'),
  },
  most_products: {
    order: 'COUNT(*) DESC, t.slug ASC',
    after: '($6::int IS NULL OR COUNT(*) < $6::int OR (COUNT(*) = $6::int AND t.slug > $7::text))',
    cursorValue: 'COUNT(*)::text',
  },
};

// searchMarketplaceShops(params): one page of shops that have at least one listed product.
//   params = the checked values from parseShopsQuery(). Returns { shops, nextCursor }.
//   Each shop: name, slug, town, short_description, verified, product_count, categories (up to 3, from what it sells).
//   WHERE keeps the "listed" rule (and the town / verified switches, which are per shop).
//   HAVING handles the per-shop questions: does the search word match the shop's name, description or town, or any product it sells, or the name of a category it sells in (so "dress" finds shops that sell dresses, and "nairobi" finds shops in Nairobi); does the shop sell in the chosen category.
//   Real life: "verified shoe shops in Nairobi, most products first".
export async function searchMarketplaceShops(params) {
  const sort = SHOP_SORTS[params.sort];
  return withMarketplaceRead(async (db) => {
    const { rows } = await db.query(
      `SELECT t.name, t.slug, b.town, b.short_description,
              (t.verified_at IS NOT NULL) AS verified,
              COUNT(*)::int AS product_count,
              ${sort.cursorValue} AS cursor_value,
              COALESCE(jsonb_agg(DISTINCT jsonb_build_object('slug', c.slug, 'name', c.name))
                       FILTER (WHERE c.slug IS NOT NULL), '[]'::jsonb) AS categories
         ${LISTED_FROM}
         ${LISTED_WHERE}
          AND ($2::text IS NULL OR lower(b.town) = $2)
          AND (NOT $3::boolean OR t.verified_at IS NOT NULL)
        GROUP BY t.id, t.name, t.slug, b.town, b.short_description, t.verified_at
       HAVING ($1::text IS NULL OR t.name ILIKE $1 OR b.short_description ILIKE $1 OR b.town ILIKE $1
               OR bool_or(p.name ILIKE $1) OR bool_or(c.name ILIKE $1))
          AND ($4::text IS NULL OR bool_or(c.slug = $4))
          AND ${sort.after}
        ORDER BY ${sort.order}
        LIMIT $5`,
      [
        params.likeQ,
        params.town,
        params.verified,
        params.category,
        params.limit + 1,                        // one spare row tells us another page exists
        params.cursor ? params.cursor.value : null,
        params.cursor ? params.cursor.slug : null,
      ]
    );

    const hasMore = rows.length > params.limit;
    const page = hasMore ? rows.slice(0, params.limit) : rows;
    const last = page[page.length - 1];

    const shops = page.map((r) => ({
      name: r.name,
      slug: r.slug,
      town: r.town,
      short_description: r.short_description,
      verified: r.verified,
      product_count: r.product_count,
      categories: r.categories.slice(0, 3),
    }));

    return {
      shops,
      nextCursor: hasMore ? encodeShopCursor(params.sort, last.cursor_value, last.slug) : null,
    };
  });
}

// listMarketplaceShopTowns(params): the towns that have at least one listed shop, with how many shops each.
//   params (all optional) = { likeQ, category, verified } from parseShopsQuery(), the SAME search word, category and
//   verified switch the shops list is using. So the number on a town chip is the number of shops you would see
//   if you tapped it: type "dress" and "Nairobi" shows only the Nairobi shops that sell dresses (UPDATED, filters that scale).
//   The town itself is never a filter here (a town chip must still show the OTHER towns), and with no params every
//   listed shop counts, exactly as before.
//   Towns are grouped ignoring capital letters ("nairobi" and "Nairobi" are one town). Biggest towns first, at most 50.
//   Real life: the town chips and the "More towns" list on the shops page.
export async function listMarketplaceShopTowns(params = {}) {
  const { likeQ = null, category = null, verified = false } = params;
  return withMarketplaceRead(async (db) => {
    // Step 1 (matching): one row per shop that passes the same rules as the shops search.
    // Step 2: count those shops per town.
    const { rows } = await db.query(
      `WITH matching AS (
         SELECT t.id, b.town
           ${LISTED_FROM}
           ${LISTED_WHERE}
            AND b.town IS NOT NULL AND btrim(b.town) <> ''
            AND (NOT $3::boolean OR t.verified_at IS NOT NULL)
          GROUP BY t.id, b.town
         HAVING ($1::text IS NULL OR MAX(t.name) ILIKE $1 OR MAX(b.short_description) ILIKE $1 OR b.town ILIKE $1
                 OR bool_or(p.name ILIKE $1) OR bool_or(c.name ILIKE $1))
            AND ($2::text IS NULL OR bool_or(c.slug = $2))
       )
       SELECT MIN(town) AS town, COUNT(*)::int AS shop_count
         FROM matching
        GROUP BY lower(btrim(town))
        ORDER BY shop_count DESC, MIN(town)
        LIMIT 50`,
      [likeQ, category, verified]
    );
    return rows;
  });
}
