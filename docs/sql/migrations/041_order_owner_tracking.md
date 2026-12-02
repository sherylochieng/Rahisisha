**FILE: sql/migrations/041_order_owner_tracking.sql**

## RELATED FILES

- [sql/migrations/041_order_owner_tracking.sql](../../../sql/migrations/041_order_owner_tracking.sql) the file itself
- docs/sql/migrations/041_order_owner_tracking.md its guide (this file)
- [sql/SCHEMA.sql](../../../sql/SCHEMA.sql) the same four columns inside TABLE 13 (CI builds its database from this file)
- [apps/api/src/utils/orderOwnerRules.js](../../../apps/api/src/utils/orderOwnerRules.js) the rules whose limits the CHECKs here repeat
- [apps/api/src/controllers/orders.controller.js](../../../apps/api/src/controllers/orders.controller.js) the filtered list and the courier on Sent read and write these columns
- [apps/api/src/controllers/ownerOrders.controller.js](../../../apps/api/src/controllers/ownerOrders.controller.js) overview, "opened" and "message sent"
- [apps/api/src/controllers/orderDelivery.controller.js](../../../apps/api/src/controllers/orderDelivery.controller.js) the detail answer carries all four values
- [sql/migrations/040_order_delivery.sql](../../../sql/migrations/040_order_delivery.sql) the migration this one follows

## WHY THIS FILE EXISTS

The new owner Orders screen needs four facts the database did not hold:

| Column | Type | Meaning | Real life |
|---|---|---|---|
| `opened_at` | timestamp, optional | when the owner first opened the order; empty = still **New** | the red sticker on a slip you have not read |
| `courier_name` | text up to 80, optional | who carries the parcel | "G4S", or "my rider Otieno" |
| `courier_ref` | text up to 80, optional | the courier's reference or phone | a waybill number |
| `messages_sent` | list of step names, never empty-null | which WhatsApp steps the owner opened | the tick beside "Delivery fee" |

## WHY IMPORTANT

Without them the New labels and the Messaged ticks could only live in one browser and would vanish on a new phone or differ between laptop and phone. The database is the single source of truth, so the owner sees the same screen everywhere.

## DANGER

1. **Back up first.** Take a `pg_dump` to a folder outside the repo before running it on Neon.
2. **Run it on Neon BEFORE you push.** Render deploys on push and the new API reads these columns. Pushing first makes `GET /v1/orders` answer 500.
3. **Old orders are marked as already opened.** If that step did not happen, every old order would say New.
4. Every column is optional or has a default, so every old order stays valid. Safe to run twice.

## WHAT IT SOLVES

The shopkeeper's order book gets a red sticker on unread slips, a tick for each message she sent, and the courier written on the slip.

## SYSTEM DESIGN

Database layer. Same `orders` table, same row-level security. The existing `tenant_isolation` policy covers every column, so no new policy is needed (the "23 locks" check in `reset-db.sh` stays 23).

```
Owner phone -> Orders page -> API route -> controller -> orders row (opened_at, courier_name, courier_ref, messages_sent)
```

## SYSTEM DESIGN PRINCIPLE

Single source of truth in the database, limits in the database as the last line of defence behind the API checks, additive change (nothing removed).

## RULES

- `opened_at` is a timestamp or NULL.
- `courier_name` and `courier_ref` are at most 80 characters (CHECK `orders_courier_name_len_chk`, `orders_courier_ref_len_chk`).
- `messages_sent` may only contain `ask_place`, `fee`, `packed`, `sent`, `delivered`, `cancelled` (CHECK `orders_messages_sent_chk`, using `<@`, "is contained in").

## HOW TO USE (worked example)

1. Back up (PowerShell, from anywhere): `pg_dump "$env:NEON_URL" -Fc -f "$HOME\backups\rahisisha-before-041.dump"` (the folder must be outside the repo).
2. Run on Neon: `psql "$env:NEON_URL" -f sql/migrations/041_order_owner_tracking.sql`
3. Check: `psql "$env:NEON_URL" -c "SELECT count(*) FILTER (WHERE opened_at IS NULL) AS still_new, count(*) AS all_orders FROM orders"` will show `0` and `0`, because forced row-level security hides every order from a plain `psql` session (no shop is selected). That is normal. The real check is the live Orders screen: no OLD order may say New. To look at one shop in `psql`, first run `SELECT set_config('app.current_tenant', '<that shop id>', false);` and then the count: `still_new` must be 0.
4. Run it locally the same way, then push.

## REUSE IN FUTURE PROJECTS

- **Salon booking app:** `opened_at` = the receptionist saw the booking; `messages_sent` = reminder sent.
- **School fee tracker:** `opened_at` = the bursar viewed the payment; `messages_sent` = receipt SMS sent.
- Copy the file, rename the table and the step names. Keep the `DEFAULT NOW()` then `DROP DEFAULT` trick whenever an existing table gets a "seen" column. Specific to Rahisisha: the six step names. General: everything else.
- Copy checklist: the migration, the matching `SCHEMA.sql` lines, the CHECK names. First test to run: the two-shop routes test.

## LINE BY LINE

```sql
BEGIN;
```
Everything between `BEGIN` and `COMMIT` is one unit: all of it happens or none of it does. If step 3 failed, step 1 is undone, so you never get a half-built table.

```sql
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS opened_at TIMESTAMPTZ DEFAULT NOW();
```
Adds the column. `IF NOT EXISTS` lets you run the file twice. `DEFAULT NOW()` gives **every existing order** the moment the migration ran, which means "already seen". We cannot use a normal `UPDATE` here: `orders` has *forced* row-level security and a migration has no shop selected, so an `UPDATE` would silently match zero rows. A column default is applied by the table itself and is not filtered by row-level security. Real life: stamping all the old slips "read" with one stamp.

```sql
ALTER TABLE orders
  ALTER COLUMN opened_at DROP DEFAULT;
```
Removes the default again, so **new** orders start with an empty `opened_at` (New). Old rows keep the time they got.

```sql
ADD COLUMN IF NOT EXISTS courier_name  TEXT,
ADD COLUMN IF NOT EXISTS courier_ref   TEXT,
ADD COLUMN IF NOT EXISTS messages_sent TEXT[] NOT NULL DEFAULT '{}';
```
Two optional texts and one list. `TEXT[]` is a Postgres list of texts. `DEFAULT '{}'` is an empty list, so existing orders get "nothing sent yet" and the column is never NULL (the API never has to check for NULL).

```sql
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '...') THEN ALTER TABLE ... ADD CONSTRAINT ... END IF; END $$;
```
Adds each CHECK only if it is not there yet (Postgres has no `ADD CONSTRAINT IF NOT EXISTS`). The CHECKs are the database refusing nonsense even if the API has a bug: a 10,000-character courier, or a step called "hello".

```sql
COMMIT;
```
Saves everything.

## WHEN SOMETHING GOES WRONG

| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| `GET /v1/orders` answers 500, log says `column "opened_at" does not exist` | migration not run on this database | Render logs | run the migration (no restart needed) |
| Every old order says New | the `DEFAULT NOW()` step did not run (file stopped halfway) | the check query above | run the file again; it is safe |
| `psql` says `constraint ... already exists` | a constraint was created by hand earlier | `\d orders` | the guard skips existing names; drop the hand-made one or rename |
| Pushed before migrating | Render deployed the new API first | Render logs | run the migration now; the screen recovers on the next request |

## IF YOU ONLY READ THIS PART

Back up, run the file on Neon **before** you push, check that no old order says New. It adds four optional columns, nothing is removed, and running it twice is safe.
