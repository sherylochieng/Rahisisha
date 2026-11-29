# Migration 038: the marketplace window (policies, takedown switches, indexes)

**FILE:** `sql/migrations/038_marketplace_read.sql`   **Added in:** Week 30 Day 3, marketplace data API (step 3)
**RELATED FILES:** [038_marketplace_read.md](038_marketplace_read.md) its own guide · [SCHEMA.sql](../../../sql/SCHEMA.sql) same SQL (section 35); CI builds its database from this file · [marketplaceSession.js](../../../apps/api/src/services/marketplaceSession.js) opens the window these policies check · [marketplace.service.js](../../../apps/api/src/services/marketplace.service.js) the queries that run through the window · [reset-db.sh](../../../scripts/reset-db.sh) EXPECTED_POLICIES is now 30 · [marketplace.cross-tenant.test.js](../../../apps/api/tests/isolation/marketplace.cross-tenant.test.js) proves the window cannot write or leak · [marketplace.routes.test.js](../../../apps/api/tests/marketplace.routes.test.js) proves what a stranger sees · [033_brand_profile_marketplace.sql](../../../sql/migrations/033_brand_profile_marketplace.sql) the shop-level switch this builds on · [037_product_marketplace_flag.sql](../../../sql/migrations/037_product_marketplace_flag.sql) the product-level switch this builds on

## 1. WHY THIS FILE EXISTS
The marketplace shows products from MANY shops on one page. Rahisisha locks every shop's data with Row Level Security (RLS): a shop's login can only see its own rows. So by design nobody can read two shops at once. This migration adds the one controlled exception: a read-only "window" that opens only while the API says app.marketplace = 'on', and only shows rows that are meant to be public. It also adds head office's two "take it down" switches and the indexes that keep the public pages fast.

## 2. WHY IMPORTANT
Without it the marketplace cannot exist at all (the database would return zero rows to a shopper with no shop). Done wrongly, it is the single most dangerous change in the project, because it is a deliberate hole in the wall between shops. Every rule in it is the difference between a public shop window and a leaked customer list.

## 3. DANGER
1. If a policy were written as FOR ALL instead of FOR SELECT, the marketplace window could write or delete other shops' products.
2. If a policy forgot a condition (say deleted_at IS NULL), deleted or draft products would appear in public. You would notice a product you deleted still showing on the marketplace.
3. If the policy count in scripts/reset-db.sh is not 30 afterwards, the reset script stops on purpose, so nobody runs on a half-built database.
4. Run it on Neon BEFORE you push: Render deploys on push, and the new API reads marketplace_blocked_at, which does not exist until this runs. Pushing first means the marketplace endpoints answer 500.
5. Safe to run twice: ADD COLUMN IF NOT EXISTS, DROP POLICY IF EXISTS, CREATE INDEX IF NOT EXISTS.

## 4. WHAT IT SOLVES
Real life: a high-street mall with many shops. Each shop's back room is locked. This migration installs a glass display window facing the street. The window shows only items the shop chose to put there, only while the mall manager has switched the window light on, and nobody can reach through the glass.

## 5. SYSTEM DESIGN
Layer: database (policies + columns + indexes).
Flow: API request -> withMarketplaceRead() sets app.marketplace='on' inside BEGIN READ ONLY -> SELECT -> Postgres evaluates marketplace_read policies row by row -> only listed rows reach the API.
In: nothing (it is a schema change). Out: 2 columns, 3 policies, 3 indexes. Must never: add a write policy, touch tenant_isolation policies, or remove any column.
Scale: 1 shop or 10,000 shops use the same policies. The partial indexes contain only listed products, so they stay small and fast as unlisted products grow.
Two requests at once: set_config(..., true) is per transaction, so one visitor's window can never leak into another's.
Sits beside: migration 033 (shop-level switch), 037 (product-level switch). Used by marketplace.service.js.

## 6. SYSTEM DESIGN PRINCIPLE
Defence in depth (the policy AND the explicit WHERE in marketplace.service.js say the same rule). Least privilege (SELECT only, no writes, read-only transaction). Single source of truth for "listed" (the policy text here and LISTED_WHERE in the service must match). Fail closed (no setting means no rows).

