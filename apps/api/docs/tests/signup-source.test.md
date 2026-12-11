# signup-source.test.js

**FILE: apps/api/tests/signup-source.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [tests/signup-source.test.js](../../tests/signup-source.test.js) : the code itself.
- [apps/api/docs/tests/signup-source.test.md](signup-source.test.md) : the guide for this file
- [apps/api/src/routes/auth/signup.js](../../src/routes/auth/signup.js) : the door tested here
- [apps/api/src/utils/signupSource.js](../../src/utils/signupSource.js) : cleans the word
- sql/migrations/047_signup_source.sql  .. the column and the CHECK tested in test 5
- [apps/api/tests/signupSource.test.js](../../tests/signupSource.test.js) : the pure test of the cleaner
- [apps/api/tests/adminShops.source.test.js](../../tests/adminShops.source.test.js) : proves the admin sees and filters the saved word

---

## WHY THIS FILE EXISTS

Proves, through the real signup door and the real database, that the word is saved when it is clean, dropped when it is not, and that a signup always succeeds.
  Real life: the day someone changes signup.js and forgets to pass the word on, test 1 fails.

---

## WHY IMPORTANT

Signup is the front door of the business. This feature must never cost a signup, and must never lose the word.

---

## DANGER

If these tests fail and are ignored, either the posters stop being counted or real sellers get errors.

---

## WHAT IT SOLVES

Real life: a seller opens a poster link that a chat app mangled. Test 4 proves she still gets her shop.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: test (API, jest).

  Flow: supertest -> POST /v1/signup -> signup.js -> tenants -> this test reads the row.
  Needs the local database built from SCHEMA.sql.
  It must never fetch private data or change anything.

---

## RULES

1. Every shop made here is removed in afterAll.

  2. Phones and names are random per run.

  3. The saved word is read from the database, not from the answer.

---

## WHY IT IS USED

Used by npm test in apps/api.

---

## PRACTICAL EXAMPLE

cd apps/api; NODE_OPTIONS=--experimental-vm-modules npx jest tests/signup-source.test.js

---

## DECISIONS

Reading the database versus asking the API: the API does not return the word to the shop, so the test reads the row. A database CHECK test versus none: test 5 proves the second wall exists.

---

## WHERE USED

npm test in apps/api.

---

## TRADEOFFS

Gain: real proof. Cost: needs the database and bcrypt makes each signup about 250 ms.

---

## HOW TO USE

Run the command in PRACTICAL EXAMPLE. If one fails, read its name as a sentence and open the guide.

---

## REUSE IN FUTURE PROJECTS

1. A booking app: sign up with ?from=instagram and check the saved channel.

  2. A fee tracker: same test with your column name.

  Copy checklist: the same column and CHECK in your schema, copy signup test, first test: your signup test. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: every test fails with 'column signup_source does not exist'. Cause: the migration was not run on this database. Fix: run sql/migrations/047_signup_source.sql or rebuild with scripts/reset-db.sh.
  Test 1 fails: signup.js does not pass the word to the INSERT.
  Test 4 fails with 400: the schema stopped accepting unknown values for source.
  Test 5 fails: the CHECK is missing from SCHEMA.sql.

---

## EXPLAINED PIECE BY PIECE

