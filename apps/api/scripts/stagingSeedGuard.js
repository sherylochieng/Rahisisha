// =============================================================================
// FILE: apps/api/scripts/stagingSeedGuard.js   (Week 30 Day 3, the safety rules for seeding sandbox keys on staging)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/scripts/stagingSeedGuard.md  (its guide, line by line)
//   apps/api/scripts/seed-daraja-staging.js  (the script that calls this guard before writing anything)
//   apps/api/tests/stagingSeedGuard.test.js  (tests every rule in this file)
//   apps/api/scripts/reset-shop-password-staging.js  (second user of this file, Week 30 Day 3: sets a new owner password on staging, uses checkStagingPasswordReset)
//   apps/api/scripts/seed-daraja-demo.js  (the LOCAL-only sibling: it refuses everything except your own computer)
//
// WHY THIS FILE EXISTS
//   Testing a payment on the live staging site needs a shop in the staging database with sandbox keys stored. The local seed
//   refuses to touch any remote database on purpose. A staging seed must exist, but it must be much harder to misuse. This file
//   holds ONLY the pure yes-or-no rules, so they can be tested without a database and without any secret.
//
// WHY IMPORTANT
//   The danger is writing test keys on a wrong database, a wrong shop, or with a callback address that Safaricom cannot reach
//   (such as an ngrok address left in a settings file). Each rule below closes one of those mistakes.
//
// DANGER
//   If a rule is loosened, a seed run could put sandbox keys on a real shop, or save a dead callback address so payments
//   silently never confirm. If a rule is wrongly strict the script just stops with a clear message (safe).
//
// WHAT IT SOLVES
//   Real life: you run the script with ngrok still in your local settings. The guard stops it and says the callback address
//   must be the live API, so you never end up with a staging shop whose payments confirm to your laptop.
//
// SYSTEM DESIGN
//   Architecture: functional core and imperative shell; this file is the core (pure, no database, no environment reading).
//   Layer: script helper. Flow: seed-daraja-staging.js reads the environment -> checkStagingSeed(plain values) -> returns the
//   list of problems -> the script prints them and stops, or goes on. In: plain strings. Out: an array of problem sentences
//   (empty means safe). Must never: read process.env itself, touch the network or the database, print or return a secret.
//   Scaling: nothing to scale, it runs once by hand. Where it sits: the safety gate in front of the only script that writes
//   Daraja keys to a remote database.
//
// SYSTEM DESIGN PRINCIPLE
//   Defence in depth (explicit confirmation word, host check, shop allow-list, callback check, all of them), fail closed (any
//   doubt means stop), least privilege (sandbox only, two named shops only), functional core (testable without secrets).
//
// RULES
//   1. The confirmation word must be exactly CONFIRM_WORD, so the script cannot run by accident or from history.
//   2. The database host must end with ".neon.tech" (the Neon staging database), never localhost and never an unknown host.
//   3. Every shop slug must be in ALLOWED_SLUGS (the two demo shops), nothing else can be seeded here.
//   4. The callback address must be exactly https://api.rahisishabiashara.com so Safaricom reaches the live API.
//   5. The environment name written is always sandbox. This file does not even offer another value.
//
// DECISIONS
//   Alternative: loosen the local seed with a flag (rejected: the local seed's "never remote" promise would become a promise
//   with an exception). Alternative: put the rules inside the script (rejected: untestable without a database).
//   Chosen: a separate script with its own stricter, testable guard.
//
// WHERE USED
//   seed-daraja-staging.js and tests/stagingSeedGuard.test.js.
//   (Week 30 Day 3, added) reset-shop-password-staging.js also uses it, through checkStagingPasswordReset. Both checks share the same
//   Neon host rule (isNeonHost) and the same shop allow-list, so there is one place to tighten them (DRY).
//
// TRADEOFFS
//   Gain: hard to misuse, tested. Cost: a second script that repeats the small encrypt-and-save step of the local one (the local
//   one cannot be imported without running). Change it when: a real "connect M-Pesa" screen replaces seeding.
//
// HOW TO USE
//   import { checkStagingSeed, CONFIRM_WORD } from './stagingSeedGuard.js';
//   const problems = checkStagingSeed({ confirm, databaseUrl, slugs, callbackBase });
//   if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a booking app: a one-off "load sample salons into staging" script gets the same gate: confirmation word, host
//   suffix, allow-list. Example 2, a school fees app: seeding test fee structures into a hosted test database.
//   Rahisisha specific: the neon.tech suffix, the two slugs and the API address. General: the four-rule gate.
//   Copy checklist: this file, its test, change the three constants. First test to run: "a localhost database is refused".
//
// WHEN SOMETHING GOES WRONG
//   Symptom: "database host is not Neon staging". Cause: DATABASE_URL still points at your laptop or is missing; set it in
//   the same PowerShell window. Symptom: "callback address must be ...". Cause: DARAJA_CALLBACK_BASE still holds the ngrok
//   address; set it in the window. Symptom: "confirmation word". Cause: STAGING_SEED_CONFIRM not set to the exact word.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   Three constants say what is allowed. checkStagingSeed asks four questions and collects every "no" as a sentence, so you
//   see all the problems at once instead of fixing them one by one.
// =============================================================================

