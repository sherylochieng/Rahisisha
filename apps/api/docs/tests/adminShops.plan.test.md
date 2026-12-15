# adminShops.plan.test.js

**FILE: apps/api/tests/adminShops.plan.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [tests/adminShops.plan.test.js](../../tests/adminShops.plan.test.js) : the code itself.
- [apps/api/docs/tests/adminShops.plan.test.md](adminShops.plan.test.md) : the guide for this file
- [apps/api/src/services/adminShops.service.js](../../src/services/adminShops.service.js) : changeShopPlan, the rule tested here
- [apps/api/src/controllers/adminShops.controller.js](../../src/controllers/adminShops.controller.js) : changeShopPlanHandler and the 409 same_plan answer
- [apps/api/src/routes/adminShops.routes.js](../../src/routes/adminShops.routes.js) : POST /:id/plan behind the admin guard
- [apps/api/src/services/adminAudit.service.js](../../src/services/adminAudit.service.js) : the shop.plan_changed receipt type and the plan snapshot key
- [apps/api/src/utils/planRules.js](../../src/utils/planRules.js) : isPlanKey, the list of real plan words
- [apps/api/tests/adminShops.routes.test.js](../../tests/adminShops.routes.test.js) : the existing admin doors test this one follows
- [apps/api/tests/plan.routes.test.js](../../tests/plan.routes.test.js) : proves the plan limits that test 10 flips

---

## WHY THIS FILE EXISTS

Proves that head office can move a shop to Duka, Biashara or Pro, that only a signed-in admin can do it, that a reason is always written, that every change leaves a receipt, and that the shop really feels the change (its limits move with the plan).
  Real life: a shop pays KES 499 by M-Pesa, you open the shop in the admin, pick Biashara, type the reason and save. These tests are that morning, run by a machine.

---

## WHY IMPORTANT

A plan change is the nearest thing to money in the admin. A bug can give a free Pro plan to a stranger, or leave a paying shop stuck on the small plan with no proof of what happened.

---

## DANGER

Never delete test 1, 2 or 8 to make a change pass: they are the proof that only a real admin can change plans and that nobody can sign a receipt in another person's name.
  Test 10 sets PLAN_LIMITS_ENFORCED for itself and puts it back in afterEach; if you remove that cleanup, the limit stays ON for other tests in the same run.

---

## WHAT IT SOLVES

Real life: proof that the plan word is checked, a reason is required, the neighbour shop is untouched, a double click does not write two receipts, and the owner's product limit follows the new plan.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: test (API, jest).

  Flow: Jest -> supertest (admin cookie) -> POST /v1/admin/shops/:id/plan -> requirePlatformAdmin -> controller -> changeShopPlan -> Postgres (tenants + audit_logs on one transaction).

  Layer: test (API, routes with a real database).
  It must never fetch private data or change anything.

---

## RULES

1. Every test has a REAL LIFE line. 2. Throw-away shops carry a unique tag. 3. The environment switch is restored after each test. 4. Receipts are read as head office, because shops cannot read the receipt book.

---

## WHY IT IS USED

Used by Run before every commit that touches adminShops.service.js, adminAudit.service.js or planRules.js.

---

## PRACTICAL EXAMPLE

npx jest tests/adminShops.plan.test.js  ->  10 passed

---

## DECISIONS

One file for service and route behaviour: the route test already exercises the service end to end, so a separate service test would repeat it. The existing adminShops tests stay untouched.

---

## WHERE USED

Run before every commit that touches adminShops.service.js, adminAudit.service.js or planRules.js.

---

## TRADEOFFS

Gain: the whole plan-change path is proven with the real login and the real database. Cost: about ten seconds, mostly signup and filling products in test 10.

---

## HOW TO USE

From apps/api: npx jest tests/adminShops.plan.test.js --runInBand (needs the test database running). To add a case, copy a test, give it a REAL LIFE line and keep one behaviour per test.

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: change the plan words to your own tiers and the product limit to a staff-count limit; the receipt checks stay the same.

  2. School fee tracker: head office moves a school between Free and Paid; test 10 becomes 'the school can add more pupils after the move'.

  Copy checklist: copy this file next to your other admin route tests, change BASE and the plan words, first test: npx jest tests/adminShops.plan.test.js. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

