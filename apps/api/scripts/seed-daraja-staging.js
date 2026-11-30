// =============================================================================
// FILE: apps/api/scripts/seed-daraja-staging.js   (Week 30 Day 3, store sandbox Daraja keys for the demo shops on staging)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/scripts/seed-daraja-staging.md  (its guide, line by line)
//   apps/api/scripts/stagingSeedGuard.js  (the safety rules this script must pass first)
//   apps/api/tests/stagingSeedGuard.test.js  (tests those rules)
//   apps/api/scripts/seed-daraja-demo.js  (the local sibling; same idea, local database only)
//   apps/api/src/utils/kms.js  (encryptSecret: the same scrambler the app uses; needs the SAME KMS_KEY as Render)
//   apps/api/src/db/pool.js  (the database connection; reads DATABASE_URL, which this script takes from the PowerShell window)
//   apps/api/src/controllers/mpesa.callback.controller.js  (receives the callback at the address this script stores)
//
// WHY THIS FILE EXISTS
//   The app reads each shop's Daraja keys from the database (encrypted per shop), not from settings. For a test payment on the
//   live staging site, Aminas Boutique and Brio Hardware need their sandbox keys stored in the Neon staging database with a
//   callback address that points at the live API. The local seed refuses remote databases, so this guarded twin does it.
//
// WHY IMPORTANT
//   Without these rows a payment on staging fails cleanly with "could not start". With a wrong callback address it starts but
//   never confirms. Both look like "payments are broken".
//
// DANGER
//   1. It writes to a REAL hosted database (staging). The guard limits that to the Neon host, two named shops, sandbox only.
//   2. It handles secrets. It prints host name, shop names and shortcode only, never keys, passkeys, passwords or the KMS key.
//   3. KMS_KEY must be exactly Render's value, or the app cannot decrypt the keys it stored (payments fail with a decrypt error).
//   4. Never paste the keys or the database address into chat, a commit or a screenshot. The repo is public.
//
// WHAT IT SOLVES
//   Real life: you open rahisishabiashara.com, pay for a dress at Aminas Boutique and Safaricom confirms straight to the live
//   API at a permanent address, instead of through a laptop tunnel that may be asleep.
//
// SYSTEM DESIGN
//   Architecture: imperative shell around the pure guard (stagingSeedGuard.js). Layer: script.
//   Flow: PowerShell window values -> guard -> encryptSecret per shop (tenant id as the lock) -> INSERT ... ON CONFLICT on
//   daraja_configs over ONE connection stamped with the shop id (RLS) -> prints safe facts. In: environment values.
//   Out: database rows and a few safe lines. Must never: print a secret, write anything but env = sandbox, touch another shop.
//   Scaling: two shops, one run. Safe to run again: it updates the same rows.
//
// SYSTEM DESIGN PRINCIPLE
//   Defence in depth and fail closed (the guard), per-tenant encryption at rest, idempotent upsert, least privilege.
//
// RULES
//   1. Everything comes from the PowerShell window, nothing is hard-coded except the two shop slugs.
//   2. The guard must return no problems before anything is read from or written to the database.
//   3. Sandbox only, always. 4. Safe to run again.
//
// DECISIONS
//   Secrets are typed into the window with Read-Host (not stored in a file or in command history). Same encrypt-and-save step as
//   the local seed, repeated here because that script runs on import and cannot be reused; its "local only" promise stays intact.
//
// WHERE USED
//   Run by hand once, and again if the keys or the callback address change.
//
// TRADEOFFS
//   Gain: a real staging test without loosening the local seed. Cost: a few lines repeated. Change it when: a real "connect
//   M-Pesa" screen exists for shop owners.
//
// HOW TO USE
//   In apps\api, in ONE PowerShell window (see the guide for the full block):
//     $env:DATABASE_URL = Read-Host "Neon staging connection address"
//     $env:KMS_KEY = Read-Host "KMS_KEY (same as Render)"
//     $env:DARAJA_CALLBACK_BASE = "https://api.rahisishabiashara.com"
//     $env:STAGING_SEED_CONFIRM = "yes-seed-staging-sandbox"
//     node scripts/seed-daraja-staging.js
//   Expected: "Writing to host ...neon.tech" then "OK aminas-boutique ..." and "OK brio-hardware ...".
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a booking app: store a payment provider's test keys for two demo salons on a hosted staging database.
//   Example 2, a school fees app: same for two demo schools. Copy this script and the guard, change the slugs, host suffix and
//   address. Rahisisha specific: daraja_configs, M-Pesa words. General: guard, encrypt per tenant, upsert under RLS.
//   Copy checklist: both scripts, the test, the same KMS_KEY as the host. First test to run: the guard test file.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the guard prints sentences and stops (safe): fix each setting in the same window and run again.
//   Symptom: "SKIPPED ... shop not found": that shop does not exist on staging; create or restore it first.
//   Symptom: Missing DARAJA_SANDBOX_...: those three come from apps\api\.env (leave them there). Symptom: payments later fail with a
//   decrypt error: KMS_KEY here differs from Render's; run again with the right one.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   readSettings collects the sandbox keys (only names are ever printed). seedShop finds one shop, scrambles its keys with its own
//   id, and saves or updates its row. main runs the guard first, says which host it is about to write to, then seeds each shop.
// =============================================================================