## 7. RULES
- A policy only applies while current_setting('app.marketplace', TRUE) = 'on'. The TRUE means "no error if missing", so a normal request simply gets false.
- SELECT only. There is no INSERT, UPDATE or DELETE policy, so those stay blocked by the existing rules.
- A product is visible only when: active, not deleted, list_in_marketplace, marketplace_blocked_at is empty, and its shop card is visible.
- A shop card is visible only when: list_in_marketplace, tenant active, tenant marketplace_blocked_at empty.
- A stock row is visible only when it is not deleted and its product is visible.
- marketplace_blocked_at on tenants and products is head office's switch; empty = not taken down.
- Indexes are partial (only listed rows).

## 8. WHY IT IS USED
Called by Postgres itself on every marketplace SELECT. Nobody runs these policies by hand. You run the file once per database (local, Neon), and sql/SCHEMA.sql carries the same text so CI builds it fresh.

## 9. PRACTICAL EXAMPLE
Before: SELECT * FROM products as a shopper returns 0 rows (no shop). After, inside the window: it returns every listed product of every opted-in, active shop, and still 0 rows outside the window.

## 10. DECISIONS
- One policy per table with an EXISTS to the parent, instead of one giant policy: each table states its own rule, and a change to the shop rule flows down automatically.
- A "window" setting instead of a second database role: a second role needs a second connection string on Render and Neon; a setting needs none.
- Takedown as a nullable timestamp, not a boolean: it also records WHEN, which head office will want later.
- A BYPASSRLS role or SECURITY DEFINER function was rejected: both hide the rule inside code that is harder to audit than three short policies.

## 11. WHERE USED
Needed by: marketplace.service.js (all three queries). Mirrored in sql/SCHEMA.sql (section 35). Counted in scripts/reset-db.sh (EXPECTED_POLICIES=30). Proven by tests/isolation/marketplace.cross-tenant.test.js and tests/marketplace.routes.test.js.

## 12. TRADEOFFS
Gain: strong database-level guarantee. Cost: three more policies to remember when you add a column that must stay private (products.description etc. are never selected by the service, but the policy itself exposes the row). Change it when: services (not just products) join the marketplace, or you add paid "featured" placement.

## 13. HOW TO USE
1. Local: psql "$DATABASE_URL_ADMIN" -f sql/migrations/038_marketplace_read.sql  (or run scripts/reset-db.sh, which builds from SCHEMA.sql).
2. Neon staging: run the same file with the owner connection string, BEFORE pushing the API code.
3. Check: SELECT policyname, tablename FROM pg_policies WHERE policyname = 'marketplace_read'; must list 3 rows.
4. Take a product down: UPDATE products SET marketplace_blocked_at = now() WHERE id = '...'; (as head office / owner connection). Undo: SET marketplace_blocked_at = NULL.

## 14. REUSE IN FUTURE PROJECTS
Example 1, a school fees app: a "public noticeboard" of upcoming school events across many schools. Copy the three-policy shape: one policy per table, USING (current_setting('app.public', TRUE) = 'on' AND published AND EXISTS (parent is visible)). Rename marketplace -> public, list_in_marketplace -> published.
Example 2, a farm produce market: farms list produce for strangers. Keep "blocked_at" for takedowns and the partial indexes. Specific to Rahisisha: the shop/tenants naming and M-Pesa. General: window setting, SELECT-only, partial indexes.
Copy checklist: this SQL file + the session helper + a cross-tenant test that proves a writer in the window fails. First test to run: the cross-tenant test.

## 15. WHEN SOMETHING GOES WRONG
Symptom: marketplace endpoints answer 500 "column marketplace_blocked_at does not exist". Cause: migration not run on that database. Fix: run this file there.
Symptom: marketplace returns [] although shops opted in. Cause: policy missing or app.marketplace not set. Check: SELECT count(*) FROM pg_policies WHERE policyname='marketplace_read'; (3) and that the service uses withMarketplaceRead.
Symptom: reset-db.sh stops saying policy count is 27 not 30. Cause: SCHEMA.sql is missing section 35. Fix: pull the latest SCHEMA.sql.
Symptom: a deleted product still shows. Cause: a policy lost its deleted_at IS NULL line; compare to this file.

