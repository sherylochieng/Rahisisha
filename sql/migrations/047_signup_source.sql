-- =============================================================================
-- FILE: sql/migrations/047_signup_source.sql   (Week 31 Day 5, where a shop joined from)
-- =============================================================================
--
-- RELATED FILES
--
--   docs/sql/migrations/047_signup_source.md  .. its own guide
--   sql/SCHEMA.sql  .. the same column (CI builds its database from that file)
--   apps/api/src/utils/signupSource.js  .. cleans the word before it is saved
--   apps/api/src/routes/auth/signup.js  .. writes the column when a shop signs up
--   apps/api/src/services/adminShops.service.js  .. reads it for the platform admin list and filter
--   apps/api/tests/signup-source.test.js  .. proves it is saved and that a bad word never blocks a signup
--
-- -----------------------------------------------------------------------------
--
-- WHY THIS FILE EXISTS
--
--   Printed posters carry a small "join Rahisisha" QR code. Without a place to write down where each new shop came from, you could never tell if the posters bring in shops. This adds one small column on the shop (tenants) row: signup_source, a short lowercase word such as poster. It stays empty for shops that found the site by themselves.
--
-- -----------------------------------------------------------------------------
--
-- WHY IMPORTANT
--
--   It is the only way to measure the posters, and later any other channel (flyer, WhatsApp link, agent link), with no new database change for each one.
--
-- -----------------------------------------------------------------------------
--
-- DANGER
--
--   1. TAKE A BACKUP FIRST (pg_dump, kept outside the repo), then run it on Neon BEFORE you push or redeploy the API: the new signup writes this column, and on a database without it every new signup would fail with a 500 error.
--   2. Safe to run twice (IF NOT EXISTS and a guarded CHECK).
--   3. Nothing personal is stored on purpose: only a short word, never a name, phone or place.
--
-- -----------------------------------------------------------------------------
--
-- WHAT IT SOLVES
--
--   Real life: Mama Njeri scans a poster at a friend's shop, reads the seller page, and signs up. Her shop row keeps signup_source = 'poster'. In the platform admin you filter the list by Poster and see how many shops the posters brought.
--
-- -----------------------------------------------------------------------------
--
-- SYSTEM DESIGN PRINCIPLE
--
--   Additive migration (old code keeps working while new code rolls out), data minimisation (one short word), and the database as the last line of defence (a CHECK that only allows the safe shape).
--
-- -----------------------------------------------------------------------------
--
-- RULES
--
--   1. The column may be empty (NULL). Empty means "no known source".
--   2. When it is set it is 1 to 30 characters of lowercase letters, numbers, dash or underscore (tenants_signup_source_chk). The API cleans the word first, so the CHECK is a second wall, not the first.
--   3. No index: the admin list is filtered by source on a few thousand shops at most. Add one only if the list ever becomes slow.
--   4. Nothing is removed from tenants.
--
-- -----------------------------------------------------------------------------
--
-- PRACTICAL EXAMPLE
--
--   SELECT signup_source, count(*) FROM tenants GROUP BY signup_source;
--   gives for example: poster 14, NULL 52.
--
-- -----------------------------------------------------------------------------
--
-- DECISIONS
--
--   A text word versus a yes/no "from_poster": the word needs no new migration for the next channel. A text word versus a separate table: one word per shop does not need a table. A CHECK versus no check: without it a bug could save any text, including very long text.
--
-- -----------------------------------------------------------------------------
--
-- WHERE USED
--
--   apps/api/src/routes/auth/signup.js (writes), apps/api/src/services/adminShops.service.js (reads and filters), and the platform admin shops pages.
--
-- -----------------------------------------------------------------------------
--
-- TRADEOFFS
--
--   Gain: tiny, reversible, open for new channels. Cost: the word is only as honest as the link that carried it (anyone can type ?ref=poster), so treat it as a marketing hint, not proof.
--
-- -----------------------------------------------------------------------------
--
-- HOW TO USE
--
--   pg_dump "$DATABASE_URL" -Fc -f ../rahisisha-before-047.dump     (outside the repo)
--   psql "$DATABASE_URL" -f sql/migrations/047_signup_source.sql      (Neon first, then local)
--   Check: SELECT column_name FROM information_schema.columns WHERE table_name = 'tenants' AND column_name = 'signup_source';
--
-- -----------------------------------------------------------------------------
--
-- REUSE IN FUTURE PROJECTS
--
--   1. Salon booking app: add bookings.source with the words walk-in, instagram, referral to learn which channel fills the diary. Copy this file, rename the table and column.
--   2. School fee tracker: add parents.signup_source (sms, school-letter) to see which reminder brings parents in.
--   Copy checklist: this file, the same column in your schema file, the cleaner (signupSource.js) so the words match, first test to run: the signup test.
--   Rahisisha-specific: the table is tenants. General: one short, checked word per row.
--
-- -----------------------------------------------------------------------------
--
-- WHEN SOMETHING GOES WRONG
--
--   Symptom: new signups answer 500 after you deploy the API. Cause: this migration was not run on that database. Fix: run it, then try the signup again.
--   Symptom: a signup fails with "violates check constraint tenants_signup_source_chk". Cause: a word that is not clean reached the database, so the API cleaner was bypassed. Fix: call cleanSource in signup.js.
--   Symptom: reset-db.sh or CI fails on a missing column. Cause: SCHEMA.sql does not have the same lines. Fix: add them.
--
-- =============================================================================

-- EXPLAINED PIECE BY PIECE
--   BEGIN / COMMIT = all or nothing, so a half-finished change is never left behind.
--   ADD COLUMN IF NOT EXISTS = "add a Joined from field to every shop's file, unless it is already there". Real life: a new box on the registration form at the county office.
--   The DO block adds the CHECK only if it is not there yet, so running the file twice is safe.

BEGIN;

-- The column. Empty for old shops and for shops that came by themselves.
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS signup_source TEXT;

-- The shape rule, added once. Real life: the form box accepts only a short word like poster, not a paragraph.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'tenants_signup_source_chk'
  ) THEN
    ALTER TABLE tenants
      ADD CONSTRAINT tenants_signup_source_chk
      CHECK (signup_source IS NULL OR signup_source ~ '^[a-z0-9_-]{1,30}$');
  END IF;
END $$;

COMMIT;
