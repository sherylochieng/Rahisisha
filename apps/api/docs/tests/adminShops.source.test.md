# adminShops.source.test.js

**FILE: apps/api/tests/adminShops.source.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [tests/adminShops.source.test.js](../../tests/adminShops.source.test.js) : the code itself.
- [apps/api/docs/tests/adminShops.source.test.md](adminShops.source.test.md) : the guide for this file
- [apps/api/src/services/adminShops.service.js](../../src/services/adminShops.service.js) : the list and shop reading tested here
- [apps/api/src/controllers/adminShops.controller.js](../../src/controllers/adminShops.controller.js) : passes ?source= to the service
- [apps/api/src/utils/signupSource.js](../../src/utils/signupSource.js) : cleans the filter word
- [apps/api/tests/adminShops.routes.test.js](../../tests/adminShops.routes.test.js) : the existing doors test this one follows
- [apps/api/tests/signup-source.test.js](../../tests/signup-source.test.js) : proves the word is saved

---

## WHY THIS FILE EXISTS

Proves that head office sees where each shop joined from and can filter the list to one source, or to shops with none.
  Real life: you open Shops in the admin, pick Poster, and expect only the shops the posters brought.

---

## WHY IMPORTANT

The whole point of the poster tracking is to read it in the admin. This test proves that part end to end through the real admin login.

---

## DANGER

If these tests fail and are ignored, the Poster filter can show the wrong shops and you make decisions on wrong numbers.

---

## WHAT IT SOLVES

Real life: after a change to the list query, test 2 fails if Poster starts showing flyer shops.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: test (API, jest).

  Flow: supertest -> admin login -> GET /v1/admin/shops?source= -> controller -> service -> tenants.
  Needs the local database.
  It must never fetch private data or change anything.

---

## RULES

1. Three throw-away shops with a random tag, removed in afterAll.

  2. The list is searched with the random tag, so other shops never disturb the answer.

  3. The admin is hired and removed by the test.

---

## WHY IT IS USED

Used by npm test in apps/api.

---

## PRACTICAL EXAMPLE

cd apps/api; NODE_OPTIONS=--experimental-vm-modules npx jest tests/adminShops.source.test.js

---

## DECISIONS

A new file versus adding to adminShops.routes.test.js: a new file leaves the existing 259-line test untouched (your rule: add, do not disturb).

---

## WHERE USED

npm test in apps/api.

---

## TRADEOFFS

Gain: real proof of the filter. Cost: each run hires and removes a test admin.

---

## HOW TO USE

Run the command in PRACTICAL EXAMPLE.

---

## REUSE IN FUTURE PROJECTS

1. A booking app: the admin filters bookings by channel; copy the three-shop pattern.

  2. A fee tracker: filter parents by how they joined.

  Copy checklist: the same column, the admin list filter, copy this test, first test: this file. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Test 2 fails: the SQL filter line was removed or changed.
  Test 3 fails: the none branch is wrong.
  Test 5 fails: the filter word is not cleaned before it is used.
  Test 6 fails: the admin lock no longer covers the list.

---

## EXPLAINED PIECE BY PIECE

