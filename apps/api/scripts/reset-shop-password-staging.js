// =============================================================================
// FILE: apps/api/scripts/reset-shop-password-staging.js   (Week 30 Day 3, set a new owner password for a demo shop on staging)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/scripts/reset-shop-password-staging.md  (its guide, line by line)
//   apps/api/scripts/stagingSeedGuard.js  (checkStagingPasswordReset: the safety rules this script must pass first)
//   apps/api/tests/stagingSeedGuard.test.js  (tests those rules)
//   apps/api/scripts/seed-daraja-staging.js  (the sibling that stores the shop's sandbox keys on staging)
//   apps/api/src/routes/auth/login.js  (the login that checks the password this script sets: phone plus password, bcrypt)
//   apps/api/src/routes/auth/signup.js  (how the original password hash is made: bcrypt, cost 12, 8 to 72 characters)
//   apps/api/src/db/pool.js  (the database connection; DATABASE_URL comes from the PowerShell window)
//
// WHY THIS FILE EXISTS
//   Rahisisha has no "forgot password" screen yet. The owner of the staging demo shop Aminas Boutique cannot log in, so she
//   cannot add photos or switch the shop onto the marketplace. This script sets a new password for ONE named demo shop's owner.
//
// WHY IMPORTANT
//   It unblocks the staging payment test (a listed shop with photos) without opening a hole in the live login.
//
// DANGER
//   1. It changes a login on a REAL hosted database. The guard limits that to the Neon host and the two demo shops.
//   2. It handles a password: the password is hashed with bcrypt (the same way signup does) and is never printed or stored in a file.
//   3. Existing logged-in sessions stay valid until they expire (7 days). There is no way to cancel them yet.
//   4. It prints the owner's phone number (you need it to log in). Do not post that screenshot.
//
// WHAT IT SOLVES
//   Real life: the shop owner forgot her password. One command sets a new one, and she logs in with her phone and the new password.
//
// SYSTEM DESIGN
//   Architecture: imperative shell around the pure guard. Layer: script.
//   Flow: PowerShell window values -> checkStagingPasswordReset -> find the shop by slug -> find its owner through memberships (row
//   level security, so the connection is stamped with the shop id) -> bcrypt hash -> UPDATE users -> print the owner's phone.
//   In: environment values. Out: one changed row and two safe lines. Must never: print the password or its hash, change another
//   shop, or run against a non-Neon host.
//   Scaling: one shop per run. Safe to run again (it just sets the password again).
//
// SYSTEM DESIGN PRINCIPLE
//   Defence in depth and fail closed (guard), least privilege (two named shops), secrets never printed, the same hash recipe as signup
//   (single source of truth for how a password is stored).
//
// RULES
//   1. Everything comes from the PowerShell window. 2. The guard must return no problems before the database is touched.
//   3. The new password is 8 to 72 characters, like signup. 4. Only the owner row of the named shop is changed.
//
// DECISIONS
//   Alternative: a real "forgot password" flow by phone code (the right long-term answer, needs an SMS provider and new tables).
//   Rejected for now: too big for unblocking a test. This script is the stop-gap for the demo shops only.
//
// WHERE USED
//   Run by hand when a demo shop's login is lost.
//
// TRADEOFFS
//   Gain: unblocks the test in minutes. Cost: not a user feature; real shops will need a proper reset before launch.
//
// HOW TO USE
//   In apps\api, in ONE PowerShell window (the guide has the full block):
//     $env:DATABASE_URL = Read-Host "Render DATABASE_URL"
//     $env:SHOP_SLUG = "aminas-boutique"
//     $env:NEW_SHOP_PASSWORD = Read-Host "New password (8 to 72 characters)"
//     $env:STAGING_RESET_CONFIRM = "yes-reset-staging-password"
//     node scripts/reset-shop-password-staging.js
//   Expected: "Writing to host ...neon.tech" then "OK aminas-boutique: new password set. Log in with phone 07...".
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a booking app: unblock a demo salon owner on a hosted staging database. Example 2, a school fees app: same for a demo school.
//   Copy this script and the guard, change the allow-list, the host suffix and the table names. Rahisisha specific: memberships and users.
//   General: guard, find owner through the membership table, hash with the app's own recipe, update. First test: the guard tests.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: "Stopped, nothing was written" with sentences: fix each setting in the same window and run again (safe).
//   Symptom: "SKIPPED: shop not found": the slug is not on staging. Symptom: "no owner found": the shop has no owner membership.
//   Symptom: login still fails after OK: check you typed the phone exactly as printed and the new password exactly; passwords are case sensitive.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   main runs the guard, finds the shop and its owner, scrambles the new password the same way signup does, saves it, and tells you
//   which phone number to log in with.
// =============================================================================

import bcrypt from 'bcrypt';

// pool: the app's database connection (dotenv never overrides values already set in the PowerShell window).
import { pool } from '../src/db/pool.js';
import { checkStagingPasswordReset, hostOf } from './stagingSeedGuard.js';

// main(): guard first (nothing is touched if it complains), then do the one change.
async function main() {
  const slug = process.env.SHOP_SLUG || 'aminas-boutique';
  const problems = checkStagingPasswordReset({
    confirm: process.env.STAGING_RESET_CONFIRM,
    databaseUrl: process.env.DATABASE_URL,
    slug,
    newPassword: process.env.NEW_SHOP_PASSWORD,
  });
  if (problems.length > 0) {
    throw new Error(`Stopped, nothing was written:\n- ${problems.join('\n- ')}`);
  }
  // Host name only (never the user or password), so you can see you are about to write to staging.
  console.log(`Writing to host ${hostOf(process.env.DATABASE_URL)}`);

  // The tenants table has no RLS, so a plain query finds the shop.
  const { rows } = await pool.query('SELECT id FROM tenants WHERE slug = $1', [slug]);
  if (!rows[0]) {
    console.log(`SKIPPED ${slug}: shop not found in this database`);
    return;
  }
  const tenantId = rows[0].id;

  // Same recipe as signup: bcrypt, cost 12. The password itself is never printed or kept.
  const hash = await bcrypt.hash(process.env.NEW_SHOP_PASSWORD, 12);

  // memberships has row level security, so use ONE connection stamped with the shop id, then reset it.
  const client = await pool.connect();
  try {
    await client.query("SELECT set_config('app.current_tenant', $1, false)", [tenantId]);
    // The owner of this shop (the first one, if there were ever several).
    const owner = await client.query(
      `SELECT user_id FROM memberships WHERE tenant_id = $1 AND role = 'owner' ORDER BY created_at LIMIT 1`,
      [tenantId]
    );
    if (!owner.rows[0]) {
      console.log(`SKIPPED ${slug}: no owner found for this shop`);
      return;
    }
    // users has no RLS (global identity table). Change only that one owner's password.
    const updated = await client.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2 RETURNING phone',
      [hash, owner.rows[0].user_id]
    );
    console.log(`OK ${slug}: new password set. Log in with phone ${updated.rows[0].phone}`);
  } finally {
    // Always clear the stamp and give the connection back, even after an error.
    await client.query('RESET app.current_tenant').catch(() => {});
    client.release();
  }
}

// Run main(). Print ONLY the message on failure (never the whole error object). Always close the pool or the script hangs.
main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
