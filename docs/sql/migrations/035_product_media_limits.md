# 035_product_media_limits.sql: the "at most 3 photos" wall in the database

**FILE:** `sql/migrations/035_product_media_limits.sql`   **Added in:** Week 30 Day 3, Feature 3 (product photos), step 1
**Tests that prove it:** `apps/api/tests/photos.routes.test.js` (tests 14, 15, 16)

## 1. WHY THIS FILE EXISTS
A product can now have up to **three photos**. The table that holds photos, `product_media`, was created in migration 007 for a future gallery, but it had no limit and nothing wrote to it. This migration does two things:
1. It puts the rule "at most 3, in a fixed order" **inside the database**.
2. It copies the single photo every product already has (`products.image_url`) into `product_media`, so the new photo list starts out matching what shoppers see today.

## 2. WHY IMPORTANT
The API also refuses a fourth photo, but a rule that lives only in code can be skipped by a bug, a script or a direct write. When the database holds the rule too, three photos is the most a product can ever have, whoever is writing. This is called **defence in depth**: a polite check in the API, a hard wall in the database.

## 3. DANGER
1. It adds a CHECK (`position` 0 to 2) and a UNIQUE index (`product_id`, `position`). If old rows broke them, the migration would stop with an error. Nothing wrote to `product_media` before this feature, so there should be none. **Take a backup (`pg_dump`) before running it on Neon.**
2. It **copies** `products.image_url`. It does not change or remove it. `image_url` stays as the "cover photo shortcut" that the shop page, the owner's product list and (later) the marketplace read.
3. `product_media` has **forced row level security**. The copy therefore runs one shop at a time and tells the database which shop it is working for (`set_config('app.current_tenant', ...)`), exactly as the API does. No policy is added or changed (the policy count stays at 27).
4. It is safe to run twice: the constraint is only added if it is missing, the index uses `IF NOT EXISTS`, and a product that already has a photo row is skipped by the copy.
5. Run it as the table owner (postgres locally, the owner role on Neon).

## 4. WHAT IT SOLVES
- "A product never has more than 3 photos."
- "Photo 1 (position 0) is the cover." One agreed meaning of the order.
- "Every photo that exists today keeps showing."

## 5. SYSTEM DESIGN PRINCIPLE
**Defence in depth**, and **never break what works**: the old column `image_url` stays, so no screen that already shows a photo needs to change on the day this runs.

## 6. RULES
1. `position` can only be 0, 1 or 2. Position 0 is the cover.
2. A product has at most one photo per position, so at most three in total.
3. `products.image_url` always equals the position-0 photo (or null). The API (`productPhotos.service.js`) keeps them in step; this migration starts them in step.
4. Owner photos are saved as `approved = TRUE` (the owner chose them herself; ADR-015 says nothing goes public until approved).

## 7. PRACTICAL EXAMPLE
Mama Njeri's Ankara dress has one photo today (`image_url`). After the migration, the same address is also a `product_media` row at position 0. Later she adds two more: they become positions 1 and 2. A fourth would need position 3 (refused by the CHECK) or a position already taken (refused by the UNIQUE index).

## 8. DECISIONS
- **Reuse `product_media`** instead of creating a new table. The photo guide already said a gallery would use it; two tables for photos would confuse everyone.
- The address goes in `original_url` (the column that exists). `enhanced_url` and `approved` stay for the later enhancement idea.
- **No `https` CHECK** here: an existing isolation test writes a plain placeholder address, and the API already refuses anything that is not a Cloudinary `https` address of the shop.
- **Backfill one shop at a time**, so it works the same whether the migration role bypasses row level security (postgres locally) or not.

## 9. WHERE USED
`productPhotos.service.js` (reads and writes the rows), `photos.controller.js`.

## 10. TRADEOFFS
+ Hard limit, no new table, nothing existing breaks.
- Reordering rewrites the (at most 3) rows instead of moving one number. With three rows that costs nothing.

## 11. HOW TO USE
Local: `psql -d rahisisha -f sql/migrations/035_product_media_limits.sql` (as the table owner).
Neon: back up first, then the same file with the owner connection. **Apply it to Neon BEFORE (or together with) deploying the API that reads the photos**, or the new photo routes will fail on the live site (same lesson as migration 027).

## 12. PIECE BY PIECE
- `BEGIN; ... COMMIT;`: all or nothing. If any step fails, nothing is changed.
- `DO $$ ... IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = ...) THEN ALTER TABLE ... ADD CONSTRAINT product_media_position_range CHECK (position BETWEEN 0 AND 2)`: "three seats only". The `IF NOT EXISTS` makes a second run harmless (real life: a sign that says "3 seats" is only screwed on the wall if it is not already there).
- `CREATE UNIQUE INDEX IF NOT EXISTS product_media_product_position_unique ON product_media (product_id, position)`: "one person per seat". Together with the CHECK this is the "never more than 3" wall.
- The copy loop: `FOR t IN SELECT id FROM tenants LOOP` takes each shop in turn. `set_config('app.current_tenant', t.id::text, true)` says "for this transaction, I am working for this shop" (the `true` means it disappears at COMMIT, so nothing leaks). `INSERT ... SELECT ... WHERE NOT EXISTS (...)` copies each product's `image_url` to position 0, marked approved, unless the product already has a photo row. Real life: the clerk opens one shop's drawer at a time, copies what is inside, closes it, and opens the next. He never has two drawers open at once.

## 13. REUSE IN FUTURE PROJECTS
The pattern "put the limit in the database as a CHECK plus a UNIQUE index on (parent, position)" works for any "at most N ordered items per parent" rule: gallery images, checklist steps, pinned items. The backfill loop with `set_config` is the safe way to copy data in a table that has forced row level security.

## Also written into sql/SCHEMA.sql (added after the first push)

A migration only changes a database that already exists (your laptop, Neon). CI and `scripts/reset-db.sh` build a brand-new database from `sql/SCHEMA.sql` alone, so they never see migrations. Every migration that changes a table must therefore ALSO be written into SCHEMA.sql. Migration 035 first went out without that, and tests 14 and 15 in `photos.routes.test.js` failed on CI because the fresh database had no 4th-seat check and no unique seat rule. SCHEMA.sql now holds the same CHECK `product_media_position_range` and UNIQUE index `product_media_product_position_unique` right under table 7. The copy of old `image_url` values (the backfill) is NOT in SCHEMA.sql: a fresh database has no old products to copy. The policy count stays 27.
