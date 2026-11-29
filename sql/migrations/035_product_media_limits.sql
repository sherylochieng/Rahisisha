-- =============================================================================
-- FILE: sql/migrations/035_product_media_limits.sql   (Week 30 Day 3, Feature 3: product photos, step 1)
-- =============================================================================
--
-- WHY THIS FILE EXISTS
--   A product can now have up to THREE photos. The table that holds them,
--   product_media, has existed since migration 007 (it was made for a gallery
--   and for the photo-enhancement idea of ADR-015) but nothing wrote to it, and it
--   had no limit. This file puts the "at most 3, in a fixed order" rule INTO the
--   database, and moves the single photo every product already has into the table.
--
-- WHY IMPORTANT
--   The API also refuses a fourth photo, but a rule that only lives in code can be
--   skipped by a bug or a direct write. When the database holds the rule too, three
--   photos is the most a product can ever have, whoever is writing.
--
-- DANGER
--   1. It adds a CHECK (position 0 to 2) and a UNIQUE index (product + position). If
--      old rows broke them the file would stop with an error. No code wrote to
--      product_media before this feature, so there should be none. Take a pg_dump
--      backup anyway before running it on Neon.
--   2. It COPIES products.image_url into product_media. It does NOT remove or change
--      image_url. That column stays as the "cover photo" shortcut that the shop page,
--      the product list and (later) the marketplace already read.
--   3. product_media has forced row level security. The copy therefore runs one
--      shop at a time, telling the database which shop it is working for, exactly as
--      the API does. No policy is added or changed (the policy count stays at 27).
--   4. Safe to run twice: the constraint and index are only added if missing, and a
--      product that already has a photo row is skipped by the copy.
--   5. Run as the owner of the tables (postgres locally, the owner role on Neon).
--
-- WHAT IT SOLVES
--   "A product never has more than 3 photos." (position can only be 0, 1 or 2, and two
--   photos cannot share a position, so the 4th has nowhere to go.)
--   "Photo 1 (position 0) is the cover." One agreed meaning of the order.
--   "Every photo that exists today keeps showing." (the copy)
--
-- SYSTEM DESIGN PRINCIPLE
--   Defence in depth: the limit lives in the API (a kind message) AND in the database
--   (a hard wall). And never break what works: image_url stays, so no screen that
--   already shows a photo needs to change on the day this runs.
--
-- RULES
--   1. position is 0, 1 or 2. 0 is the cover photo.
--   2. A product has at most one photo per position (so at most 3 in total).
--   3. products.image_url always equals the position-0 photo (or null). The API keeps
--      them in step; this file starts them in step.
--
-- PRACTICAL EXAMPLE
--   Mama Njeri's Ankara dress has one photo today (image_url). After this file, the
--   same address is also a product_media row at position 0. Later she adds two more
--   photos: they become positions 1 and 2. A fourth would need position 3 or a clash
--   with an existing position, and the database says no.
--
-- DECISIONS
--   - We REUSE product_media instead of making a new table. The earlier design note
--     said a gallery would use it, and two tables for photos would confuse everyone.
--   - The photo address goes in original_url (the column that already exists). The
--     enhanced_url / approved columns stay for the later enhancement idea; owner photos
--     are saved as approved = TRUE because the owner chose them herself (ADR-015: nothing
--     goes public until approved).
--   - No https CHECK here: an existing isolation test writes a plain placeholder
--     address, and the API already refuses anything that is not a Cloudinary https
--     address of the shop.
--
-- WHERE USED
--   productPhotos.service.js (reads and writes the rows), photos.controller.js
--
-- TRADEOFFS
--   + Hard limit, no new table, nothing existing breaks.
--   - Order is changed by rewriting the (at most 3) rows, not by moving one number.
--     With only 3 rows that costs nothing.
--
-- HOW TO USE
--   Local (as the table owner):  psql -d rahisisha -f sql/migrations/035_product_media_limits.sql
--   Neon: backup first, then the same file with the owner connection.
-- =============================================================================

BEGIN;

-- PIECE BY PIECE
--   1. CHECK position 0..2 = "only three seats exist".
--   2. UNIQUE (product_id, position) = "one person per seat".
--   3. The copy = "everyone who already has a photo gets seat 0".

-- 1. Three seats only (added only if it is not there yet, so a second run is fine).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'product_media_position_range'
  ) THEN
    ALTER TABLE product_media
      ADD CONSTRAINT product_media_position_range CHECK (position BETWEEN 0 AND 2);
  END IF;
END $$;

-- 2. One photo per seat. Together with step 1 this is the "never more than 3" wall.
CREATE UNIQUE INDEX IF NOT EXISTS product_media_product_position_unique
  ON product_media (product_id, position);

-- 3. Copy each product's existing single photo into the table, one shop at a time.
--    set_config(..., true) means "for this transaction only", so nothing leaks past
--    COMMIT. Real life: the clerk opens one shop's drawer at a time, copies what is
--    inside, closes it, and opens the next. He never has two drawers open together.
DO $$
DECLARE
  t RECORD;
BEGIN
  FOR t IN SELECT id FROM tenants LOOP
    PERFORM set_config('app.current_tenant', t.id::text, true);

    INSERT INTO product_media (tenant_id, product_id, original_url, approved, approved_at, position)
    SELECT p.tenant_id, p.id, p.image_url, TRUE, NOW(), 0
      FROM products p
     WHERE p.tenant_id = t.id
       AND p.image_url IS NOT NULL
       AND p.deleted_at IS NULL
       AND NOT EXISTS (SELECT 1 FROM product_media m WHERE m.product_id = p.id);
  END LOOP;
END $$;

COMMIT;
