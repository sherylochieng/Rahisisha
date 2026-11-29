-- =============================================================================
-- FILE: sql/migrations/036_stock_holds_and_order_source.sql   (Week 30 Day 3, Batch 2: safe stock at payment, step 1)
-- =============================================================================
--
-- RELATED FILES
--   explained in : docs/sql/migrations/036_stock_holds_and_order_source.md
--   mirrored in  : sql/SCHEMA.sql (section 33; CI builds its database from that file)
--   used by      : apps/api/src/services/stockReservation.service.js (holds, confirm)
--                  apps/api/src/controllers/checkout.controller.js (writes orders.source)
--   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
--   builds on    : sql/migrations/011_create_stock_reservations.sql (the holds table)
--
-- WHY THIS FILE EXISTS
--   Three small, additive changes the "safe stock" feature needs:
--   1. stock_reservations.order_id: a hold must say WHICH ORDER it belongs to, so the
--      hold can be extended while the shopper pays, confirmed when the money arrives,
--      or released when the payment fails. Migration 011 made the table but left that
--      link out, because nothing used the table yet.
--   2. orders.source: where an order came from ('shop' = the shop's own link,
--      'marketplace' = the public marketplace). Added now so no old order ever has to
--      be guessed about later (fees and "where do my sales come from" need it).
--   3. orders.stock_issue: a lasting flag for the rare paid order whose item was gone by
--      the time the money arrived. The delivery note column cannot be used, because the
--      shopper can overwrite it. Empty (NULL) for every normal order.
--
-- WHY IMPORTANT
--   Without order_id, a hold is an anonymous number and cannot be tied to a payment.
--   Without a rule that one order holds one size only once, a retry could hold the
--   same size twice and make an item look sold out when it is not.
--
-- DANGER (what breaks without it, and what could go wrong when it runs)
--   1. Without it the API cannot start a hold: the INSERT names order_id and fails.
--   2. It only ADDS columns and indexes. No row is changed and nothing is dropped, so
--      it is safe on a live database. The new columns are nullable (order_id) or have a
--      default (source = 'shop'), so every old row stays valid.
--   3. orders.source gets a CHECK. Every existing order takes the default 'shop', which
--      passes it, so the CHECK cannot fail on old data.
--   4. Safe to run twice: every statement uses IF NOT EXISTS or a guard.
--   5. Run as the OWNER of the tables (postgres locally, the owner role on Neon).
--   6. Take a fresh backup first (see HOW TO UNDO below).
--
-- WHAT IT SOLVES
--   "Hold this dress for this order for 5 minutes, release it if payment fails, and
--    turn it into a real stock decrease when payment succeeds."
--   "Which door did this order come through?"
--
-- SYSTEM DESIGN
--   Layer: database (schema). Flow:
--     shopper taps Pay -> checkout.controller -> stockReservation.service
--         -> INSERT stock_reservations (order_id, variant_id, qty, expires_at)
--     M-Pesa confirms  -> orderPayment.service -> stockReservation.service
--         -> UPDATE product_variants SET stock = stock - qty WHERE stock >= qty
--   Safety notes: the unique index below is the database's own refusal to double-hold.
--   RLS is unchanged: stock_reservations and orders already have forced tenant policies,
--   and new columns on them are covered by the same policies (the policy count stays 27).
--
-- SYSTEM DESIGN PRINCIPLE
--   Additive migration (expand, never break), defence in depth (the API avoids a double
--   hold AND the database refuses it), single source of truth for the allowed sources.
--
-- RULES
--   1. order_id is nullable on purpose: rows written before this feature (and the
--      isolation test's sample row) have no order.
--   2. ON DELETE CASCADE: if an order is deleted, its holds go with it.
--   3. At most ONE pending hold per (order, size). Confirmed, released and expired rows
--      are history and are not limited.
--   4. orders.source is only 'shop' or 'marketplace'. A new door means a new migration
--      that widens this list (one place).
--
-- WHY IT IS USED
--   checkout.controller.js writes both columns; the payment code reads order_id.
--   Without this file those writes fail.
--
-- PRACTICAL EXAMPLE
--   Wanjiru starts paying for 1 dress, size M, order O1. A row is written:
--     (tenant T, variant M, order O1, quantity 1, status 'pending', expires in 5 min).
--   If she retries the same order, the unique index stops a second pending row for
--   (O1, M); the code extends the first row instead.
--
-- DECISIONS
--   - Rejected: a separate holds table. 011 already exists and is the right shape.
--   - Rejected: storing the hold on product_variants (a "held" number). A number can
--     drift; rows with an expiry time cannot.
--   - Rejected: a background job to expire holds. A hold only counts while expires_at
--     is in the future, so an expired hold stops counting by itself, and the API
--     tidies old rows whenever it runs. No timer is needed (a free server sleeps).
--
-- WHERE USED
--   Applied once per database: locally, on Neon staging, later on production. CI builds
--   the same shape from sql/SCHEMA.sql.
--
-- TRADEOFFS
--   + Tiny, additive, reversible. - Old expired rows are tidied lazily, so the table
--     can briefly hold stale 'pending' rows that no longer count.
--
-- HOW TO USE
--   1. Back up Neon first (new branch in the Neon console, or pg_dump).
--   2. psql "$NEON_URL" -v ON_ERROR_STOP=1 -f sql/migrations/036_stock_holds_and_order_source.sql
--   3. Check:  \d stock_reservations   (order_id present)
--              \d orders               (source present, orders_source_chk present)
--
-- REUSE IN FUTURE PROJECTS
--   Any shop, booking or ticket app that "holds" something while a payment is pending:
--   (a) a salon app: hold a time slot for an appointment for 5 minutes;
--   (b) an event app: hold a ticket while M-Pesa is confirming.
--   Copy: the order_id column, the partial unique index, the source column + CHECK.
--   Rename: variant_id to your thing (slot_id, ticket_type_id). General: all of it.
--   Rahisisha-specific: the names 'shop' and 'marketplace'.
--
-- WHEN SOMETHING GOES WRONG
--   - "relation stock_reservations does not exist": you are on the wrong database (for
--     example the empty neondb). Check \l and connect to rahisisha.
--   - "must be owner of table": run it as the owner role, not a read-only role.
--   - A CI failure about a missing column: SCHEMA.sql section 33 was not updated.
--
-- HOW TO UNDO (rollback note)
--   Take a backup first. To reverse, run:
--     DROP INDEX IF EXISTS stock_reservations_order_variant_pending_unique;
--     DROP INDEX IF EXISTS stock_reservations_order_idx;
--     ALTER TABLE stock_reservations DROP COLUMN IF EXISTS order_id;
--     ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_source_chk;
--     ALTER TABLE orders DROP COLUMN IF EXISTS source;
--     ALTER TABLE orders DROP COLUMN IF EXISTS stock_issue;
--   Data lost by undoing: which order each hold belonged to, where each order came
--   from, and any stock_issue flags. Deploy the old API first, or it will fail on the missing columns.
-- =============================================================================

-- EXPLAINED PIECE BY PIECE
--   Piece 1 = connect a hold to its order.
--   Piece 2 = a quick way to find all the holds of one order.
--   Piece 3 = the database's own rule: one pending hold per order per size.
--   Piece 4 = remember which door an order came through.
--   Piece 5 = only allow the two real doors.
--   Piece 6 = a flag for "paid, but the item was already gone".

-- PIECE 1: which order does this hold belong to?
-- Real life: a coat-check ticket must say whose coat it is. Without the name, the
-- ticket is useless when the owner comes back.
-- NULL is allowed so rows from before this feature stay valid.
-- ON DELETE CASCADE: if the order disappears, its holds disappear (no orphans).
ALTER TABLE stock_reservations
  ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES orders(id) ON DELETE CASCADE;

-- PIECE 2: find one order's holds fast. Partial index (only rows that have an order).
-- Used when the payment confirms ("turn this order's holds into a sale") or fails.
CREATE INDEX IF NOT EXISTS stock_reservations_order_idx
  ON stock_reservations (order_id)
  WHERE order_id IS NOT NULL;

-- PIECE 3: one PENDING hold per order per size. UNIQUE ... WHERE status = 'pending' means
-- the rule only looks at active holds, so old confirmed, released and expired rows never
-- block a new hold. Real life: you cannot put two "reserved" cards on the same dress for
-- the same customer.
CREATE UNIQUE INDEX IF NOT EXISTS stock_reservations_order_variant_pending_unique
  ON stock_reservations (order_id, variant_id)
  WHERE status = 'pending' AND order_id IS NOT NULL;

-- PIECE 4: where did the order come from? Every old order becomes 'shop' (the only door
-- that existed). NOT NULL with a default, so no row is ever left without an answer.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'shop';

-- PIECE 5: only the two real doors. The DO block adds the CHECK only if it is missing,
-- so the file can run twice. (ALTER TABLE ... ADD CONSTRAINT has no IF NOT EXISTS.)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_source_chk'
  ) THEN
    ALTER TABLE orders
      ADD CONSTRAINT orders_source_chk CHECK (source IN ('shop', 'marketplace'));
  END IF;
END
$$;

-- PIECE 6: a lasting flag for the rare case "the customer paid, but the item was already
-- gone". NULL for every normal order. Real life: a sticky note on the order for the shop
-- owner: "paid, but the M was sold out, please refund or restock". Kept in its own
-- column so the delivery note (which the shopper can edit) can never overwrite it.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS stock_issue TEXT;
