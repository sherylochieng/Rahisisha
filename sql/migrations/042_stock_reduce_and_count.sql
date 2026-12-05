-- =============================================================================
-- FILE: sql/migrations/042_stock_reduce_and_count.sql   (Week 30 Day 5, Batch C1c: Reduce stock and Count stock)
-- =============================================================================
--
-- RELATED FILES
--   docs/sql/migrations/042_stock_reduce_and_count.md   its guide
--   sql/SCHEMA.sql   the same two columns inside TABLE 12 (CI builds its database from that file)
--   apps/api/src/services/stockMovements.service.js   reduceStock, recountStock and the richer history lines write and read them
--   apps/api/src/controllers/stock.controller.js   the two new addresses (Reduce, Count)
--   sql/migrations/041_order_owner_tracking.sql   the migration this one follows (same style, same safety)
--
-- WHY THIS FILE EXISTS: the Stock page gets two new jobs: Reduce stock (damaged, lost...) and Count stock (the shelf says 9, the page says 12).
--   The stock book (inventory_movements) must say WHY a number went down and what the shelf really held, so it needs two facts it does not hold yet:
--   1. reason       why a hand change happened: damaged, lost, counted_again, returned_to_supplier, other (Reduce stock),
--                   stock_count (Count stock), first_count (the first count of a product that had none).
--   2. stock_after  the total the item had right AFTER this change, so the book can say "Counted 9, had 12" without adding up every old line.
-- WHY IMPORTANT: without them a reduction would only say "-2" and the owner could never tell a broken strap from a theft or a miscount.
-- DANGER: 1. Take a pg_dump backup first (kept OUTSIDE the repo), then run it on Neon BEFORE you push: Render deploys on push and the new API reads these columns, so pushing first makes the Stock page answer 500. 2. Both columns are optional (NULL), so every old line stays valid and old Add stock, sale and checkout lines are untouched. 3. There is NO backfill of old first-count lines: inventory_movements has FORCE ROW LEVEL SECURITY and a migration has no shop selected, so an UPDATE would match zero rows (same reason as migration 041). The web page reads an old line with the note "First stock count" as a first count. 4. Safe to run twice: ADD COLUMN IF NOT EXISTS and guarded constraints.
-- WHAT IT SOLVES: Real life: in the stock book a line now says "-2 Damaged: strap broke while packing" and another says "Counted 9, had 12".
-- SYSTEM DESIGN: database layer. Same inventory_movements table, same row-level security: the existing tenant_isolation policy covers every column, so no new policy is needed. Flow: Owner phone -> Stock page -> API route -> controller -> service -> inventory_movements (these two columns).
-- SYSTEM DESIGN PRINCIPLE: audit trail (append only, a mistake is fixed by a new line), the database is the single source of truth, limits in the database as the last line of defence behind the API checks.
-- RULES: reason is NULL or one of the seven words above; stock_after is NULL or a whole number from 0 to 100000 (the same top as product_variants.stock).
-- HOW TO USE: 1) pg_dump to a folder outside the repo. 2) psql "$DATABASE_URL" -f sql/migrations/042_stock_reduce_and_count.sql  (Neon first, then local). 3) psql "$DATABASE_URL" -c "SELECT column_name FROM information_schema.columns WHERE table_name = 'inventory_movements' AND column_name IN ('reason','stock_after')"  (must list both).
-- REUSE IN FUTURE PROJECTS: a pharmacy app (reason = expired, damaged, theft; stock_after = shelf count), a school shop (reason = lost, donated). Copy the file, rename the table and the reason words, keep the guarded constraints.
-- WHEN SOMETHING GOES WRONG: Symptom: GET /v1/stock/recent answers 500 with "column reason does not exist". Cause: this migration was not run on Neon. Fix: run it, no restart needed. Symptom: Reduce stock answers 500 with a check-constraint error. Cause: the reason word is not one of the seven; the API only sends valid ones, so look at what called it.
-- =============================================================================

BEGIN;

-- Step 1: the two columns. Both optional, so every old line stays valid.
ALTER TABLE inventory_movements
  ADD COLUMN IF NOT EXISTS reason      TEXT,
  ADD COLUMN IF NOT EXISTS stock_after INTEGER;

-- Step 2: the database refuses nonsense even if the API ever has a bug. Guarded so the file can be run twice.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_movements_reason_chk') THEN
    ALTER TABLE inventory_movements ADD CONSTRAINT inventory_movements_reason_chk
      CHECK (reason IS NULL OR reason IN ('damaged','lost','counted_again','returned_to_supplier','other','stock_count','first_count'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_movements_stock_after_chk') THEN
    ALTER TABLE inventory_movements ADD CONSTRAINT inventory_movements_stock_after_chk
      CHECK (stock_after IS NULL OR (stock_after >= 0 AND stock_after <= 100000));
  END IF;
END $$;

COMMIT;
