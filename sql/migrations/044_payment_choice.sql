-- =============================================================================
-- FILE: sql/migrations/044_payment_choice.sql   (Week 31 Day 2, setup checklist)
-- =============================================================================
--
-- RELATED FILES
--   docs/sql/migrations/044_payment_choice.md  its own guide
--   sql/SCHEMA.sql  the same columns inside TABLE 4 (CI builds its database from that file)
--   apps/api/src/services/setup.service.js  reads and saves these columns
--   apps/api/src/services/setupParams.js  checks what the owner sends before it gets here
--   apps/api/src/controllers/setup.controller.js, apps/api/src/routes/setup.routes.js  the three URLs
--
-- WHY THIS FILE EXISTS
--   The setup checklist asks "How will customers pay you?" (WhatsApp, or your own till, paybill or number) and "Did you share your shop link?". The shop needs a place to remember the answers: five new columns on brand_profiles.
--
-- WHY IMPORTANT
--   Without them the owner cannot save a payment choice and the checklist can never tick steps 3 and 4.
--
-- DANGER
--   1. TAKE A BACKUP FIRST (pg_dump, kept outside the repo), then run it on Neon BEFORE you push: Render deploys on push and the new API reads these columns; pushing first makes /v1/setup answer 500.
--   2. Safe to run twice: ADD COLUMN IF NOT EXISTS and guarded constraints.
--   3. pay_method NULL means "not chosen yet". Nothing existing changes for old shops.
--
-- WHAT IT SOLVES
--   Real life: Zawadi Fashions picks "My till" and types 5123456; the shop remembers it, and step 3 of the checklist ticks.
--
-- SYSTEM DESIGN PRINCIPLE
--   Same table and same row-level security (no new policy); limits and the "manual needs a kind and a number" rule live in the database as the last line of defence behind the API checks.
--
-- RULES
--   pay_method: whatsapp or manual (NULL = not chosen). pay_kind: till, paybill or send (only with manual). pay_number up to 20 characters, pay_account up to 30 (a paybill's account name). Whatever is not manual has no kind, number or account.
--
-- HOW TO USE
--   pg_dump "$DATABASE_URL" -Fc -f ../rahisisha-before-044.dump     (outside the repo)
--   psql "$DATABASE_URL" -f sql/migrations/044_payment_choice.sql   (Neon first, then local)
--
-- WHEN SOMETHING GOES WRONG
--   Symptom: GET /v1/setup answers 500 on staging. Cause: this migration was not run on Neon. Fix: run it, no restart needed.
--   Symptom: the save is refused by brand_profiles_pay_shape_chk. Cause: a manual choice without a kind or number. Fix: send both.
-- =============================================================================

BEGIN;

ALTER TABLE brand_profiles
  ADD COLUMN IF NOT EXISTS pay_method     TEXT,
  ADD COLUMN IF NOT EXISTS pay_kind       TEXT,
  ADD COLUMN IF NOT EXISTS pay_number     TEXT,
  ADD COLUMN IF NOT EXISTS pay_account    TEXT,
  ADD COLUMN IF NOT EXISTS link_shared_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brand_profiles_pay_method_chk') THEN
    ALTER TABLE brand_profiles ADD CONSTRAINT brand_profiles_pay_method_chk
      CHECK (pay_method IS NULL OR pay_method IN ('whatsapp', 'manual'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brand_profiles_pay_kind_chk') THEN
    ALTER TABLE brand_profiles ADD CONSTRAINT brand_profiles_pay_kind_chk
      CHECK (pay_kind IS NULL OR pay_kind IN ('till', 'paybill', 'send'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brand_profiles_pay_len_chk') THEN
    ALTER TABLE brand_profiles ADD CONSTRAINT brand_profiles_pay_len_chk
      CHECK ((pay_number IS NULL OR char_length(pay_number) <= 20) AND (pay_account IS NULL OR char_length(pay_account) <= 30));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brand_profiles_pay_shape_chk') THEN
    ALTER TABLE brand_profiles ADD CONSTRAINT brand_profiles_pay_shape_chk
      CHECK (
        (pay_method = 'manual' AND pay_kind IS NOT NULL AND pay_number IS NOT NULL)
        OR (pay_method IS DISTINCT FROM 'manual' AND pay_kind IS NULL AND pay_number IS NULL AND pay_account IS NULL)
      );
  END IF;
END $$;

COMMIT;
