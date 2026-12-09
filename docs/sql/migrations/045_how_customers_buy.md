# **045_how_customers_buy.sql** (guide)


**FILE:** `sql/migrations/045_how_customers_buy.sql`


## RELATED FILES
- [sql/migrations/045_how_customers_buy.sql](../../../sql/migrations/045_how_customers_buy.sql) (the code this guide explains)
- [docs/sql/migrations/045_how_customers_buy.md](045_how_customers_buy.md): its own guide
- [sql/SCHEMA.sql](../../../sql/SCHEMA.sql): the same columns inside TABLE 4 (brand_profiles) and TABLE 13 (orders); CI builds its database from that file
- [sql/migrations/044_payment_choice.sql](../../../sql/migrations/044_payment_choice.sql): added the pay_* columns this file builds on
- [apps/api/src/services/buying.service.js](../../../apps/api/src/services/buying.service.js): reads and saves the three buying switches
- [apps/api/src/services/manualPayment.service.js](../../../apps/api/src/services/manualPayment.service.js): writes the order columns below (waiting, said paid, marked paid)
- [apps/api/src/services/orderPayment.service.js](../../../apps/api/src/services/orderPayment.service.js): writes paid_method and paid_confirmed_by when M-Pesa confirms
- [apps/api/src/controllers/paymentsList.controller.js](../../../apps/api/src/controllers/paymentsList.controller.js): reads them for the Payments page

## WHY THIS FILE EXISTS
A shop must be able to choose HOW customers buy: "Order now" (the customer pays and the order is tracked), "Ask on WhatsApp" (the customer only asks), "Call shop" (the customer phones the owner, for a mama mboga with no till or WhatsApp), or any mix. And a shop without M-Pesa keys needs a way to be paid by hand: the customer pays the shop's own till, paybill or number, and the owner taps "Mark as paid". Both need places to remember things.
Three switches go on brand_profiles. Seven columns go on orders: when the customer was shown the "Pay to" card (waiting for payment), when they said "I have paid", how the order was paid, who confirmed it, who and when if the owner confirmed, and an optional M-Pesa code.

## WHY IMPORTANT
Without it the API cannot save the switches or the confirmations, "Mark as paid" cannot record who did it, and the Payments page cannot say "Confirmed by M-Pesa" or "Confirmed by you".

## DANGER
1. TAKE A BACKUP FIRST (pg_dump, kept outside the repo), then run it on Neon BEFORE you push: Render deploys on push and the new API reads these columns; pushing first makes the Orders, Payments and checkout answer 500.
2. Safe to run twice: ADD COLUMN IF NOT EXISTS and guarded constraints.
3. NO BACKFILL, on purpose. orders and brand_profiles have FORCE ROW LEVEL SECURITY and a migration has no shop selected, so an UPDATE would match zero rows (same reason as migrations 041 and 042). Old rows keep NULL, and the API reads NULL as the old behaviour: an old paid order counts as paid_method 'stk' confirmed by 'mpesa'; an old shop with pay_method 'whatsapp' counts as inquiry-only.
4. buy_checkout defaults to TRUE; buy_inquiry and buy_call to FALSE, so every existing shop behaves exactly as before.

## WHAT IT SOLVES
Real life: Zawadi Fashions has no M-Pesa keys. A customer taps Order now, sees "Pay to till 5123456, amount KES 2,500, order RB-1A2B", pays, and taps "I have paid, send on WhatsApp". Zawadi opens Orders, sees the order under "Waiting for payment", checks her M-Pesa message, and taps Mark as paid with the code QWE12ABCD3. The order moves to packing and the Payments page shows "Confirmed by you".

## SYSTEM DESIGN
Database as the last line of defence: the API checks every rule first, and these constraints refuse a bad row even if a future bug skips the API check. Same table, same row-level security, no new policy. Single source of truth: "how was this order paid" lives on the order, not copied into another table.

## SYSTEM DESIGN PRINCIPLE
Database as the last line of defence: the API checks every rule first, and these constraints refuse a bad row even if a future bug skips the API check. Same table, same row-level security, no new policy. Single source of truth: "how was this order paid" lives on the order, not copied into another table.

