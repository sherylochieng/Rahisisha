# marketplace.service.js: the three marketplace questions (products, categories, shops)

**FILE:** `apps/api/src/services/marketplace.service.js`   **Added in:** Week 30 Day 3, marketplace data API (step 3)
**RELATED FILES:** [marketplace.service.md](marketplace.service.md) its own guide · [marketplaceSession.js](../../../src/services/marketplaceSession.js) opens the window · [marketplaceFilters.js](../../../src/services/marketplaceFilters.js) bookmark helper · [marketplace.controller.js](../../../src/controllers/marketplace.controller.js) calls these functions · [038_marketplace_read.sql](../../../../../sql/migrations/038_marketplace_read.sql) database rules behind it · [stockLabel.js](../../../src/utils/stockLabel.js) stock number to word · [keysetCursor.js](../../../src/utils/keysetCursor.js) timestamp text for bookmarks · [marketplace.routes.test.js](../../../tests/marketplace.routes.test.js) tests it end to end · [marketplace.cross-tenant.test.js](../../../tests/isolation/marketplace.cross-tenant.test.js) proves isolation

## 1. WHY THIS FILE EXISTS
The marketplace home page needs three things: a page of products from every listed shop, the categories that have products, and the newest shops. This file holds the SQL for all three, and the single definition of what "listed" means.

## 2. WHY IMPORTANT
It decides what strangers can see. A mistake here is either an empty marketplace or a leak of private details, so it is written to expose only public fields.

## 3. DANGER
1. If LISTED_WHERE lost a condition, hidden products could show (the database policies would still catch most, which is why both exist).
2. If stock were returned as a number instead of a word, competitors could count a shop's stock.
3. If SQL were built from buyer text, anyone could inject SQL. Here only fixed SORTS text is spliced in; all buyer values go in as $1..$7 parameters.

## 4. WHAT IT SOLVES
Real life: the checklist a clerk ticks before a dress may stand in the high-street window: product on, shop on, not taken down, in stock. Then the clerk writes only the label (name, price, photo, shop), never the stockroom ledger.

## 5. SYSTEM DESIGN
Layer: service (SQL).
Buyer phone -> web page (later step) -> GET /v1/marketplace/products
  -> publicRateLimit (brake) -> marketplace.routes -> marketplace.controller (checks input, sets cache)
  -> [[ marketplace.service ]] (the SQL) -> marketplaceSession (opens the read-only window)
  -> Postgres policies "marketplace_read" (migration 038) -> only listed rows come back
In: checked params. Out: plain objects with public fields only. Must never: select sku, description, exact stock, tenant_id, WhatsApp number or owner details.
Scale: keyset paging (no OFFSET) and partial indexes keep page 1000 as fast as page 1 with thousands of shops. Bad input is stopped earlier. Two requests at once are independent reads.
Neighbours: marketplaceSession (window), marketplaceFilters (cursor), utils/stockLabel and utils/keysetCursor (reused).

## 6. SYSTEM DESIGN PRINCIPLE
Single source of truth for "listed" (LISTED_FROM/LISTED_WHERE), defence in depth (policy + WHERE), keyset pagination, parameterised SQL, least data (public fields only), DRY (stockLabel and CURSOR_TS_SQL reused).

## 7. RULES
- A product shows only when product active, not deleted, switched on, not blocked, HAS A PHOTO (image_url); shop active, not blocked, opted in; and not sold out.
- The photo rule is a display rule (an empty grey box spoils the page), so it lives in this file and not in the database policies.
- A product with no stock rows counts as in stock ("never counted").
- Sold-out is judged from stock totals only (reservation holds are private to each shop, so they are not counted).
- Fetch limit+1 rows; the extra one says another page exists.
- Return only the listed public fields.

## 8. WHY IT IS USED
Called by marketplace.controller.js. Without it the SQL would sit in controllers.

## 9. PRACTICAL EXAMPLE
listMarketplaceProducts({q:null, likeQ:null, category:'clothing', shop:null, town:null, sort:'newest', limit:24, cursor:null}) -> {products:[{id,name,price_cents,image_url,stock_label,category,shop:{name,slug,town,verified}}], nextCursor}.

## 10. DECISIONS
- Reuse CURSOR_TS_SQL so timestamps keep microseconds (otherwise paging skips rows).
- Counting stock without reservation holds: stock_reservations is isolated per shop; the cost is that an item held in someone's cart still shows. Accepted for browsing.
- Shop-level and product-level checks both written in SQL even though policies exist: if a policy is ever dropped by mistake, the WHERE still protects.

## 11. WHERE USED
Used by: marketplace.controller.js. Tested by: tests/marketplace.routes.test.js (24 tests) and isolation/marketplace.cross-tenant.test.js.

