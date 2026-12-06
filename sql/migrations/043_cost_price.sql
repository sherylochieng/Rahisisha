-- =============================================================================
-- FILE: sql/migrations/043_cost_price.sql   (Week 30 Day 7, Batch C2: cost price per size)
-- =============================================================================
--
-- RELATED FILES
--   docs/sql/migrations/043_cost_price.md   its guide
--   sql/SCHEMA.sql   the same two columns inside TABLE 6 (product_variants) and TABLE 14 (order_items); CI builds its database from that file
--   apps/api/src/services/variants.service.js   reads and saves product_variants.cost_cents
--   apps/api/src/controllers/variants.controller.js   accepts costCents in the sizes table save
--   apps/api/src/utils/orderLines.js   costForLine copies the cost onto each order line
--   apps/api/src/controllers/checkout.controller.js   writes order_items.cost_cents when an order is placed
--   sql/migrations/042_stock_reduce_and_count.sql   the migration this one follows (same style, same safety)
--
-- WHY THIS FILE EXISTS: to show profit (selling price minus what it cost you) the app must know what each size COSTS the shop.
--   Two new facts are stored:
--   1. product_variants.cost_cents   what ONE of this size costs the shop today (whole cents). Set by the owner. NULL = not set yet.
--   2. order_items.cost_cents        the cost of that size AT THE MOMENT it was sold (a snapshot, like unit_price_cents). NULL = it was not set then.
-- WHY IMPORTANT: without the snapshot, changing a cost next month would silently rewrite last month's profit. With it, every sale keeps
--   the cost the shop really had that day.
-- DANGER: 1. Take a pg_dump backup first (kept OUTSIDE the repo), then run this on Neon BEFORE you push: Render deploys on push and the new API selects
--   these columns, so pushing first makes the sizes table, checkout and the product form answer 500. 2. Both columns are optional (NULL), so every old
--   size and every old order line stays valid; there is NO backfill (old sales have no cost snapshot and will show "cost not set" in profit reports, which is honest).
--   3. A cost is the shop's private number: it is never sent to buyers (the storefront and marketplace services do not select it). 4. Safe to run twice:
--   ADD COLUMN IF NOT EXISTS and guarded constraints.
-- WHAT IT SOLVES: Real life: a dress sells for KES 2,500 and cost KES 1,800. The size row says cost 1,800, the sale line copies 1,800, and the profit report can say KES 700.
-- SYSTEM DESIGN: database layer. Same two tables, same row-level security: the existing tenant_isolation policies cover every column, so no new policy is needed.
--   Flow: Owner phone -> product form -> API route -> controller -> service -> product_variants.cost_cents; Buyer checkout -> order_items.cost_cents (copied).
-- SYSTEM DESIGN PRINCIPLE: snapshot at the moment of the event (like the price), limits in the database as the last line of defence behind the API checks, least privilege (the number never leaves the owner's side).
-- RULES: cost_cents is NULL or a whole number >= 0 on both tables. 0 is allowed (a free gift item); NULL means "not set", which is different from 0.
-- HOW TO USE: 1) pg_dump to a folder outside the repo. 2) psql "$DATABASE_URL" -f sql/migrations/043_cost_price.sql  (Neon first, then local).
--   3) psql "$DATABASE_URL" -c "SELECT table_name, column_name FROM information_schema.columns WHERE column_name = 'cost_cents' ORDER BY 1"  (must list order_items and product_variants).
-- REUSE IN FUTURE PROJECTS: a salon app (cost per service for the products used), a farm marketplace (cost per crate). Copy the file, rename the tables, keep the snapshot column on the sale line and the guarded constraints.
-- WHEN SOMETHING GOES WRONG: Symptom: the product form or checkout answers 500 with "column cost_cents does not exist". Cause: this migration was not run on Neon. Fix: run it, no restart needed.
--   Symptom: saving sizes answers 500 with a check-constraint error. Cause: a negative cost reached the database; the API refuses it first, so look at what called the database directly.
-- =============================================================================

BEGIN;

-- Step 1: the two columns. Both optional, so every old size and every old order line stays valid.
ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS cost_cents INTEGER;
ALTER TABLE order_items      ADD COLUMN IF NOT EXISTS cost_cents INTEGER;

-- Step 2: the database refuses a negative cost even if the API ever has a bug. Guarded so the file can be run twice.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'variants_cost_chk') THEN
    ALTER TABLE product_variants ADD CONSTRAINT variants_cost_chk
      CHECK (cost_cents IS NULL OR cost_cents >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'order_items_cost_chk') THEN
    ALTER TABLE order_items ADD CONSTRAINT order_items_cost_chk
      CHECK (cost_cents IS NULL OR cost_cents >= 0);
  END IF;
END $$;

COMMIT;
