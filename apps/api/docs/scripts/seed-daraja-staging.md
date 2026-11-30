**FILE: apps/api/scripts/seed-daraja-staging.js**

## RELATED FILES

- [apps/api/scripts/seed-daraja-staging.js](../../scripts/seed-daraja-staging.js) (the code this guide explains)
- apps/api/docs/scripts/seed-daraja-staging.md (its guide, line by line)
- [apps/api/scripts/stagingSeedGuard.js](../../scripts/stagingSeedGuard.js) (the safety rules this script must pass first)
- [apps/api/tests/stagingSeedGuard.test.js](../../tests/stagingSeedGuard.test.js) (tests those rules)
- [apps/api/scripts/seed-daraja-demo.js](../../scripts/seed-daraja-demo.js) (the local sibling; same idea, local database only)
- [apps/api/src/utils/kms.js](../../src/utils/kms.js) (encryptSecret: the same scrambler the app uses; needs the SAME KMS_KEY as Render)
- [apps/api/src/db/pool.js](../../src/db/pool.js) (the database connection; reads DATABASE_URL, which this script takes from the PowerShell window)
- [apps/api/src/controllers/mpesa.callback.controller.js](../../src/controllers/mpesa.callback.controller.js) (receives the callback at the address this script stores)

## WHY THIS FILE EXISTS

The app reads each shop's Daraja keys from the database (encrypted per shop), not from settings. For a test payment on the
live staging site, Aminas Boutique and Brio Hardware need their sandbox keys stored in the Neon staging database with a
callback address that points at the live API. The local seed refuses remote databases, so this guarded twin does it.

## WHY IMPORTANT

Without these rows a payment on staging fails cleanly with "could not start". With a wrong callback address it starts but
never confirms. Both look like "payments are broken".

## DANGER

1. It writes to a REAL hosted database (staging). The guard limits that to the Neon host, two named shops, sandbox only.
2. It handles secrets. It prints host name, shop names and shortcode only, never keys, passkeys, passwords or the KMS key.
3. KMS_KEY must be exactly Render's value, or the app cannot decrypt the keys it stored (payments fail with a decrypt error).
4. Never paste the keys or the database address into chat, a commit or a screenshot. The repo is public.

## WHAT IT SOLVES

Real life: you open rahisishabiashara.com, pay for a dress at Aminas Boutique and Safaricom confirms straight to the live
API at a permanent address, instead of through a laptop tunnel that may be asleep.

## SYSTEM DESIGN

Architecture: imperative shell around the pure guard (stagingSeedGuard.js). Layer: script.
Flow: PowerShell window values -> guard -> encryptSecret per shop (tenant id as the lock) -> INSERT ... ON CONFLICT on
daraja_configs over ONE connection stamped with the shop id (RLS) -> prints safe facts. In: environment values.
Out: database rows and a few safe lines. Must never: print a secret, write anything but env = sandbox, touch another shop.
Scaling: two shops, one run. Safe to run again: it updates the same rows.

## SYSTEM DESIGN PRINCIPLE

Defence in depth and fail closed (the guard), per-tenant encryption at rest, idempotent upsert, least privilege.

## RULES

1. Everything comes from the PowerShell window, nothing is hard-coded except the two shop slugs.
2. The guard must return no problems before anything is read from or written to the database.
3. Sandbox only, always. 4. Safe to run again.

## DECISIONS

Secrets are typed into the window with Read-Host (not stored in a file or in command history). Same encrypt-and-save step as
the local seed, repeated here because that script runs on import and cannot be reused; its "local only" promise stays intact.

## WHERE USED

Run by hand once, and again if the keys or the callback address change.

## TRADEOFFS

Gain: a real staging test without loosening the local seed. Cost: a few lines repeated. Change it when: a real "connect
M-Pesa" screen exists for shop owners.

## HOW TO USE (worked example)

```js
In apps\api, in ONE PowerShell window (see the guide for the full block):
  $env:DATABASE_URL = Read-Host "Neon staging connection address"
  $env:KMS_KEY = Read-Host "KMS_KEY (same as Render)"
  $env:DARAJA_CALLBACK_BASE = "https://api.rahisishabiashara.com"
  $env:STAGING_SEED_CONFIRM = "yes-seed-staging-sandbox"
  node scripts/seed-daraja-staging.js
Expected: "Writing to host ...neon.tech" then "OK aminas-boutique ..." and "OK brio-hardware ...".
```

## REUSE IN FUTURE PROJECTS

Example 1, a booking app: store a payment provider's test keys for two demo salons on a hosted staging database.
Example 2, a school fees app: same for two demo schools. Copy this script and the guard, change the slugs, host suffix and
address. Rahisisha specific: daraja_configs, M-Pesa words. General: guard, encrypt per tenant, upsert under RLS.
Copy checklist: both scripts, the test, the same KMS_KEY as the host. First test to run: the guard test file.

## WHEN SOMETHING GOES WRONG

Symptom: the guard prints sentences and stops (safe): fix each setting in the same window and run again.
Symptom: "SKIPPED ... shop not found": that shop does not exist on staging; create or restore it first.
Symptom: Missing DARAJA_SANDBOX_...: those three come from apps\api\.env (leave them there). Symptom: payments later fail with a
decrypt error: KMS_KEY here differs from Render's; run again with the right one.

## LINE BY LINE

### Imports
`pool` (the database connection; importing it also loads `apps/api/.env`, but values already set in your PowerShell window win), `encryptSecret` (the app's own scrambler; needs `KMS_KEY`), and the guard.

### readSettings()
Reads the three sandbox keys from the environment, the shortcode (default `174379`, Safaricom's public sandbox till) and the callback base without a trailing slash. A missing key stops with the NAME of the setting, never a value.

### seedShop(slug, s)
Finds the shop by slug (the tenants table has no RLS). If it is not there it prints SKIPPED. Otherwise it scrambles the three secrets locked to THAT shop's id (so a copied row cannot be opened under another shop), builds `callback_url = <live API>/callbacks/mpesa/<shop id>`, takes ONE connection, stamps `app.current_tenant` (daraja_configs has RLS), inserts or updates the row with `env = 'sandbox'`, then always resets the stamp and releases the connection. Safe to run again. It prints only the shop, `env=sandbox`, the shortcode and the callback pattern.

### main()
Runs the guard FIRST with the confirmation word, `DATABASE_URL`, the two slugs and the callback base. Any problem stops with "Stopped, nothing was written" and the list. Then reads the settings, prints "Writing to host <host>" (host name only), and seeds each shop. Errors print only the message; the pool always closes.

### The commands (run in ONE PowerShell window, in apps\api)
```powershell
$env:DATABASE_URL = Read-Host "Neon staging connection address"
$env:KMS_KEY = Read-Host "KMS_KEY (same value as on Render)"
$env:DARAJA_CALLBACK_BASE = "https://api.rahisishabiashara.com"
$env:STAGING_SEED_CONFIRM = "yes-seed-staging-sandbox"
node scripts/seed-daraja-staging.js
```
`Read-Host` keeps the secrets out of your command history. Close the window afterwards; the values vanish with it. Expected: "Writing to host ...neon.tech", then "OK aminas-boutique ..." and "OK brio-hardware ...".

### Verified here, and not verified
The guard path was run for real (empty settings and a localhost plus ngrok setup both stop with nothing written). The database write is the same upsert as the local seed that already worked for you; it cannot be run here because it needs your staging database.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

A guarded one-off: store sandbox Daraja keys, encrypted per shop, for Aminas and Brio on Neon staging, with the callback pointing at the live API. Sandbox only, two shops only, secrets never printed.
