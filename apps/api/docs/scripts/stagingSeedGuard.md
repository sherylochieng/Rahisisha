**FILE: apps/api/scripts/stagingSeedGuard.js**

## RELATED FILES

- [apps/api/scripts/stagingSeedGuard.js](../../scripts/stagingSeedGuard.js) (the code this guide explains)
- apps/api/docs/scripts/stagingSeedGuard.md (its guide, line by line)
- [apps/api/scripts/seed-daraja-staging.js](../../scripts/seed-daraja-staging.js) (the script that calls this guard before writing anything)
- [apps/api/tests/stagingSeedGuard.test.js](../../tests/stagingSeedGuard.test.js) (tests every rule in this file)
- [apps/api/scripts/seed-daraja-demo.js](../../scripts/seed-daraja-demo.js) (the LOCAL-only sibling: it refuses everything except your own computer)

## WHY THIS FILE EXISTS

Testing a payment on the live staging site needs a shop in the staging database with sandbox keys stored. The local seed
refuses to touch any remote database on purpose. A staging seed must exist, but it must be much harder to misuse. This file
holds ONLY the pure yes-or-no rules, so they can be tested without a database and without any secret.

## WHY IMPORTANT

The danger is writing test keys on a wrong database, a wrong shop, or with a callback address that Safaricom cannot reach
(such as an ngrok address left in a settings file). Each rule below closes one of those mistakes.

## DANGER

If a rule is loosened, a seed run could put sandbox keys on a real shop, or save a dead callback address so payments
silently never confirm. If a rule is wrongly strict the script just stops with a clear message (safe).

## WHAT IT SOLVES

Real life: you run the script with ngrok still in your local settings. The guard stops it and says the callback address
must be the live API, so you never end up with a staging shop whose payments confirm to your laptop.

## SYSTEM DESIGN

Architecture: functional core and imperative shell; this file is the core (pure, no database, no environment reading).
Layer: script helper. Flow: seed-daraja-staging.js reads the environment -> checkStagingSeed(plain values) -> returns the
list of problems -> the script prints them and stops, or goes on. In: plain strings. Out: an array of problem sentences
(empty means safe). Must never: read process.env itself, touch the network or the database, print or return a secret.
Scaling: nothing to scale, it runs once by hand. Where it sits: the safety gate in front of the only script that writes
Daraja keys to a remote database.

## SYSTEM DESIGN PRINCIPLE

Defence in depth (explicit confirmation word, host check, shop allow-list, callback check, all of them), fail closed (any
doubt means stop), least privilege (sandbox only, two named shops only), functional core (testable without secrets).

## RULES

1. The confirmation word must be exactly CONFIRM_WORD, so the script cannot run by accident or from history.
2. The database host must end with ".neon.tech" (the Neon staging database), never localhost and never an unknown host.
3. Every shop slug must be in ALLOWED_SLUGS (the two demo shops), nothing else can be seeded here.
4. The callback address must be exactly https://api.rahisishabiashara.com so Safaricom reaches the live API.
5. The environment name written is always sandbox. This file does not even offer another value.

## DECISIONS

Alternative: loosen the local seed with a flag (rejected: the local seed's "never remote" promise would become a promise
with an exception). Alternative: put the rules inside the script (rejected: untestable without a database).
Chosen: a separate script with its own stricter, testable guard.

## WHERE USED

seed-daraja-staging.js and tests/stagingSeedGuard.test.js.

## TRADEOFFS

Gain: hard to misuse, tested. Cost: a second script that repeats the small encrypt-and-save step of the local one (the local
one cannot be imported without running). Change it when: a real "connect M-Pesa" screen replaces seeding.

## HOW TO USE (worked example)

```js
import { checkStagingSeed, CONFIRM_WORD } from './stagingSeedGuard.js';
const problems = checkStagingSeed({ confirm, databaseUrl, slugs, callbackBase });
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
```

## REUSE IN FUTURE PROJECTS

Example 1, a booking app: a one-off "load sample salons into staging" script gets the same gate: confirmation word, host
suffix, allow-list. Example 2, a school fees app: seeding test fee structures into a hosted test database.
Rahisisha specific: the neon.tech suffix, the two slugs and the API address. General: the four-rule gate.
Copy checklist: this file, its test, change the three constants. First test to run: "a localhost database is refused".

## WHEN SOMETHING GOES WRONG

Symptom: "database host is not Neon staging". Cause: DATABASE_URL still points at your laptop or is missing; set it in
the same PowerShell window. Symptom: "callback address must be ...". Cause: DARAJA_CALLBACK_BASE still holds the ngrok
address; set it in the window. Symptom: "confirmation word". Cause: STAGING_SEED_CONFIRM not set to the exact word.

## LINE BY LINE

### The three constants
```js
export const CONFIRM_WORD = 'yes-seed-staging-sandbox';
export const ALLOWED_SLUGS = ['aminas-boutique', 'brio-hardware'];
export const CALLBACK_BASE = 'https://api.rahisishabiashara.com';
const NEON_SUFFIX = '.neon.tech';
```
The confirmation word is a second key turn: it must be typed on purpose. The allow-list names the only two shops the script may touch. The callback address is the live API (no ngrok). The suffix is how Neon database hosts end.

### checkStagingSeed({ confirm, databaseUrl, slugs, callbackBase })
Returns an array of problem sentences; empty means safe. It never throws and never puts a secret in a sentence.
1. `confirm !== CONFIRM_WORD`: the word must be exactly right. Real life: stops a run from command history.
2. The host is read with `new URL(databaseUrl).hostname`; a broken or missing address gives `''`. `host.endsWith('.neon.tech')` is required. `endsWith` (not `includes`) so `neon.tech.evil.example` is refused. Only the host is ever mentioned, never the user or password.
3. `slugs` must be a non-empty list where every shop is in `ALLOWED_SLUGS`.
4. `callbackBase` minus trailing slashes must equal `CALLBACK_BASE` exactly. A leftover ngrok address is refused.
All four questions are always asked, so you see every mistake at once.

### hostOf(databaseUrl)
Returns the host name or `''`. The script prints "Writing to host ..." with it so you can see you are on staging, without a password.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

Four yes-or-no questions in front of a risky script: right confirmation word, Neon host, one of the two demo shops, live callback address. Any "no" stops it with a plain sentence. Tested without a database.

## Added (Week 30 Day 3): checkStagingPasswordReset and the shared isNeonHost

**Related:** [reset-shop-password-staging.js](reset-shop-password-staging.md)

**What changed:** the Neon host rule moved into one small function, `isNeonHost(databaseUrl)`, and `checkStagingSeed` now calls it (same behaviour, the 4 lines that computed the host were replaced by one call; the seed tests still pass). A new export `checkStagingPasswordReset({ confirm, databaseUrl, slug, newPassword })` asks four questions and returns problem sentences: the second confirmation word `RESET_CONFIRM_WORD` (`yes-reset-staging-password`, different from the seed's on purpose), a Neon host, a shop on the allow-list, and a password of 8 to 72 characters (signup's limits; bcrypt reads only 72). The password is never put in a sentence.

**Nothing removed:** every earlier rule, constant and comment is unchanged except those host lines.

**If something goes wrong:** "new password must be 8 to 72 characters" means the window's `NEW_SHOP_PASSWORD` is empty or out of range; "Set STAGING_RESET_CONFIRM" means the word is missing or you used the seed's word.