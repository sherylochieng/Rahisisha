**FILE: sql/migrations/044_payment_choice.sql** (Week 31 Day 2, setup checklist: how customers pay, and link shared)

## RELATED FILES
- [sql/migrations/044_payment_choice.sql](../../../sql/migrations/044_payment_choice.sql): the migration this guide explains.
- [sql/SCHEMA.sql](../../../sql/SCHEMA.sql): the same columns and constraints inside TABLE 4 (CI builds its database from this file).
- [setup.service.js](../../../apps/api/src/services/setup.service.js): reads and saves them.
- [setupParams.js](../../../apps/api/src/services/setupParams.js): checks what the owner sends.
- [043_cost_price.md](./043_cost_price.md): the migration this one follows.

## WHY THIS FILE EXISTS
The setup checklist asks "How will customers pay you?" (WhatsApp, or your own till, paybill or number) and "Did you share your shop link?". The shop needs a place to remember the answers: five new columns on `brand_profiles`: `pay_method`, `pay_kind`, `pay_number`, `pay_account`, `link_shared_at`.

## WHY IMPORTANT / DANGER
Take a `pg_dump` backup first (outside the repo), run it on Neon BEFORE you push (Render deploys on push and the new API reads these columns; pushing first makes `/v1/setup` answer 500). It is safe to run twice. Old shops are untouched: `pay_method` NULL means "not chosen yet".

## WHAT IT SOLVES
Zawadi Fashions picks "My till" and types 5123456; the shop remembers it and step 3 ticks.

## SYSTEM DESIGN
Same table and same row-level security, no new policy. Limits (number 20, account 30) and one shape rule live in the database as the last line of defence: a `manual` choice must have a kind and a number, and anything else must have none.

## RULES
`pay_method` whatsapp or manual (NULL = not chosen). `pay_kind` till, paybill or send. `brand_profiles_pay_shape_chk` ties them together.

## HOW TO USE
```
pg_dump "$DATABASE_URL" -Fc -f ../rahisisha-before-044.dump
psql "$DATABASE_URL" -f sql/migrations/044_payment_choice.sql
```
Run it twice to see it is safe: the second run changes nothing.

## REUSE IN FUTURE PROJECTS
Any "remember a choice and a few details" migration: guarded `ADD COLUMN IF NOT EXISTS` plus named CHECK constraints in a `DO $$` block.

## LINE BY LINE
`ALTER TABLE ... ADD COLUMN IF NOT EXISTS` adds the five columns. The `DO $$ ... $$` block adds each named constraint only if it is missing (`pg_constraint`), so a second run does nothing. `brand_profiles_pay_shape_chk` reads: manual needs kind and number, otherwise all three are empty.

## WHEN SOMETHING GOES WRONG
`GET /v1/setup` is 500 on staging: the migration was not run on Neon. A save is refused by `brand_profiles_pay_shape_chk`: a manual choice without a kind or number.

## IF YOU ONLY READ THIS PART
Back up, run on Neon first, then push.
