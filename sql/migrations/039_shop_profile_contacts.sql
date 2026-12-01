-- =============================================================================
-- FILE: sql/migrations/039_shop_profile_contacts.sql   (Week 30 Day 3, shop profile)
-- =============================================================================
--
-- RELATED FILES
--   docs/sql/migrations/039_shop_profile_contacts.md  its own guide
--   sql/SCHEMA.sql  same columns inside TABLE 4 (CI builds its database from that file)
--   apps/api/src/services/shopProfile.service.js  reads and saves these columns
--   apps/api/src/controllers/shopProfile.controller.js  the owner's form checks
--   apps/api/src/controllers/checkout.controller.js  shows contacts only on a PAID order
--
-- WHY THIS FILE EXISTS
--   A shop needs a place to say how to reach it after you pay, what its delivery rules are, and a longer About text. brand_profiles already holds the town, one-line description, WhatsApp number, delivery areas and working hours. This adds the four missing columns: call_number, delivery_note, about and show_contacts.
--
-- WHY IMPORTANT
--   Without it the owner cannot save a call number or delivery note, and the shop page cannot have About and Contact tabs.
--
-- DANGER
--   1. Run it on Neon BEFORE you push: Render deploys on push, and the new API reads these columns. Pushing first makes the profile and storefront endpoints answer 500.
--   2. show_contacts defaults to TRUE: contacts are only ever shown to someone who has PAID, so a default of yes is safe; a shop with no numbers shows nothing.
--   3. Safe to run twice: ADD COLUMN IF NOT EXISTS and guarded constraints.
--
-- WHAT IT SOLVES
--   Real life: the paper sign on the shop door: "Call 07xx, we deliver in Nairobi in 1 to 2 days", shown to a customer once they have paid.
--
-- SYSTEM DESIGN PRINCIPLE
--   Same table, same row-level security (no new policy), length limits in the database as the last line of defence behind the API checks.
--
-- RULES
--   Lengths: call_number 20, delivery_note 300, about 1000, working_hours 120.
--
-- HOW TO USE
--   psql "$DATABASE_URL" -f sql/migrations/039_shop_profile_contacts.sql   (Neon first, then local)
--
-- WHEN SOMETHING GOES WRONG
--   Symptom: PUT /v1/shop-profile answers 500 on staging. Cause: this migration was not run on Neon. Fix: run it, no restart needed.
-- =============================================================================

BEGIN;

ALTER TABLE brand_profiles
  ADD COLUMN IF NOT EXISTS call_number   TEXT,
  ADD COLUMN IF NOT EXISTS delivery_note TEXT,
  ADD COLUMN IF NOT EXISTS about         TEXT,
  ADD COLUMN IF NOT EXISTS show_contacts BOOLEAN NOT NULL DEFAULT TRUE;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brand_profiles_call_len_chk') THEN
    ALTER TABLE brand_profiles ADD CONSTRAINT brand_profiles_call_len_chk
      CHECK (call_number IS NULL OR char_length(call_number) <= 20);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brand_profiles_dnote_len_chk') THEN
    ALTER TABLE brand_profiles ADD CONSTRAINT brand_profiles_dnote_len_chk
      CHECK (delivery_note IS NULL OR char_length(delivery_note) <= 300);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brand_profiles_about_len_chk') THEN
    ALTER TABLE brand_profiles ADD CONSTRAINT brand_profiles_about_len_chk
      CHECK (about IS NULL OR char_length(about) <= 1000);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brand_profiles_hours_len_chk') THEN
    ALTER TABLE brand_profiles ADD CONSTRAINT brand_profiles_hours_len_chk
      CHECK (working_hours IS NULL OR char_length(working_hours) <= 120);
  END IF;
END $$;

COMMIT;
