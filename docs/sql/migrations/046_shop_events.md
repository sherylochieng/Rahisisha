# **046_shop_events.sql** (guide)


**FILE:** `sql/migrations/046_shop_events.sql`


## RELATED FILES
- [sql/migrations/046_shop_events.sql](../../../sql/migrations/046_shop_events.sql) (the code this guide explains)
- [docs/sql/migrations/046_shop_events.md](046_shop_events.md): its own guide
- [sql/SCHEMA.sql](../../../sql/SCHEMA.sql): the same table (TABLE 27); CI builds its database from that file
- [scripts/reset-db.sh](../../../scripts/reset-db.sh): EXPECTED_POLICIES goes from 30 to 31
- [apps/api/tests/isolation.test.js](../../../apps/api/tests/isolation.test.js): shop_events joins the cross-shop attack loop
- [apps/api/src/services/shopEvents.service.js](../../../apps/api/src/services/shopEvents.service.js): writes one row per event
- [apps/api/src/services/interestReport.service.js](../../../apps/api/src/services/interestReport.service.js): reads and counts the rows

## WHY THIS FILE EXISTS

To show an owner how many people looked at the shop, tapped WhatsApp, tapped Call and opened a product, the app must remember each of those moments. shop_events is that memory: one small row per moment.

## WHY IMPORTANT

Without it the Interest and visits report has nothing to count, and the public shop pages have nowhere to say "someone tapped WhatsApp".

## DANGER

1. TAKE A BACKUP FIRST (pg_dump, kept outside the repo), then run it on Neon BEFORE you push or redeploy the API: the new API writes to this table and the report reads it; without the table those calls answer 500.
2. Safe to run twice (IF NOT EXISTS and a guarded policy).
3. The row-level security lines must never be removed: without them one shop could read another shop's visit numbers.
4. NO personal data is stored on purpose: no name, phone, address, IP or location. Do not add any.

## WHAT IT SOLVES

Real life: Wanjiru opens Zawadi's shop, opens the black heels and taps WhatsApp. Three rows are saved (visit, product_view, whatsapp_tap). Zawadi's Interest and visits report later says "1 visit, 1 WhatsApp tap, black heels asked about once".

## SYSTEM DESIGN PRINCIPLE

Database as the last line of defence (RLS, a CHECK on the allowed kinds) and data minimisation (only what the report needs).

## RULES

kind is one of visit, whatsapp_tap, call_tap, product_view (shop_events_kind_chk).
product_id is optional and becomes NULL if the product is ever removed (ON DELETE SET NULL), so old counts stay.
Row level security is ENABLED and FORCED with the same tenant_isolation policy every shop table has.

## PRACTICAL EXAMPLE

INSERT INTO shop_events (tenant_id, kind, product_id) VALUES (<shop>, 'whatsapp_tap', <product>);

## HOW TO USE

pg_dump "$DATABASE_URL" -Fc -f ../rahisisha-before-046.dump     (outside the repo)
psql "$DATABASE_URL" -f sql/migrations/046_shop_events.sql      (Neon first, then local)

## SYSTEM DESIGN

Layer: database. Flow: shopper phone -> POST /v1/storefront/:slug/events -> shopEvents.controller -> shopEvents.service -> [shop_events] <- interestReport.service <- GET /v1/reports/interest <- Interest and visits page. In: rows from the service. Out: counts. Must never: hold personal data. Scaling: one tiny row per action; the index (tenant_id, kind, created_at) keeps a month report fast even with 10,000 shops; the table can be trimmed by date later. Two requests at once: each is its own INSERT, no conflict.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy the table as page_events with kinds page_view, book_tap, call_tap.
2. School fee tracker: kinds fees_view, pay_tap.
Copy checklist: the file, the SCHEMA.sql block, the policy count in reset-db.sh, the isolation test entry. First test: the isolation test.

## LINE BY LINE

```sql
CREATE TABLE IF NOT EXISTS shop_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,
  product_id  UUID REFERENCES products(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

The table: one row per moment. gen_random_uuid() gives each row its own id.

```sql
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shop_events_kind_chk') THEN
    ALTER TABLE shop_events ADD CONSTRAINT shop_events_kind_chk
      CHECK (kind IN ('visit', 'whatsapp_tap', 'call_tap', 'product_view'));
  END IF;
END $$;
```

Only the four known kinds. Guarded so running the file twice is safe.

```sql
CREATE INDEX IF NOT EXISTS shop_events_tenant_kind_idx
  ON shop_events (tenant_id, kind, created_at DESC);
```

The report always asks "this shop, this kind, between two days", so the index starts with those.

```sql
ALTER TABLE shop_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON shop_events;
CREATE POLICY tenant_isolation ON shop_events
  USING      (tenant_id = NULLIF(current_setting('app.current_tenant', TRUE), '')::UUID)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant', TRUE), '')::UUID);
ALTER TABLE shop_events OWNER TO rahisisha_user;
```

The lock: every shop sees only its own rows.

The BEGIN and COMMIT lines wrap everything: either the whole change is made or none of it, so a half-built table can never be left behind.

## WHEN SOMETHING GOES WRONG

Symptom: POST /v1/storefront/<shop>/events or GET /v1/reports/interest answers 500 "relation shop_events does not exist". Cause: this migration was not run on that database. Fix: run it, no restart needed.
Symptom: reset-db.sh says "Expected 31 policies". Cause: SCHEMA.sql and the script disagree. Fix: they must both include this table's policy.

## If you only read this part

- Back up first (pg_dump outside the repo), run this on Neon BEFORE you push or redeploy the API.
- It is safe to run twice.
- No personal data is stored, and the RLS lines must stay.
