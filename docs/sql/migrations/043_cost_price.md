**FILE: sql/migrations/043_cost_price.sql** (Week 30 Day 7, Batch C2: cost price per size)

## RELATED FILES
- [sql/migrations/043_cost_price.sql](../../../sql/migrations/043_cost_price.sql): the migration this guide explains.
- [sql/SCHEMA.sql](../../../sql/SCHEMA.sql): the same two columns (CI builds its database from this file).
- [apps/api/src/services/variants.service.js](../../../apps/api/src/services/variants.service.js): reads and saves the size cost.
- [apps/api/src/controllers/variants.controller.js](../../../apps/api/src/controllers/variants.controller.js): accepts `costCents`.
- [apps/api/src/utils/orderLines.js](../../../apps/api/src/utils/orderLines.js): copies the cost onto each order line.
- [apps/api/src/controllers/checkout.controller.js](../../../apps/api/src/controllers/checkout.controller.js): writes the snapshot when an order is placed.
- [042_stock_reduce_and_count.md](./042_stock_reduce_and_count.md): the migration this one follows.

## WHY THIS FILE EXISTS
To show profit (selling price minus what it cost you) the app must know what each size costs the shop. Two facts are stored: `product_variants.cost_cents` (what one of this size costs today, set by the owner) and `order_items.cost_cents` (the cost at the moment it was sold, a snapshot like `unit_price_cents`).

## WHY IMPORTANT / DANGER
Without the snapshot, changing a cost next month would silently rewrite last month's profit. Take a `pg_dump` backup first (outside the repo), run this on Neon BEFORE you push (Render deploys on push and the new API selects these columns, so pushing first makes sizes, checkout and the product form answer 500). Both columns are optional, so old rows stay valid. There is no backfill: old sales have no cost snapshot and will honestly show "cost not set". A cost is the shop's private number and is never sent to buyers.

## WHAT IT SOLVES
A dress sells for KES 2,500 and cost KES 1,800. The size row says cost 1,800, the sale line copies 1,800, and the profit report can say KES 700.

## SYSTEM DESIGN
Database layer. Same tables, same row-level security (the existing `tenant_isolation` policies cover every column). Flow: Owner phone -> product form -> API -> `product_variants.cost_cents`; Buyer checkout -> `order_items.cost_cents` (copied). Principle: snapshot at the moment of the event, limits in the database behind the API checks, least privilege.

## LINE BY LINE
```sql
ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS cost_cents INTEGER;
ALTER TABLE order_items      ADD COLUMN IF NOT EXISTS cost_cents INTEGER;
```
Adds the two optional columns. `IF NOT EXISTS` makes running it twice harmless. NULL means "not set", which is different from 0 (a free item).

```sql
IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'variants_cost_chk') THEN ... CHECK (cost_cents IS NULL OR cost_cents >= 0)
```
The database itself refuses a negative cost, even if the API ever has a bug. The `IF NOT EXISTS` guard keeps the file safe to run twice. The same is done for `order_items_cost_chk`.

`BEGIN; ... COMMIT;` wraps everything: all of it happens or none of it.

## HOW TO USE
1. `pg_dump` to a folder outside the repo. 2. `psql "$DATABASE_URL" -f sql/migrations/043_cost_price.sql` (Neon first, then local). 3. `psql "$DATABASE_URL" -c "SELECT table_name, column_name FROM information_schema.columns WHERE column_name = 'cost_cents' ORDER BY 1"` must list `order_items` and `product_variants`.

## REUSE IN FUTURE PROJECTS
A salon app (cost of the products used per service) or a farm marketplace (cost per crate): copy the file, rename the tables, keep the snapshot column on the sale line and the guarded constraints.

## WHEN SOMETHING GOES WRONG
Symptom: the product form or checkout answers 500 with "column cost_cents does not exist". Cause: this migration was not run on Neon. Fix: run it, no restart needed. Symptom: saving sizes answers 500 with a check-constraint error. Cause: a negative cost reached the database; the API refuses it first, so look at what called the database directly.

## IF YOU ONLY READ THIS PART
Two optional columns hold the cost: one on the size (today's cost) and one on the order line (the cost at the moment of sale). Back up, run on Neon first, then push.