makeShop adds a shop with a source. names returns this file's shop names for a filter. Each test checks one promise.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import crypto from 'node:crypto';
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { createPlatformAdmin, withAdminLock } from '../src/services/platformAdmin.service.js';
import { resetAdminLoginLimiter } from '../src/services/adminLoginLimiter.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
dotenv.config();
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const BASE = '/v1/admin/shops';
const tag = `as${crypto.randomBytes(4).toString('hex')}`;
const randomPhone = () => `07${String(crypto.randomInt(0, 100000000)).padStart(8, '0')}`;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
let adminId;
let admin;          // the signed-in head-office browser
const shops = {};   // poster, flyer, none: the three throw-away shops
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
async function makeShop(label, source) {
  const { rows } = await pool.query(
    'INSERT INTO tenants (name, slug, signup_source) VALUES ($1, $2, $3) RETURNING id',
    [`${tag} ${label}`, `${tag}-${label}`, source]
  );
  return rows[0].id;
}
```

WHAT THIS IS: makes one throw-away shop with the given source (a word or null) and returns its id.

```js
async function names(query) {
  const res = await admin.get(`${BASE}?q=${tag}&${query}`);
  expect(res.status).toBe(200);
  return res.body.data.map((s) => s.name).sort();
}
```

WHAT THIS IS: asks the list for this file's shops only (the search word is the random tag) and returns the shop names.

```js
beforeAll(async () => {
  resetAdminLoginLimiter();
  const phone = randomPhone();
  const password = `pw-${crypto.randomBytes(12).toString('hex')}`;
  const made = await createPlatformAdmin(pool, { phone, name: 'Source Test Admin', password });
  adminId = made.id;
  admin = request.agent(app);
  const login = await admin.post('/v1/admin/auth/login').send({ phone, password });
  expect(login.status).toBe(200);
  shops.poster = await makeShop('poster', 'poster');
  shops.flyer = await makeShop('flyer', 'flyer');
  shops.none = await makeShop('alone', null);
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
afterAll(async () => {
  for (const id of Object.values(shops)) await pool.query('DELETE FROM tenants WHERE id = $1', [id]);
  await withAdminLock(pool, (c) => c.query('DELETE FROM platform_admins WHERE id = $1', [adminId]));
  await pool.end();
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('admin shops show and filter by where the shop joined from (Week 31 Day 5)', () => {
  // REAL LIFE: if this fails, head office cannot see where a shop came from.
  test('1. the list and the shop page both show signupSource', async () => {
    const list = await admin.get(`${BASE}?q=${tag}`);
    const bySlug = Object.fromEntries(list.body.data.map((s) => [s.slug, s.signupSource]));
    expect(bySlug[`${tag}-poster`]).toBe('poster');
    expect(bySlug[`${tag}-flyer`]).toBe('flyer');
    expect(bySlug[`${tag}-alone`]).toBeNull();
    const one = await admin.get(`${BASE}/${shops.poster}`);
    expect(one.body.data.signupSource).toBe('poster');
  });

  // REAL LIFE: if this fails, picking Poster in the admin shows every shop, so the posters cannot be counted.
  test('2. source=poster shows only poster shops', async () => {
    expect(await names('source=poster')).toEqual([`${tag} poster`]);
  });

  // REAL LIFE: if this fails, head office cannot see the shops that came by themselves, so it cannot compare them with poster shops.
  test('3. source=none shows only shops with no source', async () => {
    expect(await names('source=none')).toEqual([`${tag} alone`]);
  });

  // REAL LIFE: if this fails, a missing or empty filter hides shops and the list looks broken.
  test('4. no source filter and an empty one show all three', async () => {
    const all = [`${tag} alone`, `${tag} flyer`, `${tag} poster`];
    expect(await names('')).toEqual(all);
    expect(await names('source=')).toEqual(all);
  });

  // REAL LIFE: if this fails, a mistyped filter silently shows nothing and head office thinks no shop came from there.
  test('5. a filter word that is not clean answers 400, and the word is matched in a safe way', async () => {
    const bad = await admin.get(`${BASE}?q=${tag}&source=Bad%20Word`);
    expect(bad.status).toBe(400);
    const sneaky = await admin.get(`${BASE}?q=${tag}&source=${encodeURIComponent("poster' OR '1'='1")}`);
    expect(sneaky.status).toBe(400);
  });

  // REAL LIFE: if this fails, the new filter opens the list to a visitor without the admin cookie.
  test('6. the list still refuses a visitor with no admin cookie', async () => {
    const res = await request(app).get(`${BASE}?source=poster`);
    expect(res.status).toBe(401);
  });
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Test 2 fails: the SQL filter line was removed or changed.
  Test 3 fails: the none branch is wrong.
  Test 5 fails: the filter word is not cleaned before it is used.
  Test 6 fails: the admin lock no longer covers the list.

---

## If you only read this part

- **Why This File Exists:**   Proves that head office sees where each shop joined from and can filter the list to one source, or to shops with none.   Real life: you open Shops in the admin, pick Poster, and expect only the shops the posters brought.
- **What It Solves:**   Real life: after a change to the list query, test 2 fails if Poster starts showing flyer shops.
- **How To Use:**   Run the command in PRACTICAL EXAMPLE.