How to use this when a test fails: read the test name as a sentence, find its REAL LIFE line, and see who is affected.
  Test 1 or 2 fails: the plan door is open to the wrong people. Check that the route is declared after router.use(requirePlatformAdmin). Fix this first, today.
  Test 3 fails: the change or the receipt is broken. Look at changeShopPlan and at ALLOWED_SNAPSHOT_KEYS in adminAudit.service.js (the plan key must be there, or the receipt shows no plan).
  Test 4 fails: the same-plan check is missing. Test 5 fails: isPlanKey is too loose. Test 6 fails: cleanReason is not called.
  Test 8 fails: the service reads the admin or shop from the body. Fix that first.
  Test 10 fails: either the plan is not saved, or the plan card or product limit does not read tenants.plan.

---

## EXPLAINED PIECE BY PIECE

Helpers (tag, makeShop, planInDb, change, planReceipts), then ten tests: the door (1, 2), the change and its receipt (3), mistakes (4 to 7), who signs (8), the neighbour (9), and what the owner feels (10).

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { createPlatformAdmin, withAdminLock } from '../src/services/platformAdmin.service.js';
import { resetAdminLoginLimiter } from '../src/services/adminLoginLimiter.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { asShop } from './helpers/orderKit.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
dotenv.config();
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const BASE = '/v1/admin/shops';
const tag = `pc${crypto.randomBytes(4).toString('hex')}`;
const randomPhone = () => `07${String(crypto.randomInt(0, 100000000)).padStart(8, '0')}`;
```

WHAT THIS IS: the address of the admin shops area and a short unique tag, so this file's throw-away shops never clash with other test files running at the same time.

```js
let adminId;
let admin;
let shopA;
let shopB;
let owner;
```

WHAT THIS IS: the head-office admin (signed in once), and three throw-away shops: A is changed, B is the neighbour who must never be touched, C is a real signed-up shop used to prove the owner sees the new plan.

```js
async function makeShop(label) {
  const { rows } = await pool.query(
    'INSERT INTO tenants (name, slug) VALUES ($1, $2) RETURNING id',
    [`${tag} ${label}`, `${tag}-${label}`]
  );
  return rows[0].id;
}
```

WHAT THIS IS: make a bare shop straight in the database. New shops start on the Duka plan (starter).

```js
const planInDb = async (id) => (await pool.query('SELECT plan FROM tenants WHERE id = $1', [id])).rows[0].plan;
```

WHAT THIS IS: ask the database what plan a shop is on right now (the truth, not the answer of the route).

```js
const change = (id, body) => admin.post(`${BASE}/${id}/plan`).send(body);
```

WHAT THIS IS: the admin asks to change a shop's plan (the call this whole file is about).

```js
async function planReceipts(id) {
  return withAdminLock(pool, async (c) => {
    const { rows } = await c.query(
      "SELECT before, after, actor_admin_id FROM audit_logs WHERE tenant_id = $1 AND action = 'shop.plan_changed' ORDER BY created_at",
      [id]
    );
    return rows;
  });
}
```

WHAT THIS IS: how many "plan changed" receipts a shop has (read as head office, because the receipt book is closed to shops).

```js
beforeAll(async () => {
  resetAdminLoginLimiter();
  const phone = randomPhone();
  const password = `pw-${crypto.randomBytes(12).toString('hex')}`;
  const made = await createPlatformAdmin(pool, { phone, name: 'Plan Test Admin', password });
  adminId = made.id;
  admin = request.agent(app);
  const login = await admin.post('/v1/admin/auth/login').send({ phone, password });
  expect(login.status).toBe(200);
  shopA = await makeShop('a');
  shopB = await makeShop('b');
  owner = await signupTestShop('PlanByAdmin');
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
afterEach(() => {
  delete process.env.PLAN_LIMITS_ENFORCED;
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
afterAll(async () => {
  for (const id of [shopA, shopB]) await pool.query('DELETE FROM tenants WHERE id = $1', [id]);
  await withAdminLock(pool, (c) => c.query('DELETE FROM platform_admins WHERE id = $1', [adminId]));
  await pool.end();
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const SLOW = 60000;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('head office changes a shop plan (Week 31 Day 5, plans)', () => {
  // REAL LIFE: if this fails, anyone on the internet could give themselves the Pro plan for free.
  test('1. a visitor with no admin cookie is refused (401) and the plan does not change', async () => {
    const res = await request(app).post(`${BASE}/${shopA}/plan`).send({ plan: 'pro', reason: 'trying to sneak in' });
    expect(res.status).toBe(401);
    expect(await planInDb(shopA)).toBe('starter');
  });

  // REAL LIFE: if this fails, a shop owner's own login cookie (signed with the shop key) could open the admin door.
  test('2. a cookie signed with the shop secret instead of the admin key is refused', async () => {
    const forged = jwt.sign({ admin_id: adminId, typ: 'platform_admin' }, process.env.JWT_SECRET, { expiresIn: '1h' });
    const res = await request(app).post(`${BASE}/${shopA}/plan`).set('Cookie', `admin_token=${forged}`).send({ plan: 'pro', reason: 'forged cookie' });
    expect(res.status).toBe(401);
    expect(await planInDb(shopA)).toBe('starter');
  });

  // REAL LIFE: this is the whole feature. A shop paid for Biashara, head office records it, and the shop really is on Biashara with a receipt that says who, from, to and why.
  test('3. an admin moves a shop from Duka to Biashara and a receipt is written', async () => {
    const res = await change(shopA, { plan: 'growth', reason: 'Paid KES 499 by M-Pesa' });
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(shopA);
    expect(res.body.data.plan).toBe('growth');
    expect(await planInDb(shopA)).toBe('growth');

    const file = await admin.get(`${BASE}/${shopA}`);
    const receipt = file.body.data.receipts.find((r) => r.action === 'shop.plan_changed');
    expect(receipt).toBeTruthy();
    expect(receipt.before.plan).toBe('starter');
    expect(receipt.after.plan).toBe('growth');
    expect(receipt.after.reason).toBe('Paid KES 499 by M-Pesa');
    expect(receipt.adminName).toBe('Plan Test Admin');
  });

  // REAL LIFE: if this fails, a double click writes two receipts for one change and the history lies.
  test('4. moving a shop to the plan it is already on is refused (409) with no new receipt', async () => {
    const before = (await planReceipts(shopA)).length;
    const res = await change(shopA, { plan: 'growth', reason: 'second click by mistake' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('same_plan');
    expect((await planReceipts(shopA)).length).toBe(before);
  });

  // REAL LIFE: if this fails, a typo such as "platinum" or a wrong word could be saved and the shop would have no valid plan (or the database would crash).
  test('5. only the three real plan words are accepted; anything else is 400 and the plan is unchanged', async () => {
    for (const bad of ['platinum', '', 'Growth', 'PRO', ' pro', null, 5, undefined]) {
      const res = await change(shopA, { plan: bad, reason: 'trying a wrong plan word' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('validation');
    }
    const noField = await change(shopA, { reason: 'no plan word at all' });
    expect(noField.status).toBe(400);
    expect(await planInDb(shopA)).toBe('growth');
  });

  // REAL LIFE: if this fails, plans can be changed with no written reason, so nobody can later explain why a shop got a bigger plan.
  test('6. a missing or too short reason is refused (400) and the plan is unchanged', async () => {
    const none = await change(shopA, { plan: 'pro' });
    const short = await change(shopA, { plan: 'pro', reason: 'ok' });
    expect(none.status).toBe(400);
    expect(short.status).toBe(400);
    expect(await planInDb(shopA)).toBe('growth');
  });

  // REAL LIFE: if this fails, a wrong shop number gives a crash instead of a clear answer, or changes nothing without saying so.
  test('7. an unknown shop is 404 and a badly shaped id is 400', async () => {
    const unknown = await change(crypto.randomUUID(), { plan: 'pro', reason: 'no such shop exists' });
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('shop_not_found');
    const bad = await change('not-an-id', { plan: 'pro', reason: 'bad id shape here' });
    expect(bad.status).toBe(400);
  });

  // REAL LIFE: you cannot sign a receipt in someone else's name by writing their name on the form.
  test('8. a fake adminId or tenantId in the body is ignored; the receipt names the real admin', async () => {
    const res = await change(shopA, { plan: 'pro', reason: 'body cannot pick the admin', adminId: crypto.randomUUID(), tenantId: shopB });
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(shopA);
    expect(await planInDb(shopB)).toBe('starter');
    const rows = await planReceipts(shopA);
    expect(rows[rows.length - 1].actor_admin_id).toBe(adminId);
  });

  // REAL LIFE: the neighbour shop must never be touched by a change to another shop.
  test('9. changing one shop leaves the other shop on its own plan', async () => {
    expect(await planInDb(shopB)).toBe('starter');
    expect((await planReceipts(shopB)).length).toBe(0);
  });

  // REAL LIFE: this is why head office changes plans. A Duka shop that is full cannot add a product; after head office moves it to Biashara, it can, and its My plan screen shows the new plan.
  test('10. the owner sees the new plan and the product limit follows it', async () => {
    process.env.PLAN_LIMITS_ENFORCED = 'true';
    const plan = () => request(app).get('/v1/plan').set('Cookie', owner.cookie);
    const add = (name) => request(app).post('/v1/products').set('Cookie', owner.cookie).send({ name, priceCents: 100000 });

    // Fill the Duka shop to exactly its 10 products (signup already added a few samples).
    const used = (await plan()).body.data.usage.products.used;
    for (let i = 0; i < 10 - used; i += 1) {
      await asShop(owner.tenantId, 'INSERT INTO products (tenant_id, name, price_cents) VALUES ($1, $2, 1000)', [owner.tenantId, `Fill ${i}`]);
    }
    expect((await plan()).body.data.plan.key).toBe('starter');
    const blocked = await add('One too many');
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('plan_limit_reached');

    // Head office records the payment: Duka to Biashara.
    const moved = await change(owner.tenantId, { plan: 'growth', reason: 'Paid KES 499 by M-Pesa' });
    expect(moved.status).toBe(200);

    expect((await plan()).body.data.plan.key).toBe('growth');
    const allowed = await add('Now there is room');
    expect(allowed.status).toBe(201);
  }, SLOW);
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

How to use this when a test fails: read the test name as a sentence, find its REAL LIFE line, and see who is affected.
  Test 1 or 2 fails: the plan door is open to the wrong people. Check that the route is declared after router.use(requirePlatformAdmin). Fix this first, today.
  Test 3 fails: the change or the receipt is broken. Look at changeShopPlan and at ALLOWED_SNAPSHOT_KEYS in adminAudit.service.js (the plan key must be there, or the receipt shows no plan).
  Test 4 fails: the same-plan check is missing. Test 5 fails: isPlanKey is too loose. Test 6 fails: cleanReason is not called.
  Test 8 fails: the service reads the admin or shop from the body. Fix that first.
  Test 10 fails: either the plan is not saved, or the plan card or product limit does not read tenants.plan.

---

## If you only read this part

- **Why This File Exists:**   Proves that head office can move a shop to Duka, Biashara or Pro, that only a signed-in admin can do it, that a reason is always written, that every change leaves a receipt, and that the shop really feels the change (its limits move with the plan).   Real life: a shop pays KES 499 by M-Pesa, you open the shop in the admin, pick Biashara, type the reason and save. These tests are that morning, run by a machine.
- **What It Solves:**   Real life: proof that the plan word is checked, a reason is required, the neighbour shop is untouched, a double click does not write two receipts, and the owner's product limit follows the new plan.
- **How To Use:**   From apps/api: npx jest tests/adminShops.plan.test.js --runInBand (needs the test database running). To add a case, copy a test, give it a REAL LIFE line and keep one behaviour per test.