// pool: the app's database connection. Importing it also loads apps/api/.env (dotenv never overrides values already set in
// the PowerShell window, so the window's DATABASE_URL wins).
import { pool } from '../src/db/pool.js';
// encryptSecret: the same scrambler the app uses (needs KMS_KEY).
import { encryptSecret } from '../src/utils/kms.js';
import { ALLOWED_SLUGS, checkStagingSeed, hostOf } from './stagingSeedGuard.js';

// The two shops seeded (the guard allows exactly these).
const SHOP_SLUGS = ALLOWED_SLUGS;

// readSettings(): the sandbox keys from the environment. Names a missing SETTING, never a value.
function readSettings() {
  const env = process.env;
  const settings = {
    consumerKey: env.DARAJA_SANDBOX_CONSUMER_KEY,
    consumerSecret: env.DARAJA_SANDBOX_CONSUMER_SECRET,
    passkey: env.DARAJA_SANDBOX_PASSKEY,
    // 174379 is Safaricom's public sandbox till, a safe default.
    shortcode: env.DARAJA_SANDBOX_SHORTCODE || '174379',
    callbackBase: env.DARAJA_CALLBACK_BASE.replace(/\/+$/, ''),
  };
  const names = {
    consumerKey: 'DARAJA_SANDBOX_CONSUMER_KEY',
    consumerSecret: 'DARAJA_SANDBOX_CONSUMER_SECRET',
    passkey: 'DARAJA_SANDBOX_PASSKEY',
  };
  for (const [field, name] of Object.entries(names)) {
    if (!settings[field]) throw new Error(`Missing ${name} (it is in apps/api/.env)`);
  }
  return settings;
}

// seedShop(slug, s): finds the shop, scrambles the keys with ITS id, saves or updates its sandbox row.
async function seedShop(slug, s) {
  // The tenants table has no RLS, so a plain query finds the shop.
  const { rows } = await pool.query('SELECT id FROM tenants WHERE slug = $1', [slug]);
  if (!rows[0]) {
    console.log(`SKIPPED ${slug}: shop not found in this database`);
    return;
  }
  const tenantId = rows[0].id;

  // Scramble each secret, locked to THIS shop's id (a copied row cannot be opened under another shop).
  const keyEnc = encryptSecret(s.consumerKey, tenantId);
  const secretEnc = encryptSecret(s.consumerSecret, tenantId);
  const passkeyEnc = encryptSecret(s.passkey, tenantId);

  // The address Safaricom calls when the customer finishes paying: the live API plus THIS shop's id.
  const callbackUrl = `${s.callbackBase}/callbacks/mpesa/${tenantId}`;

  // daraja_configs has RLS, so use ONE connection stamped with the shop id, then reset it.
  const client = await pool.connect();
  try {
    await client.query("SELECT set_config('app.current_tenant', $1, false)", [tenantId]);
    // Insert, or update the same row if it exists (safe to run again). env is always 'sandbox'.
    await client.query(
      `INSERT INTO daraja_configs
         (tenant_id, env, consumer_key_encrypted, consumer_secret_encrypted,
          shortcode, passkey_encrypted, callback_url)
       VALUES ($1, 'sandbox', $2, $3, $4, $5, $6)
       ON CONFLICT (tenant_id) DO UPDATE SET
         env                       = 'sandbox',
         consumer_key_encrypted    = EXCLUDED.consumer_key_encrypted,
         consumer_secret_encrypted = EXCLUDED.consumer_secret_encrypted,
         shortcode                 = EXCLUDED.shortcode,
         passkey_encrypted         = EXCLUDED.passkey_encrypted,
         callback_url              = EXCLUDED.callback_url,
         updated_at                = NOW()`,
      [tenantId, keyEnc, secretEnc, s.shortcode, passkeyEnc, callbackUrl]
    );
  } finally {
    // Always clear the stamp and give the connection back, even after an error.
    await client.query('RESET app.current_tenant').catch(() => {});
    client.release();
  }
  // Safe facts only.
  console.log(`OK ${slug}: env=sandbox shortcode=${s.shortcode} callback=${s.callbackBase}/callbacks/mpesa/<shop id>`);
}

// main(): guard first (nothing is touched if it complains), then say which host, then seed each shop.
async function main() {
  const problems = checkStagingSeed({
    confirm: process.env.STAGING_SEED_CONFIRM,
    databaseUrl: process.env.DATABASE_URL,
    slugs: SHOP_SLUGS,
    callbackBase: process.env.DARAJA_CALLBACK_BASE,
  });
  if (problems.length > 0) {
    throw new Error(`Stopped, nothing was written:\n- ${problems.join('\n- ')}`);
  }
  const s = readSettings();
  // Host name only (never the user or password), so you can see you are about to write to staging.
  console.log(`Writing to host ${hostOf(process.env.DATABASE_URL)}`);
  for (const slug of SHOP_SLUGS) {
    // eslint-disable-next-line no-await-in-loop
    await seedShop(slug, s);
  }
}

// Run main(). Print ONLY the message on failure (never the whole error object). Always close the pool or the script hangs.
main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
