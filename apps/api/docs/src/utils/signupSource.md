# signupSource.js

**FILE: apps/api/src/utils/signupSource.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/utils/signupSource.js](../../../src/utils/signupSource.js) : the code itself.
- [apps/api/docs/src/utils/signupSource.md](signupSource.md) : the guide for this file
- [apps/api/src/routes/auth/signup.js](../../../src/routes/auth/signup.js) : cleans the word before saving it
- [apps/api/src/services/adminShops.service.js](../../../src/services/adminShops.service.js) : cleans the filter word the admin asks for
- sql/migrations/047_signup_source.sql  .. the column and the CHECK that repeat this shape
- [apps/web/src/lib/signupSource.js](../../../../web/src/lib/signupSource.js) : the website copy of the same rule (kept equal by a test)
- [apps/api/tests/signupSource.test.js](../../../tests/signupSource.test.js) : proves the rule

---

## WHY THIS FILE EXISTS

A visitor can type anything in an address (?ref=anything), and the signup form sends it to the API. Before a word is saved on a shop, one function decides if it is usable. This file is that function, so signup and the admin filter can never disagree about what a clean word is.
  Real life: someone shares the poster link with ?ref=POSTER or ?ref=%3Cscript%3E. The first becomes 'poster'; the second is dropped and the signup still works.

---

## WHY IMPORTANT

The word ends up in the platform admin pages and in a database column. An unchecked word could fill the admin list with rubbish or break the database CHECK and turn a real signup into an error.

---

## DANGER

If this function throws, every signup with a strange word fails. If it lets long or odd text through, the database CHECK rejects it and the signup fails with a 500. If it ever returned 'none' as a source, the admin could not separate shops with no source from a source called none.

---

## WHAT IT SOLVES

Real life: a seller scans the poster, but a messaging app adds extra text to the link. The word is dropped, the seller signs up normally, and nobody sees an error.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: util (pure helper).

  Flow: Browser (word) -> signup.js -> [cleanSource] -> tenants.signup_source. Admin filter -> adminShops.service -> [cleanSource] -> SQL.

  Layer: util (pure, no database, no network).

  It takes in: any value. It gives out: a clean word or null.
  It must never throw and never touch the database.
  It must never fetch private data or change anything.

---

## RULES

1. Only text is accepted; anything else gives null.

  2. The word is trimmed and made lowercase first.

  3. The shape is 1 to 30 of a-z, 0-9, dash, underscore, the same as the database CHECK.

  4. The word 'none' is reserved for the admin filter and is never a source.

  5. A bad word gives null, never an error: a signup must not fail because of marketing.

---

## WHY IT IS USED

Used by routes/auth/signup.js and services/adminShops.service.js.

---

## PRACTICAL EXAMPLE

cleanSource(' Poster ') // 'poster'
  cleanSource('Poster!!') // null
  cleanSource(undefined) // null
  cleanSource('none') // null (reserved)

---

## DECISIONS

Return null versus throw: null, because the person signing up did nothing wrong. A shared word list (only poster allowed) versus a shape rule: the shape rule needs no code change for the next channel, such as flyer. Check in the API only versus also in the database: both, so a future bug in the API still cannot save rubbish.

---

## WHERE USED

routes/auth/signup.js and services/adminShops.service.js.

---

## TRADEOFFS

Gain: one rule, safe, open to new channels. Cost: the word can be faked by anyone who edits a link, so it is a hint and not proof. Change when: you need a closed list of channels, then compare against a list here.

---

## HOW TO USE

1. import { cleanSource } from '../utils/signupSource.js';

  2. const source = cleanSource(req.body.source);

  3. Save source (a word or null).
  Copyable example for a booking app: const channel = cleanSource(req.query.utm_source);

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: clean the ?from= word on a booking link (instagram, flyer) before saving it on the booking. Copy this file and change nothing.

  2. School fee tracker: clean the word on a parent invitation link (sms, letter). Same file.

  Copy checklist: copy signupSource.js and its test, add the same CHECK to your column, first test: npx jest tests/signupSource.test.js. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: a poster signup shows no source in the admin. Cause: the word was dropped by this rule (capital letters are fine, spaces and symbols are not). Fix: check the link is exactly ?ref=poster.

  Symptom: signup answers 500 'violates check constraint tenants_signup_source_chk'. Cause: a word was saved without going through cleanSource. Fix: call it in signup.js.

  Symptom: the admin filter says 'Invalid source filter'. Cause: the word asked for is not clean. Fix: pick a source from the list.

---

## EXPLAINED PIECE BY PIECE

SOURCE_MAX is the length limit. SOURCE_NONE is the reserved filter word. SOURCE_RE is the safe shape. cleanSource trims, lowercases, refuses reserved and unsafe words, and returns the word or null.

SOURCE_MAX = the longest word we keep. It matches the database rule (1 to 30 characters).

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const SOURCE_MAX = 30;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const SOURCE_NONE = 'none';
```

SOURCE_NONE = the filter word for "shops that came by themselves" (no source). It is reserved: a real source can never be called 'none', otherwise the admin could not tell "none" the filter from "none" the word.

```js
const SOURCE_RE = /^[a-z0-9_-]{1,30}$/;
```

SOURCE_RE = the safe shape: lowercase letters, numbers, dash or underscore, 1 to 30 characters. The database CHECK uses the same shape. Real life: poster, flyer, whatsapp-link and agent_12 pass; "Poster!!", spaces, emoji and a whole sentence do not.

```js
export function cleanSource(value) {
  if (typeof value !== 'string') return null;
  const word = value.trim().toLowerCase();
  if (word === SOURCE_NONE) return null;
  return SOURCE_RE.test(word) ? word : null;
}
```

cleanSource(value) = the usable "joined from" word, or null.   value = anything a browser sent (a text, nothing, a number, a list...).   Returns a trimmed lowercase word when it has the safe shape, otherwise null. It NEVER throws, so a strange value cannot break a signup. Real life: ' Poster ' becomes 'poster'; 'drop table' becomes null; 42 becomes null; undefined becomes null.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a poster signup shows no source in the admin. Cause: the word was dropped by this rule (capital letters are fine, spaces and symbols are not). Fix: check the link is exactly ?ref=poster.

  Symptom: signup answers 500 'violates check constraint tenants_signup_source_chk'. Cause: a word was saved without going through cleanSource. Fix: call it in signup.js.

  Symptom: the admin filter says 'Invalid source filter'. Cause: the word asked for is not clean. Fix: pick a source from the list.

---

## If you only read this part

- **Why This File Exists:**   A visitor can type anything in an address (?ref=anything), and the signup form sends it to the API. Before a word is saved on a shop, one function decides if it is usable. This file is that function, so signup and the admin filter can never disagree about what a clean word is.   Real life: someone shares the poster link with ?ref=POSTER or ?ref=%3Cscript%3E. The first becomes 'poster'; the second is dropped and the signup still works.
- **What It Solves:**   Real life: a seller scans the poster, but a messaging app adds extra text to the link. The word is dropped, the seller signs up normally, and nobody sees an error.
- **How To Use:**   1. import { cleanSource } from '../utils/signupSource.js';   2. const source = cleanSource(req.body.source);   3. Save source (a word or null).   Copyable example for a booking app: const channel = cleanSource(req.query.utm_source);
