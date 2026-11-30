**FILE: apps/api/scripts/reset-shop-password-staging.js**

## RELATED FILES

- [apps/api/scripts/reset-shop-password-staging.js](../../scripts/reset-shop-password-staging.js) (the code this guide explains)
- apps/api/docs/scripts/reset-shop-password-staging.md (its guide, line by line)
- [apps/api/scripts/stagingSeedGuard.js](../../scripts/stagingSeedGuard.js) (checkStagingPasswordReset: the safety rules this script must pass first)
- [apps/api/tests/stagingSeedGuard.test.js](../../tests/stagingSeedGuard.test.js) (tests those rules)
- [apps/api/scripts/seed-daraja-staging.js](../../scripts/seed-daraja-staging.js) (the sibling that stores the shop's sandbox keys on staging)
- [apps/api/src/routes/auth/login.js](../../src/routes/auth/login.js) (the login that checks the password this script sets: phone plus password, bcrypt)
- [apps/api/src/routes/auth/signup.js](../../src/routes/auth/signup.js) (how the original password hash is made: bcrypt, cost 12, 8 to 72 characters)
- [apps/api/src/db/pool.js](../../src/db/pool.js) (the database connection; DATABASE_URL comes from the PowerShell window)

## WHY THIS FILE EXISTS

Rahisisha has no "forgot password" screen yet. The owner of the staging demo shop Aminas Boutique cannot log in, so she
cannot add photos or switch the shop onto the marketplace. This script sets a new password for ONE named demo shop's owner.

## WHY IMPORTANT

It unblocks the staging payment test (a listed shop with photos) without opening a hole in the live login.

## DANGER

1. It changes a login on a REAL hosted database. The guard limits that to the Neon host and the two demo shops.
2. It handles a password: the password is hashed with bcrypt (the same way signup does) and is never printed or stored in a file.
3. Existing logged-in sessions stay valid until they expire (7 days). There is no way to cancel them yet.
4. It prints the owner's phone number (you need it to log in). Do not post that screenshot.

## WHAT IT SOLVES

Real life: the shop owner forgot her password. One command sets a new one, and she logs in with her phone and the new password.

## SYSTEM DESIGN

Architecture: imperative shell around the pure guard. Layer: script.
Flow: PowerShell window values -> checkStagingPasswordReset -> find the shop by slug -> find its owner through memberships (row
level security, so the connection is stamped with the shop id) -> bcrypt hash -> UPDATE users -> print the owner's phone.
In: environment values. Out: one changed row and two safe lines. Must never: print the password or its hash, change another
shop, or run against a non-Neon host.
Scaling: one shop per run. Safe to run again (it just sets the password again).

## SYSTEM DESIGN PRINCIPLE

Defence in depth and fail closed (guard), least privilege (two named shops), secrets never printed, the same hash recipe as signup
(single source of truth for how a password is stored).

## RULES

1. Everything comes from the PowerShell window. 2. The guard must return no problems before the database is touched.
3. The new password is 8 to 72 characters, like signup. 4. Only the owner row of the named shop is changed.

## DECISIONS

Alternative: a real "forgot password" flow by phone code (the right long-term answer, needs an SMS provider and new tables).
Rejected for now: too big for unblocking a test. This script is the stop-gap for the demo shops only.

## WHERE USED

Run by hand when a demo shop's login is lost.

## TRADEOFFS

Gain: unblocks the test in minutes. Cost: not a user feature; real shops will need a proper reset before launch.

## HOW TO USE (worked example)

```js
In apps\api, in ONE PowerShell window (the guide has the full block):
  $env:DATABASE_URL = Read-Host "Render DATABASE_URL"
  $env:SHOP_SLUG = "aminas-boutique"
  $env:NEW_SHOP_PASSWORD = Read-Host "New password (8 to 72 characters)"
  $env:STAGING_RESET_CONFIRM = "yes-reset-staging-password"
  node scripts/reset-shop-password-staging.js
Expected: "Writing to host ...neon.tech" then "OK aminas-boutique: new password set. Log in with phone 07...".
```

## REUSE IN FUTURE PROJECTS

Example 1, a booking app: unblock a demo salon owner on a hosted staging database. Example 2, a school fees app: same for a demo school.
Copy this script and the guard, change the allow-list, the host suffix and the table names. Rahisisha specific: memberships and users.
General: guard, find owner through the membership table, hash with the app's own recipe, update. First test: the guard tests.

## WHEN SOMETHING GOES WRONG

Symptom: "Stopped, nothing was written" with sentences: fix each setting in the same window and run again (safe).
Symptom: "SKIPPED: shop not found": the slug is not on staging. Symptom: "no owner found": the shop has no owner membership.
Symptom: login still fails after OK: check you typed the phone exactly as printed and the new password exactly; passwords are case sensitive.

## LINE BY LINE

### Imports
`bcrypt` (the same library signup uses), `pool` (the database connection; values already set in your PowerShell window win over `.env`), and the guard (`checkStagingPasswordReset`, `hostOf`).

### main()
1. `slug` is `SHOP_SLUG` or `aminas-boutique`.
2. The guard runs FIRST with the confirmation word, `DATABASE_URL`, the slug and the new password. Any problem stops with "Stopped, nothing was written" and the list.
3. It prints "Writing to host <host>" (host only) so you can see it is staging.
4. It finds the shop by slug (tenants has no RLS). Not found prints SKIPPED.
5. `bcrypt.hash(password, 12)`: exactly how signup makes a hash. The password and the hash are never printed.
6. It takes ONE connection and stamps `app.current_tenant` with the shop id, because `memberships` has row level security. It reads the shop's owner (`role = 'owner'`, first one). No owner prints SKIPPED.
7. `UPDATE users SET password_hash = ..., updated_at = NOW() WHERE id = <that owner>` and `RETURNING phone`. `users` has no RLS. Only that owner changes.
8. It prints `OK <slug>: new password set. Log in with phone <phone>`.
9. `finally` resets the stamp and releases the connection even after an error; the pool always closes.

### The commands (run in ONE PowerShell window, in apps\api)
```powershell
cd C:\Users\Sheshe\Desktop\MC-BACKEND\WEEK-27\RAHISISHA\apps\api
$env:DATABASE_URL = Read-Host "Render DATABASE_URL"
$env:SHOP_SLUG = "aminas-boutique"
$env:NEW_SHOP_PASSWORD = Read-Host "New password (8 to 72 characters)"
$env:STAGING_RESET_CONFIRM = "yes-reset-staging-password"
node scripts/reset-shop-password-staging.js
```
Choose a password you will remember and write it somewhere private. It is case sensitive. Close the window afterwards.

### Verified here, and not verified
The guard path was run for real (empty settings stop with nothing written). The database part cannot run here because it needs your staging database; it uses the same stamp-then-act pattern as the staging seed that already worked for you.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

A guarded stop-gap: set a new password for the demo shop owner on staging, then log in with the phone it prints. Sessions already logged in stay valid for up to 7 days. A real forgot-password feature is still needed before launch.
