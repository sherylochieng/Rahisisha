# Migration 036: holds know their order, orders know their door, paid-but-short flag

**FILE:** `sql/migrations/036_stock_holds_and_order_source.sql`   **Added in:** Week 30 Day 3, Batch 2 (safe stock at payment)
**RELATED FILES:** Code [036_stock_holds_and_order_source.sql](../../../sql/migrations/036_stock_holds_and_order_source.sql) · mirrored in [SCHEMA.sql](../../../sql/SCHEMA.sql) (CI builds from it) · builds on [011 stock reservations](../../../sql/migrations/011_create_stock_reservations.sql) · used by [stockReservation.service.js](../../../apps/api/src/services/stockReservation.service.js) ([guide](../../../apps/api/docs/src/services/stockReservation.service.md)) · [checkout.controller.js](../../../apps/api/src/controllers/checkout.controller.js) · previous: [035 guide](035_product_media_limits.md) · [ADR-0004](../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Three small additions the safe-stock feature needs: which order a hold belongs to, which door an order came through, and a lasting flag for the rare paid order whose item was gone.

## 2. WHY IMPORTANT
Without `order_id` a hold is an anonymous number: it cannot be extended, confirmed or released for the right payment.

## 3. DANGER IF YOU OMIT IT
The API cannot start a hold (the INSERT names `order_id` and fails), so every checkout returns an error. Apply it BEFORE the new API serves traffic.

## 4. WHAT IT SOLVES
- `stock_reservations.order_id` (nullable, cascade delete) plus an index.
- A partial unique index: one PENDING hold per (order, size). The database refuses a double hold.
- `orders.source` (`shop` or `marketplace`, default `shop`, CHECK).
- `orders.stock_issue` text, NULL for normal orders.

## 5. SYSTEM DESIGN PRINCIPLE
Expand, never break: only adds; nothing dropped or rewritten. Defence in depth: the API avoids a double hold AND the database refuses it.

## 6. RULES
1. Idempotent: safe to run twice.
2. Run as the table OWNER (`rahisisha_user` on Neon).
3. Policies stay at 27 (new columns are covered by the existing forced policies).
4. `SCHEMA.sql` carries the same change, or CI builds a database without it.

## 7. PRACTICAL EXAMPLE
```
Hold row: order 7f..., size M, qty 1, expires 10:05  (pending)
A retry tries to hold size M again for order 7f...  -> the database says no (unique index)
```

## 8. DECISIONS
`order_id` nullable so older rows stay valid. `stock_issue` is its own column because the delivery note can be edited by the shopper.

## 9. WHERE USED
Hold code, checkout order insert, payment confirmation.

## 10. TRADEOFFS
+ Safe on a live database. - Old API code does not know the columns (fine: it never reads them), but the NEW API needs them.

## 11. HOW TO USE (Neon, after you pushed)
1. Take a fresh Neon backup branch first.
2. `psql $env:NEON_URL -v ON_ERROR_STOP=1 -f sql/migrations/036_stock_holds_and_order_source.sql` (database `rahisisha`).
3. Check: `\d stock_reservations` shows `order_id`; `\d orders` shows `source` and `stock_issue`.

## HOW TO UNDO
```sql
DROP INDEX IF EXISTS stock_reservations_order_variant_pending_unique;
DROP INDEX IF EXISTS stock_reservations_order_idx;
ALTER TABLE stock_reservations DROP COLUMN IF EXISTS order_id;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_source_chk;
ALTER TABLE orders DROP COLUMN IF EXISTS source;
ALTER TABLE orders DROP COLUMN IF EXISTS stock_issue;
```
Deploy the previous API FIRST, then run this. You lose which order each hold belonged to, order sources and any `stock_issue` flags.

## 12. WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Checkout 500 "column order_id does not exist" | Migration not applied on that database | `\d stock_reservations` | Run the file |
| "must be owner of table" | Wrong role | The user in the URL | Use `rahisisha_user` |
| CI fails building the database | `SCHEMA.sql` lacks the change | End of `SCHEMA.sql` section 33 | Mirror it |
| Policy count not 27 | A policy added or dropped | `scripts/reset-db.sh` output | Compare with this file (it adds none) |

## 13. REUSE IN FUTURE PROJECTS
Any feature that links a temporary record (hold, lock, draft) to its owner with a "one active per owner and item" rule.

## LINE BY LINE
| Statement | Real-life picture |
|---|---|
| `ADD COLUMN order_id ... ON DELETE CASCADE` | Writing the customer's name on the sticky note; tear up the order and the note goes too. |
| Partial unique index | A rule: one live sticky note per customer per dress. |
| `source` + CHECK | A tick box on the slip with only two allowed ticks. |
| `stock_issue` | A red note stapled to the receipt, blank for normal ones. |
