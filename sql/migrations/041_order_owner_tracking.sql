-- =============================================================================
-- FILE: sql/migrations/041_order_owner_tracking.sql   (Week 30 Day 4, owner orders screen)
-- =============================================================================
--
-- RELATED FILES
--   docs/sql/migrations/041_order_owner_tracking.md   its guide
--   sql/SCHEMA.sql   the same four columns inside TABLE 13 (CI builds its database from that file)
--   apps/api/src/utils/orderOwnerRules.js   the one place that decides what a message step, a courier text and a "New" order look like
--   apps/api/src/controllers/orders.controller.js   the list filters (New, needs fee message), the courier saved when an order is marked Sent
--   apps/api/src/controllers/ownerOrders.controller.js   the overview numbers, "I opened this order" and "I sent this message"
--   apps/api/src/controllers/orderDelivery.controller.js   the order detail now carries the four new values
--   sql/migrations/040_order_delivery.sql   the migration this one follows (same style, same safety)
--
-- WHY THIS FILE EXISTS: the new owner Orders screen needs four facts the database does not hold yet:
--   1. opened_at     when the owner first opened the order (empty = still "New").
--   2. courier_name  who carries the parcel (a courier company or your own rider), typed when the order is marked Sent.
--   3. courier_ref   the courier's reference or phone number, so the shopper and the owner can chase the parcel.
--   4. messages_sent which WhatsApp steps the owner has already opened ("ask_place", "fee", "packed", "sent", "delivered", "cancelled").
-- WHY IMPORTANT: without these columns "New" labels, the Messaged ticks and the courier details would have to live only in the owner's browser. They would vanish on a new phone and differ between laptop and phone.
-- DANGER: 1. Take a pg_dump backup first (kept OUTSIDE the repo), then run it on Neon BEFORE you push: Render deploys on push and the new API reads these columns, so pushing first makes the Orders list answer 500. 2. Old orders are marked as already opened (see the DEFAULT NOW() trick below). If that step were skipped, every old order would show a "New" label and the owner would think 200 orders just arrived. 3. Every column is optional or has a default, so every old order stays valid. 4. Safe to run twice: ADD COLUMN IF NOT EXISTS and guarded constraints.
-- WHAT IT SOLVES: Real life: the shopkeeper's order book has a red sticker on slips she has not read yet, a tick beside each customer she has already sent a message to, and the courier's name written on the parcel slip.
-- SYSTEM DESIGN: database layer. Same orders table, same row-level security: the existing tenant_isolation policy covers every column, so no new policy is needed. Flow: Owner phone -> owner Orders page -> API route -> controller -> orders row (these four columns).
-- SYSTEM DESIGN PRINCIPLE: the database is the single source of truth (the owner sees the same ticks on every device), limits in the database as the last line of defence behind the API checks (least surprise if the API ever has a bug).
-- RULES: opened_at is a timestamp or NULL. courier_name and courier_ref are at most 80 characters each. messages_sent is a list that may only hold the six step names, never NULL (an empty list means "nothing sent yet").
-- HOW TO USE: 1) pg_dump to a folder outside the repo. 2) psql "$DATABASE_URL" -f sql/migrations/041_order_owner_tracking.sql   (Neon first, then local). 3) psql "$DATABASE_URL" -c "SELECT count(*) FILTER (WHERE opened_at IS NULL) AS still_new, count(*) AS all_orders FROM orders"  (row-level security hides every order from a plain psql session, so this shows 0 and 0: the real check is the live Orders screen, where no OLD order may say New. To see one shop, first run: SELECT set_config('app.current_tenant', '<that shop id>', false);).
-- REUSE IN FUTURE PROJECTS: a salon booking app (opened_at = the receptionist saw the booking, messages_sent = reminder sent), a school fee tracker (opened_at = the bursar viewed the payment, messages_sent = receipt SMS sent). Copy the file, rename the table and the step names, keep the DEFAULT NOW() then DROP DEFAULT trick for the "seen" column.
-- WHEN SOMETHING GOES WRONG: Symptom: GET /v1/orders answers 500 on staging with "column opened_at does not exist". Cause: this migration was not run on Neon. Fix: run it, no restart needed. Symptom: every old order shows New. Cause: the DEFAULT NOW() step did not run (the file stopped halfway). Fix: run it again, it is safe, then check the still_new count above.
-- =============================================================================

BEGIN;

-- Step 1: opened_at.
-- ADD COLUMN ... DEFAULT NOW() gives every EXISTING order the moment this migration ran. That means "already seen",
-- so only orders created AFTER today can be New. We cannot do this with a plain UPDATE: orders has FORCE ROW LEVEL SECURITY,
-- and a migration has no shop selected, so an UPDATE would match zero rows. A column default is applied by the table rewrite
-- itself and is not filtered by row-level security.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS opened_at TIMESTAMPTZ DEFAULT NOW();

-- Step 2: remove the default again so NEW orders start empty (NULL = not opened yet).
-- Real life: the red sticker goes on every new slip, but the old slips were already read.
ALTER TABLE orders
  ALTER COLUMN opened_at DROP DEFAULT;

-- Step 3: the courier columns and the message ticks. All optional, so old orders are untouched.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS courier_name  TEXT,
  ADD COLUMN IF NOT EXISTS courier_ref   TEXT,
  ADD COLUMN IF NOT EXISTS messages_sent TEXT[] NOT NULL DEFAULT '{}';

-- Step 4: the database refuses nonsense even if the API ever has a bug.
-- Guarded with IF NOT EXISTS so the file can be run twice.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_courier_name_len_chk') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_courier_name_len_chk
      CHECK (courier_name IS NULL OR char_length(courier_name) <= 80);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_courier_ref_len_chk') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_courier_ref_len_chk
      CHECK (courier_ref IS NULL OR char_length(courier_ref) <= 80);
  END IF;
  -- "<@" means "is contained in": every step in the list must be one of the six names.
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_messages_sent_chk') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_messages_sent_chk
      CHECK (messages_sent <@ ARRAY['ask_place','fee','packed','sent','delivered','cancelled']::text[]);
  END IF;
END $$;

COMMIT;
