**FILE: sql/migrations/039_shop_profile_contacts.sql**

## RELATED FILES

- [sql/migrations/039_shop_profile_contacts.sql](../../../sql/SCHEMA.sql) the file itself
- [sql/SCHEMA.sql](../../../sql/SCHEMA.sql) same columns inside TABLE 4
- [apps/api/src/services/shopProfile.service.js](../../../apps/api/src/services/shopProfile.service.js) reads and saves them

## WHY THIS FILE EXISTS

Adds the four missing profile columns: call_number, delivery_note, about and show_contacts. (WhatsApp number, delivery areas and working hours already existed.)

## WHY IMPORTANT / DANGER

**Run it on Neon BEFORE you push:** Render deploys on push and the new API reads these columns; pushing first makes the profile and storefront endpoints answer 500. It is safe to run twice.

## SYSTEM DESIGN

Same table, same row-level security (no new policy, so reset-db.sh still expects 30). Length limits in the database back up the API checks.

## HOW TO USE (worked example)

```
psql "$DATABASE_URL" -f sql/migrations/039_shop_profile_contacts.sql
```

## REUSE IN FUTURE PROJECTS

A salon app can add "instagram" and "opening hours" the same way: ADD COLUMN IF NOT EXISTS plus guarded CHECK constraints, and the same change in your schema file.

## LINE BY LINE

`BEGIN/COMMIT` makes it all-or-nothing. `ADD COLUMN IF NOT EXISTS` makes a second run harmless. `show_contacts BOOLEAN NOT NULL DEFAULT TRUE`: contacts are only shown after payment, so yes by default is safe. The `DO $$` block adds each CHECK only if it does not exist yet (call 20, delivery note 300, about 1000, hours 120 characters).

## WHEN SOMETHING GOES WRONG

Symptom: PUT /v1/shop/profile answers 500 on staging. Cause: migration not run on Neon. Fix: run it, no restart needed.

## IF YOU ONLY READ THIS PART

Four new columns on brand_profiles. Run on Neon first.
