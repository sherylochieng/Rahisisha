**FILE: sql/migrations/042_stock_reduce_and_count.sql** (Week 30 Day 5, Batch C1c)

## RELATED FILES
- [sql/migrations/042_stock_reduce_and_count.sql](../../../sql/migrations/042_stock_reduce_and_count.sql) the file itself
- [sql/SCHEMA.sql](../../../sql/SCHEMA.sql) the same two columns inside TABLE 12 (CI builds its database from this file)
- [apps/api/src/services/stockMovements.service.js](../../../apps/api/src/services/stockMovements.service.js) writes and reads the two columns
- [apps/api/docs/src/services/stockMovements.service.md](../../../apps/api/docs/src/services/stockMovements.service.md) its guide
- [apps/api/tests/stockReasons.test.js](../../../apps/api/tests/stockReasons.test.js) fails if the words here and in the service drift apart
- [041_order_owner_tracking.md](041_order_owner_tracking.md) the migration this one follows (same style and safety)

## WHY THIS FILE EXISTS
The Stock page gets Reduce stock (damaged, lost...) and Count stock (the shelf says 9, the page says 12). The stock book (`inventory_movements`) must say **why** a number went down and **what the shelf held**. Two new optional columns do that:
- `reason`: `damaged`, `lost`, `counted_again`, `returned_to_supplier`, `other` (picked on Reduce stock), `stock_count` (written by Count stock), `first_count` (the first count of a product that had none).
- `stock_after`: the total right after the change, so the book can say Counted 9, had 12.

## WHY IMPORTANT / DANGER
1. **Back up first** (pg_dump to a folder outside the repo), then run it on Neon **before you push**. Render deploys on push and the new API reads these columns, so pushing first makes the Stock page answer 500.
2. Both columns are optional, so every old line stays valid.
3. **No backfill.** `inventory_movements` has FORCE ROW LEVEL SECURITY and a migration has no shop selected, so an UPDATE would match zero rows (the same reason as migration 041). The web page reads an old line with the note First stock count as a first count.
4. Safe to run twice (`ADD COLUMN IF NOT EXISTS`, guarded constraints).

## WHAT IT SOLVES
The stock book line changes from `-2` to `-2 Damaged: strap broke while packing`, and a recount says Counted 9, had 12.

## SYSTEM DESIGN
Database layer. Same table, same row-level security (the existing `tenant_isolation` policy covers every column). Flow: Stock page -> API route -> controller -> service -> `inventory_movements`. Principles: audit trail (append only), the database as the single source of truth, limits in the database behind the API checks.

## LINE BY LINE
```sql
ALTER TABLE inventory_movements
  ADD COLUMN IF NOT EXISTS reason      TEXT,
  ADD COLUMN IF NOT EXISTS stock_after INTEGER;
```
Adds the two columns, empty on every old line. `IF NOT EXISTS` lets you run the file twice.
```sql
CHECK (reason IS NULL OR reason IN ('damaged','lost','counted_again','returned_to_supplier','other','stock_count','first_count'))
```
The database itself refuses any other word, even if the API ever has a bug.
```sql
CHECK (stock_after IS NULL OR (stock_after >= 0 AND stock_after <= 100000))
```
Same limits as `product_variants.stock`.
The `DO $$ ... IF NOT EXISTS (SELECT 1 FROM pg_constraint ...)` blocks only add each CHECK when it is not there yet, so a second run changes nothing. `BEGIN` and `COMMIT` make the file all-or-nothing.

## HOW TO USE
1. Backup (outside the repo): `pg_dump "$env:DATABASE_URL" -Fc -f "$HOME\Desktop\neon-backup-before-042.dump"`.
2. Run it: `psql "$env:DATABASE_URL" -f sql/migrations/042_stock_reduce_and_count.sql` (Neon first, then your local database).
3. Check: `psql "$env:DATABASE_URL" -c "SELECT column_name FROM information_schema.columns WHERE table_name = 'inventory_movements' AND column_name IN ('reason','stock_after')"` must list both.

## REUSE IN FUTURE PROJECTS
A pharmacy app (reason = expired, damaged, theft; stock_after = shelf count) or a school shop (reason = lost, donated). Copy the file, rename the table and the words, keep the guarded constraints. Copy checklist: the migration, the same lines in SCHEMA.sql, the list in your service, a test that compares them.

## WHEN SOMETHING GOES WRONG
- **500 column reason does not exist** on `/v1/stock/recent`: the migration was not run on that database. Run it; no restart needed.
- **500 with a check-constraint error on Reduce stock**: the reason word is not one of the seven. The API only sends valid ones, so look at what called it.
- **CI database tests fail on a missing column**: SCHEMA.sql was not updated with the same two columns.

## IF YOU ONLY READ THIS PART
Backup, run on Neon before you push, check both columns exist. Nothing old changes.