## 16. LINE BY LINE
Each statement is quoted in the file with a comment above it; in short: ALTER TABLE adds a nullable timestamp (empty = fine). DROP POLICY IF EXISTS + CREATE POLICY makes the file safe to run twice. USING (...) is the row filter: Postgres hides any row for which it is not true. EXISTS (SELECT 1 FROM parent ...) means "the parent row is itself visible to this window", so a product inherits its shop's visibility. Partial indexes (WHERE ...) index only listed rows.

```sql
ALTER TABLE tenants  ADD COLUMN IF NOT EXISTS marketplace_blocked_at TIMESTAMPTZ;
ALTER TABLE products ADD COLUMN IF NOT EXISTS marketplace_blocked_at TIMESTAMPTZ;
```
In plain words: 1. Head office's "take it down" switches (empty = not taken down). A shop taken down disappears from the marketplace only; its own shop link keeps working.

In plain words: 2. The public window, row by row. Each policy is SELECT-only and true ONLY while the connection says app.marketplace = 'on' (services/marketplaceSession.js switches it on inside a read-only transaction).

```sql
DROP POLICY IF EXISTS marketplace_read ON brand_profiles;
CREATE POLICY marketplace_read ON brand_profiles
  FOR SELECT
  USING (
    current_setting('app.marketplace', TRUE) = 'on'
    AND list_in_marketplace
    AND EXISTS (
      SELECT 1 FROM tenants t
       WHERE t.id = brand_profiles.tenant_id
         AND t.status = 'active'
         AND t.marketplace_blocked_at IS NULL
    )
  );
```
In plain words: 2a. A shop's business card is visible only if the shop opted in and is active and not taken down.

```sql
DROP POLICY IF EXISTS marketplace_read ON products;
CREATE POLICY marketplace_read ON products
  FOR SELECT
  USING (
    current_setting('app.marketplace', TRUE) = 'on'
    AND status = 'active'
    AND deleted_at IS NULL
    AND list_in_marketplace
    AND marketplace_blocked_at IS NULL
    AND EXISTS (SELECT 1 FROM brand_profiles b WHERE b.tenant_id = products.tenant_id)
  );
```
In plain words: 2b. A product is visible only if it is active, not deleted, switched on, not taken down, and its shop's card is visible (which already means the shop opted in, is active and not taken down).

```sql
DROP POLICY IF EXISTS marketplace_read ON product_variants;
CREATE POLICY marketplace_read ON product_variants
  FOR SELECT
  USING (
    current_setting('app.marketplace', TRUE) = 'on'
    AND deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM products p WHERE p.id = product_variants.product_id)
  );
```
In plain words: 2c. A stock row is visible only if its product is visible (used to say In stock / Only a few left / Sold out; the numbers themselves are never sent to the public).

```sql
CREATE INDEX IF NOT EXISTS products_marketplace_newest_idx
  ON products (created_at DESC, id DESC)
  WHERE status = 'active' AND deleted_at IS NULL AND list_in_marketplace;
CREATE INDEX IF NOT EXISTS products_marketplace_price_idx
  ON products (price_cents, id)
  WHERE status = 'active' AND deleted_at IS NULL AND list_in_marketplace;
CREATE INDEX IF NOT EXISTS product_variants_product_idx
  ON product_variants (product_id)
  WHERE deleted_at IS NULL;
```
In plain words: 3. Indexes so the public pages stay fast with thousands of products (partial: only listed rows).

## 17. IF YOU ONLY READ THIS PART
Run this file on every database BEFORE the new API goes live. It adds 2 columns, 3 SELECT-only policies, 3 indexes. Policy count becomes 30. The window only opens when the API sets app.marketplace = 'on'.