signup() makes a shop through the real door. savedSource() reads the saved word. Each test checks one promise.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import crypto from 'node:crypto';
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
dotenv.config();
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const phone = () => `07${String(crypto.randomInt(0, 100000000)).padStart(8, '0')}`;
const tag = `ss${crypto.randomBytes(4).toString('hex')}`;
const made = [];   // the shop ids this file created, so afterAll can remove them
```

WHAT THIS IS: a phone number that is different on every run, so reruns never collide with old test shops.

```js
const SLOW = 90000;
```

WHAT THIS IS: the time limit, in milliseconds, for each test here. A signup hashes a password and writes a shop with sample data, which takes a few seconds on a database across the internet (Neon). Jest's normal 5 seconds is too short, and test 4 makes six signups.

```js
async function signup(name, extra = {}) {
  const res = await request(app).post('/v1/signup').send({
    phone: phone(), name: 'Source Tester', password: 'Test1234!', tenant_name: `${tag} ${name}`, ...extra,
  });
  if (res.status === 201) made.push(res.body.tenant_id);
  return res;
}
```

WHAT THIS IS: signs one shop up through the real door and remembers it. Extra words are added to the body as given.

```js
async function savedSource(tenantId) {
  const { rows } = await pool.query('SELECT signup_source FROM tenants WHERE id = $1', [tenantId]);
  return rows[0].signup_source;
}
```

WHAT THIS IS: reads the saved word straight from the database (the tenants table has no row-level rule).

```js
afterAll(async () => {
  for (const id of made) await pool.query('DELETE FROM tenants WHERE id = $1', [id]);
  await pool.end();
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('signup remembers where the shop joined from (Week 31 Day 5)', () => {
  // REAL LIFE: if this fails, shops that join from a poster are not counted and you cannot tell if the posters work.
  test('1. a shop that signs up with source poster is saved as poster', async () => {
    const res = await signup('Poster Shop', { source: 'poster' });
    expect(res.status).toBe(201);
    expect(await savedSource(res.body.tenant_id)).toBe('poster');
  }, SLOW);

  // REAL LIFE: if this fails, a link with capital letters or spaces around the word loses the source.
  test('2. the word is cleaned (capitals and spaces) before it is saved', async () => {
    const res = await signup('Clean Shop', { source: '  Poster ' });
    expect(res.status).toBe(201);
    expect(await savedSource(res.body.tenant_id)).toBe('poster');
  }, SLOW);

  // REAL LIFE: if this fails, a normal visitor who found the site alone cannot sign up, or gets a made-up source.
  test('3. no source means no saved source and the signup still works', async () => {
    const res = await signup('Alone Shop');
    expect(res.status).toBe(201);
    expect(await savedSource(res.body.tenant_id)).toBeNull();
  }, SLOW);

  // REAL LIFE: if this fails, one odd link turns a real seller away with a 400 or a 500, which is the worst outcome for a tracking word.
  test('4. a bad or strange source never blocks the signup and is not saved', async () => {
    for (const [i, bad] of ['<script>alert(1)</script>', 'x'.repeat(200), 42, ['poster'], { a: 1 }, 'none'].entries()) {
      const res = await signup(`Odd ${i}`, { source: bad });
      expect(res.status).toBe(201);
      expect(await savedSource(res.body.tenant_id)).toBeNull();
    }
  }, SLOW);

  // REAL LIFE: if this fails, the database wall is missing and a future bug could save any text on a shop.
  test('5. the database refuses a word with the wrong shape even if the API forgot to clean it', async () => {
    const res = await signup('Wall Shop');
    await expect(
      pool.query("UPDATE tenants SET signup_source = 'Not Clean!' WHERE id = $1", [res.body.tenant_id])
    ).rejects.toThrow(/tenants_signup_source_chk/);
  }, SLOW);
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: every test fails with 'column signup_source does not exist'. Cause: the migration was not run on this database. Fix: run sql/migrations/047_signup_source.sql or rebuild with scripts/reset-db.sh.
  Test 1 fails: signup.js does not pass the word to the INSERT.
  Test 4 fails with 400: the schema stopped accepting unknown values for source.
  Test 5 fails: the CHECK is missing from SCHEMA.sql.

---

## If you only read this part

- **Why This File Exists:**   Proves, through the real signup door and the real database, that the word is saved when it is clean, dropped when it is not, and that a signup always succeeds.   Real life: the day someone changes signup.js and forgets to pass the word on, test 1 fails.
- **What It Solves:**   Real life: a seller opens a poster link that a chat app mangled. Test 4 proves she still gets her shop.
- **How To Use:**   Run the command in PRACTICAL EXAMPLE. If one fails, read its name as a sentence and open the guide.
