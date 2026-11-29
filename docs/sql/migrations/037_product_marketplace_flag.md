# Migration 037: each product can be switched onto the marketplace

**FILE:** `sql/migrations/037_product_marketplace_flag.sql`   **Added in:** Week 30 Day 3, Products page, step 1
**RELATED FILES:** Code [037_product_marketplace_flag.sql](../../../sql/migrations/037_product_marketplace_flag.sql) · mirrored in [SCHEMA.sql](../../../sql/SCHEMA.sql) (section 34; CI builds from it) · written and read by [products.controller.js](../../../apps/api/src/controllers/products.controller.js) ([guide](../../../apps/api/docs/src/controllers/products.controller.md)) · counted by [productCounts.service.js](../../../apps/api/src/services/productCounts.service.js) ([guide](../../../apps/api/docs/src/services/productCounts.service.md)) · filtered by [productFilters.js](../../../apps/api/src/services/productFilters.js) ([guide](../../../apps/api/docs/src/services/productFilters.md)) · tested by [products.listing.test.js](../../../apps/api/tests/products.listing.test.js) ([guide](../../../apps/api/docs/tests/products.listing.test.md)) · builds on the shop-level switch in [033](033_brand_profile_marketplace.md) · previous: [036 guide](036_stock_holds_and_order_source.md)

## 1. WHY THIS FILE EXISTS
The new Products page lets the owner choose, product by product, what is also shown on the marketplace. Migration 033 stores that choice for the whole SHOP. This adds the same yes/no for ONE PRODUCT.

## 2. WHY IMPORTANT
The marketplace plans sell "one listing for KES 300 a week". That is only possible if one product can be on or off by itself. Without this column the choice has nowhere to live.

## 3. DANGER IF YOU OMIT IT
The API now names `list_in_marketplace` in its INSERT, UPDATE and list query. On a database without the column every `/v1/products` call fails with a 500. Apply this file BEFORE (or right after) the new API goes live. CI builds from `SCHEMA.sql`, so that file carries the same column.

## 4. WHAT IT SOLVES
"Did the owner agree to show THIS product on the marketplace?" Default is false: nothing is public until the owner says yes.

## 5. SYSTEM DESIGN
Layer: database. Flow: owner switch -> `PATCH /v1/products/:id` -> controller -> `products.list_in_marketplace`. Later the marketplace query will read it together with `status = 'active'` and the shop switch (033). It stores a choice only; it never decides who may SEE a product. One boolean per row: 10,000 shops cost nothing extra. Two taps at once: the last one wins, which is right for a switch.

## 6. SYSTEM DESIGN PRINCIPLE
Consent sits next to the thing it controls. Default closed. Additive change (expand, never break).

## 7. RULES
1. `BOOLEAN NOT NULL DEFAULT false`.
2. It does NOT replace `status`: a product shows on the marketplace only when it is active AND this is true AND the shop agreed.
3. Safe to run twice (`IF NOT EXISTS`). Policies stay at 27 (the existing forced policy covers the new column).

## 8. PRACTICAL EXAMPLE
Wanjiru switches "On the marketplace" on for the blouse only. The polo shirt stays on her shop link. Strangers can find the blouse; not the polo.

## 9. DECISIONS
A column, not a listings table: one yes/no does not need a table. When payment and expiry arrive (Batch 5) a listings table can be added next to it. No index yet, because the marketplace query does not exist; build the partial index when it does.

## 10. WHERE USED
Applied once per database: local, Neon staging, production.

## 11. TRADEOFFS
+ Tiny, additive, reversible. - It records the choice only; paid listings and expiry come later.

## 12. HOW TO USE
1. Back up Neon (new branch).
2. `psql $env:NEON_URL -v ON_ERROR_STOP=1 -f sql/migrations/037_product_marketplace_flag.sql` (database `rahisisha`).
3. Check: `\d products` shows `list_in_marketplace | boolean | not null | false`.
Locally and in CI: `bash scripts/reset-db.sh` rebuilds from `SCHEMA.sql` (the column is inside the products table there).

## 13. REUSE IN FUTURE PROJECTS
(a) Salon app: a per-service "show on the booking site" switch so staff-only services stay private. (b) School fee app: a per-event "show to parents" switch. Copy the column and the false default; rename it. Rahisisha-specific: the word marketplace.

## 14. LINE BY LINE
```sql
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS list_in_marketplace BOOLEAN NOT NULL DEFAULT false;
```
- `ALTER TABLE products`: change the existing table; nothing is recreated.
- `ADD COLUMN IF NOT EXISTS`: add it once; running the file again does nothing (no error).
- `BOOLEAN`: only true or false.
- `NOT NULL`: never "unknown". Real life: a sticker is either on or off.
- `DEFAULT false`: every product that already exists, and every new one that does not mention it, is OFF.

## 15. WHEN SOMETHING GOES WRONG
- "relation products does not exist": wrong database. `\l`, then connect to `rahisisha`.
- "must be owner of table": run as the owner role.
- CI: "column list_in_marketplace does not exist": `SCHEMA.sql` was not updated.
- `/v1/products` answers 500 after deploy: the API is live but this file was not applied. Apply it; no restart needed.
- Undo: `ALTER TABLE products DROP COLUMN IF EXISTS list_in_marketplace;` (loses which products were switched on; deploy the old API first).

## 16. IF YOU ONLY READ THIS PART
One new yes/no per product, off by default, so the owner can put single products on the marketplace. Apply it to Neon before the API that uses it.