## RULES
buy_checkout / buy_inquiry / buy_call: at least one of the three must be TRUE (brand_profiles_buy_one_chk). A shop with checkout OFF cannot keep a manual till, paybill or number (brand_profiles_buy_pay_chk), because nobody can pay it.
paid_method: stk (M-Pesa prompt), till, paybill or send (the shop's own number, paid by hand). paid_confirmed_by: mpesa or owner. A confirmation by the owner must have paid_marked_at (orders_paid_owner_chk). mpesa_code is at most 20 characters.
awaiting_payment_at set + status 'created' = "Waiting for payment" (indexed). An abandoned basket never has awaiting_payment_at, so it never appears there.

## HOW TO USE
pg_dump "$DATABASE_URL" -Fc -f ../rahisisha-before-045.dump     (outside the repo)
psql "$DATABASE_URL" -f sql/migrations/045_how_customers_buy.sql   (Neon first, then local)

## WHEN SOMETHING GOES WRONG
Symptom: GET /v1/buying or the Orders page answers 500 on staging. Cause: this migration was not run on Neon. Fix: run it, no restart needed.
Symptom: a save is refused by brand_profiles_buy_one_chk. Cause: both switches were sent OFF. Fix: send at least one ON.
Symptom: "Mark as paid" fails on orders_paid_owner_chk. Cause: confirmed by owner without paid_marked_at. Fix: set both in the same UPDATE (manualPayment.service.js does).

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```sql
BEGIN;
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```sql
ALTER TABLE brand_profiles
  ADD COLUMN IF NOT EXISTS buy_checkout BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS buy_inquiry  BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS buy_call      BOOLEAN NOT NULL DEFAULT FALSE;
```
**In plain words:** 1. The three buying switches and their rules.

```sql
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brand_profiles_buy_one_chk') THEN
    ALTER TABLE brand_profiles ADD CONSTRAINT brand_profiles_buy_one_chk
      CHECK (buy_checkout OR buy_inquiry OR buy_call);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brand_profiles_buy_pay_chk') THEN
    ALTER TABLE brand_profiles ADD CONSTRAINT brand_profiles_buy_pay_chk
      CHECK (buy_checkout OR pay_method IS DISTINCT FROM 'manual');
  END IF;
END $$;
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```sql
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS awaiting_payment_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS customer_said_paid_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS paid_method           TEXT,
  ADD COLUMN IF NOT EXISTS paid_confirmed_by     TEXT,
  ADD COLUMN IF NOT EXISTS paid_marked_by        UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS paid_marked_at        TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS mpesa_code            TEXT;
```
**In plain words:** 2. How each order was shown, claimed and confirmed as paid.

```sql
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_paid_method_chk') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_paid_method_chk
      CHECK (paid_method IS NULL OR paid_method IN ('stk', 'till', 'paybill', 'send'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_paid_by_chk') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_paid_by_chk
      CHECK (paid_confirmed_by IS NULL OR paid_confirmed_by IN ('mpesa', 'owner'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_paid_owner_chk') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_paid_owner_chk
      CHECK (paid_confirmed_by IS DISTINCT FROM 'owner' OR paid_marked_at IS NOT NULL);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_mpesa_code_len_chk') THEN
    ALTER TABLE orders ADD CONSTRAINT orders_mpesa_code_len_chk
      CHECK (mpesa_code IS NULL OR char_length(mpesa_code) <= 20);
  END IF;
END $$;
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```sql
CREATE INDEX IF NOT EXISTS orders_tenant_waiting_idx
  ON orders (tenant_id, awaiting_payment_at DESC)
  WHERE status = 'created' AND awaiting_payment_at IS NOT NULL;
```
**In plain words:** 3. The "Waiting for payment" list and count read this index.

```sql
COMMIT;
```
**In plain words:** (no comment above this piece; it continues the piece before it)


## If you only read this part
- **What it is:** A shop must be able to choose HOW customers buy: "Order now" (the customer pays and the order is tracked), "Ask on WhatsApp" (the customer only asks), "Call shop" (the customer phones the owner, for a mama mboga with no till or WhatsApp), or any mix. And a shop without M-Pesa keys needs a way to be paid by hand: the customer pays the shop's own till, paybill or number, and the owner taps "Mark as paid". Both need places to remember things. Three switches go on brand_profiles. Seven columns go on orders: when the customer was shown the "Pay to" card (waiting for payment), when they said "I have
- **What breaks without it:** Without it the API cannot save the switches or the confirmations, "Mark as paid" cannot record who did it, and the Payments page cannot say "Confirmed by M-Pesa" or "Confirmed by you".
- **Danger:** 1. TAKE A BACKUP FIRST (pg_dump, kept outside the repo), then run it on Neon BEFORE you push: Render deploys on push and the new API reads these columns; pushing first makes the Orders, Payments and checkout answer 500. 2. Safe to run twice: ADD COLUMN IF NOT EXISTS and guarded constraints. 3. NO BACKFILL, on purpose. orders and brand_profiles have FORCE ROW LEVEL SECURITY and a migration has no shop selected, so an UPDATE would match zero rows (same reason as migrations 041 and 042). Old rows k
- **Rules:** buy_checkout / buy_inquiry / buy_call: at least one of the three must be TRUE (brand_profiles_buy_one_chk). A shop with checkout OFF cannot keep a manual till, paybill or number (brand_profiles_buy_pay_chk), because nobody can pay it. paid_method: stk (M-Pesa prompt), till, paybill or send (the shop's own number, paid by hand). paid_confirmed_by: mpesa or owner. A confirmation by the owner must have paid_marked_at (orders_paid_owner_chk). mpesa_code is at most 20 characters. awaiting_payment_at set + status 'created' = "Waiting for payment" (indexed). An abandoned basket never has awaiting_pay
- **If something goes wrong:** Symptom: GET /v1/buying or the Orders page answers 500 on staging. Cause: this migration was not run on Neon. Fix: run it, no restart needed. Symptom: a save is refused by brand_profiles_buy_one_chk. Cause: both switches were sent OFF. Fix: send at least one ON. Symptom: "Mark as paid" fails on orders_paid_owner_chk. Cause: confirmed by owner without paid_marked_at. Fix: set both in the same UPDATE (manualPayment.service.js does).