## 12. TRADEOFFS
Gain: one place for the rule. Cost: a lateral join per product row for stock totals (fine with the index; revisit if pages slow down). Change it when: services join the marketplace or featured shops need ranking.

## 13. HOW TO USE
const { products, nextCursor } = await listMarketplaceProducts(params); const cats = await listMarketplaceCategories(); const shops = await listMarketplaceShops(12);

## 14. REUSE IN FUTURE PROJECTS
Example 1, a school fees app: a public list of schools with open places. Replace LISTED_WHERE with your own "published" rule and keep the page + cursor shape.
Example 2, a farm produce market: replace products with produce, tenants with farms.
Rahisisha-specific: brand_profiles, M-Pesa. General: LISTED_WHERE, keyset, fetch limit+1.
Checklist: copy this file, the session helper, filters, controller, routes and tests; run the isolation test first.

## 15. WHEN SOMETHING GOES WRONG
Symptom: a product that should show is missing. Check, in order: status, deleted_at, list_in_marketplace, image_url (no photo = not shown), shop list_in_marketplace, tenants.status, marketplace_blocked_at, stock total.
Symptom: page 2 repeats rows. Cause: cursor value lost microseconds; check CURSOR_TS_SQL.
Symptom: 500 "column does not exist". Cause: migration 038 not run.

## 16. LINE BY LINE
See the comments above each piece; the guide quotes them below.

```js
import { withMarketplaceRead } from './marketplaceSession.js';
import { encodeMarketCursor } from './marketplaceFilters.js';
import { CURSOR_TS_SQL } from '../utils/keysetCursor.js';
import { stockLabel } from '../utils/stockLabel.js';
```
In plain words: withMarketplaceRead opens the read-only window; encodeMarketCursor makes the next-page bookmark; CURSOR_TS_SQL keeps timestamp microseconds so paging never skips a row; stockLabel turns a stock number into the word the buyer sees.

```js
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
```
In plain words: LISTED_FROM + LISTED_WHERE: the ONE definition of "this product is on the marketplace". The database rules (migration 038) already hide everything else; these conditions repeat the same rule on purpose, so a mistake in one place is caught by the other (defence in depth). p = product, t = its shop, b = the shop's business card, c = its category (may be none), tot = how many stock rows it has and the total left (never sent out as a number). A product shows when ALL are true: product active, not deleted, switched on for the marketplace and not blocked by head office; it has a photo; the shop active, not blocked, and has switched the marketplace on; and it is not sold out. The photo rule is about looks, not privacy, so it lives here and not in the database policies: a product without a photo would be an empty grey box on the marketplace homepage (decided with Sheryl, Week 30 Day 3). Real life: the checklist the clerk ticks before a dress goes into the shop window on the high street.

```js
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
```
In plain words: The conditions half of the rule above (see the explanation above LISTED_FROM). Every line is one tick on the clerk's checklist.

```js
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
```
In plain words: SORTS: for each sort word, the exact SQL pieces. Fixed text, never built from what the buyer typed. order  = how rows are ordered      after = "rows after the bookmark"      cursorValue = the value to remember

```js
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
          AND ($1::text IS NULL OR p.name ILIKE $1 OR t.name ILIKE $1)
          AND ($2::text IS NULL OR c.slug = $2)
          AND ($3::text IS NULL OR t.slug = $3)
          AND ($4::text IS NULL OR lower(b.town) = $4)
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
      ]
    );
```
In plain words: listMarketplaceProducts(params): one page of products from every listed shop. params = the checked values from parseMarketplaceQuery(). Returns { products, nextCursor }. Each product has only public fields.

```js
    const hasMore = rows.length > params.limit;
    const page = hasMore ? rows.slice(0, params.limit) : rows;
    const last = page[page.length - 1];
```
In plain words: hasMore: we asked for one spare row; if it exists there is another page. page: the rows we actually return. last: the final row, which becomes the bookmark. Real life: asking for 25 to show 24, so we know whether to draw a Next button.

```js
    const products = page.map((r) => ({
      id: r.id,
      name: r.name,
      price_cents: r.price_cents,
      image_url: r.image_url,
      stock_label: r.stock_rows === 0 ? 'in_stock' : stockLabel(r.stock_total),
      category: r.category_slug ? { slug: r.category_slug, name: r.category_name } : null,
      shop: { name: r.shop_name, slug: r.shop_slug, town: r.shop_town, verified: r.shop_verified },
    }));
```
In plain words: ONE word, never the number. A product whose stock was never counted is simply "in_stock".

```js
    return {
      products,
      nextCursor: hasMore ? encodeMarketCursor(params.sort, last.cursor_value, last.id) : null,
    };
  });
}
```
In plain words: The answer: the page of products and the bookmark for the next page (null on the last page).