// The exact word that must be typed on purpose. Real life: a second key turn before the safe opens.
export const CONFIRM_WORD = 'yes-seed-staging-sandbox';

// The only shops this script may seed (the two demo shops). Real life: a list of the two rooms the cleaner may enter.
export const ALLOWED_SLUGS = ['aminas-boutique', 'brio-hardware'];

// The only callback address allowed: the live API, so Safaricom can reach it. No trailing slash.
export const CALLBACK_BASE = 'https://api.rahisishabiashara.com';

// The database host must end with this (Neon's address ending).
const NEON_SUFFIX = '.neon.tech';

// checkStagingSeed({ confirm, databaseUrl, slugs, callbackBase }) -> an array of problem sentences. Empty means safe to go on.
// What: asks the four questions. Never throws and never includes a secret in a sentence (only the HOST NAME of the database
//   is named, never the user or password).
// Example: checkStagingSeed({ confirm: '', databaseUrl: 'postgres://u:p@localhost/db', slugs: ['x'], callbackBase: 'https://abc.ngrok-free.app' })
//   -> four sentences (confirmation word, host, shop, callback).
export function checkStagingSeed({ confirm, databaseUrl, slugs, callbackBase } = {}) {
  const problems = [];

  // Question 1: was the confirmation word typed exactly?
  if (confirm !== CONFIRM_WORD) {
    problems.push(`Set STAGING_SEED_CONFIRM to exactly ${CONFIRM_WORD} to confirm you mean the staging database.`);
  }

  // Question 2: is the database Neon staging? (Week 30 Day 3: the host rule now lives in isNeonHost, shared with the password reset check.)
  if (!isNeonHost(databaseUrl)) {
    problems.push('The database host is not Neon staging. Set DATABASE_URL in this window to the staging connection address.');
  }

  // Question 3: is every shop on the allow-list (and is there at least one)?
  const list = Array.isArray(slugs) ? slugs : [];
  if (list.length === 0 || list.some((s) => !ALLOWED_SLUGS.includes(s))) {
    problems.push(`Only these shops can be seeded here: ${ALLOWED_SLUGS.join(', ')}.`);
  }

  // Question 4: is the callback address exactly the live API (a trailing slash is forgiven)?
  const base = typeof callbackBase === 'string' ? callbackBase.replace(/\/+$/, '') : '';
  if (base !== CALLBACK_BASE) {
    problems.push(`The callback address must be ${CALLBACK_BASE} (set DARAJA_CALLBACK_BASE in this window), not an ngrok or local address.`);
  }

  return problems;
}

// hostOf(databaseUrl) -> the host name only, or '' (for the script to print "writing to host ..." without any password).
export function hostOf(databaseUrl) {
  try {
    return new URL(databaseUrl).hostname;
  } catch {
    return '';
  }
}

// =============================================================================
// Added (Week 30 Day 3): the rules for resetting a shop owner's password on staging
// =============================================================================

// The second confirmation word, different from the seed's on purpose, so one cannot be mistaken for the other.
export const RESET_CONFIRM_WORD = 'yes-reset-staging-password';

// isNeonHost(databaseUrl) -> true only when the host ends with .neon.tech. The single place that rule lives (used by both checks).
// Example: isNeonHost('postgres://u:p@ep-x.eu.aws.neon.tech/db') -> true; localhost or a look-alike such as neon.tech.evil.example -> false.
function isNeonHost(databaseUrl) {
  return hostOf(databaseUrl).endsWith(NEON_SUFFIX);
}

// checkStagingPasswordReset({ confirm, databaseUrl, slug, newPassword }) -> an array of problem sentences. Empty means safe to go on.
// What: four questions, like the seed check: the confirmation word, a Neon host, one allowed shop, and a password the login accepts
//   (8 to 72 characters, the same limits as signup: bcrypt only reads 72). Never throws and NEVER puts the password in a sentence.
// Example: checkStagingPasswordReset({ confirm: RESET_CONFIRM_WORD, databaseUrl: 'postgres://u:p@ep-x.neon.tech/db', slug: 'aminas-boutique', newPassword: 'MyNewPass123' }) -> [].
export function checkStagingPasswordReset({ confirm, databaseUrl, slug, newPassword } = {}) {
  const problems = [];
  if (confirm !== RESET_CONFIRM_WORD) {
    problems.push(`Set STAGING_RESET_CONFIRM to exactly ${RESET_CONFIRM_WORD} to confirm you mean the staging database.`);
  }
  if (!isNeonHost(databaseUrl)) {
    problems.push('The database host is not Neon staging. Set DATABASE_URL in this window to the staging connection address.');
  }
  if (!ALLOWED_SLUGS.includes(slug)) {
    problems.push(`Only these shops can be changed here: ${ALLOWED_SLUGS.join(', ')}.`);
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 72) {
    problems.push('The new password must be 8 to 72 characters (set NEW_SHOP_PASSWORD in this window).');
  }
  return problems;
}