```js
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
```
In plain words: listMarketplaceCategories(): the categories that have at least one listed product, with how many. Returns [{ slug, name, count }] in the usual category order. For the pills on the marketplace home.

```js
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
```
In plain words: listMarketplaceShops(limit): shops that have at least one listed product, newest listing first. Returns [{ name, slug, town, short_description, verified, product_count }]. For "New shops". Never the WhatsApp number, the owner or anything private.

## 17. IF YOU ONLY READ THIS PART
One definition of listed, parameterised SQL, public fields only, stock as a word. If the marketplace rule changes, change the policy in migration 038 AND LISTED_WHERE here.


## ADDED (Week 30 Day 3, marketplace shops filters): searchMarketplaceShops and listMarketplaceShopTowns

Two new functions were added at the END of the file. `listMarketplaceShops` and everything above it are unchanged, because the home page still uses the plain newest-first list.

**searchMarketplaceShops(params)** returns `{ shops, nextCursor }`. It reuses LISTED_FROM and LISTED_WHERE, so a shop is shown only when it has at least one listed product (the same rule as the product list). The town and verified switches are extra `AND` lines in WHERE because they are facts about the shop. The search words and the category question are in HAVING, because they are questions about the shop as a group: `t.name ILIKE` or `short_description ILIKE`, and `bool_or(c.slug = $4)` ("does this shop sell anything in the category"). This way `product_count` stays the shop's TOTAL listed products even when a category filter is on. Each shop also gets its categories (up to 3) from what it sells, using `jsonb_agg(DISTINCT ...)`. The sorts live in SHOP_SORTS (fixed SQL, never built from user words): `newest` (shop with the newest listed product first) and `most_products`, both ending with `t.slug ASC`. The keyset rule in `after` works on the pair (sort value, slug), and the bookmark is made by `encodeShopCursor`.

**listMarketplaceShopTowns()** groups listed shops by town (ignoring capital letters) and returns `[{ town, shop_count }]`, at most 30. The shops page turns this into the town chips, so a town with one shop still shows.

When something goes wrong: if `searchMarketplaceShops` throws "inconsistent types deduced for parameter $6", a sort's `after` uses $6 with two different casts. Each sort must use only one cast.


## UPDATED (Week 30 Day 3, shops search words): what the search box matches

`searchMarketplaceShops` now matches the search word against the shop's name, description and town, against ANY product the shop sells (`bool_or(p.name ILIKE ...)`), and against the names of the categories it sells in (`bool_or(c.name ILIKE ...)`). So "dress" finds the shops that sell dresses and "nairobi" finds shops in Nairobi. It is still inside HAVING, so `product_count` stays the shop's total listed products. Real life: a shopper types "ankara" and gets every shop with an ankara product, not just a shop called Ankara.

## UPDATED (Week 30 Day 3, filters that scale): town counts follow the search

`listMarketplaceShopTowns(params)` now takes an optional `{ likeQ, category, verified }`, the same three values the shops search uses. With none, it behaves exactly as before (every listed shop counts). With them, the count on a town is the number of shops you would see if you tapped it.

How it works, in plain words:

```sql
WITH matching AS (
  SELECT t.id, b.town ... GROUP BY t.id, b.town
  HAVING (search word matches name, description, town, a product or a category) AND (sells in the category)
)
SELECT MIN(town) AS town, COUNT(*)::int AS shop_count FROM matching GROUP BY lower(btrim(town)) ...
```

- Step 1 (`matching`) is one row per shop that passes the same rules as the shops search, so the numbers can never disagree with the list.
- Step 2 counts those shops per town. Towns are grouped ignoring capital letters.
- The town itself is NOT a filter here, otherwise picking Nairobi would make every other town disappear from the chips.
- The limit went from 30 to 50 towns because the web page now hides the long tail behind "More towns".

Real life: you type "dress". Kitengela has 9 shops but only 3 sell dresses, so its chip says 3. Nairobi sells only shoes, so it drops out of the list.

When something goes wrong: if a town chip number does not match the list, compare the `HAVING` here with the `HAVING` in `searchMarketplaceShops`; they must stay identical. Test 32 in `marketplace.routes.test.js` guards this.

## UPDATE (Week 31 Day 5, products search by town and the same filters as Explore shops)

- **Search by town.** In `listMarketplaceProducts` the search word now also matches the shop's town (`b.town ILIKE $1`), so typing `nairobi` finds products from Nairobi shops, as the shops search already did.
- **Verified only.** A new `$8` switch (`NOT $8 OR t.verified_at IS NOT NULL`) keeps only products from verified shops. Both are plain parameters, never spliced into the SQL, so there is no new injection door.
- **When something goes wrong:** the town search returns nothing -> the shop has no town saved on its business card; Verified only returns nothing -> no verified shop has listed products. Nothing else in this guide changed.

Nothing was removed from this guide by this update.
