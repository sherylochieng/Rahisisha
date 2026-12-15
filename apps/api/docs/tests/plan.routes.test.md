# plan.routes.test.js

**FILE: apps/api/tests/plan.routes.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [tests/plan.routes.test.js](../../tests/plan.routes.test.js) : the code itself.
- [apps/api/docs/tests/plan.routes.test.md](plan.routes.test.md) : the guide for this file
- [apps/api/src/routes/plan.routes.js](../../src/routes/plan.routes.js) : the address under test
- [apps/api/src/controllers/plan.controller.js](../../src/controllers/plan.controller.js) : the handler
- [apps/api/src/services/plan.service.js](../../src/services/plan.service.js) : reads the plan and counts products
- [apps/api/src/controllers/products.controller.js](../../src/controllers/products.controller.js) : refuses a product when the limit is reached
- [apps/api/tests/planRules.test.js](../../tests/planRules.test.js) : the pure rules, proven without a database
- [apps/api/tests/helpers/categoryKit.js](../../tests/helpers/categoryKit.js) : signupTestShop makes a throw-away shop
- [apps/api/tests/helpers/orderKit.js](../../tests/helpers/orderKit.js) : asShop runs SQL as one shop

---

## WHY THIS FILE EXISTS

planRules.test.js proves the rules alone. This file proves the wiring: a real login, a real database, real row-level security, and several shops at once. It is where 'Amina's limit never stops Wanjiru' is proven.

---

## WHY IMPORTANT

The product limit is a way to lock real customers out. It must be exact (10 of 10 is full, 9 is not), it must be off during testing, and it must never leak from one shop to another.

---

## DANGER

These tests change process.env; every test cleans up in afterEach so a left-over 'true' cannot lock the next test or, worse, hide a bug. They also run against a real database and create shops, so run them only on a test database (CI or your local one), never on Neon (they leave test shops behind).

---

## WHAT IT SOLVES

Real life: proof that during testing your demo shops are never blocked, at launch a full Duka shop gets the friendly sentence, an upgrade lifts it at once, and one full shop does not touch another.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: test (API, jest).

  Flow: Jest -> supertest -> app -> requireAuth -> withTenant -> plan.routes / products.controller -> plan.service -> Postgres (RLS on).

  Layer: test (API, real Postgres).
  It must never fetch private data or change anything.

---

## RULES

1. Always clean the environment switches after each test. 2. Use two shops where isolation matters. 3. Give each slow test 60 seconds. 4. Never run on the live database.

---

## WHY IT IS USED

Used by Run it on CI and locally before you merge anything that touches plans.

---

## PRACTICAL EXAMPLE

npx jest tests/plan.routes.test.js  ->  12 passed

---

## DECISIONS

Fill products by SQL (fast) versus through the API (slow): SQL for filling, the API for the one product being tested, so the real handler is proven. Separate shops per test versus one shared shop: separate for limit tests, so counts never depend on test order.

---

## WHERE USED

Run it on CI and locally before you merge anything that touches plans.

---

## TRADEOFFS

Gain: proves the real thing. Cost: a few seconds and a database. Change when: the multi-shop batch lands; add tests for shop counts then.

---

## HOW TO USE

From apps/api with a local test database: npx jest tests/plan.routes.test.js. To test a new limit kind, copy test 7 and change the kind.

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy and change the table (products to staff) and the limit sentence.

  2. School fee tracker: same with pupils.

  Copy checklist: copy plan.routes.test.js and the helpers it imports, set DATABASE_URL to a TEST database, first test: npx jest tests/plan.routes.test.js. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

How to use this when a test fails: read the test name as a sentence, find its REAL LIFE line, and see who is affected.
  Test 1 fails: the My plan address is open to strangers. Urgent.
  Test 2 fails: new shops see the wrong plan or usage on My plan.
  Test 3 fails: deleted products are counted, so owners are told they are full when they are not.
  Test 6 fails: the limit is applied during testing; real demo shops would be blocked. Check PLAN_LIMITS_ENFORCED handling.
  Test 7 or 8 fails: the limit is off by one or the message changed.
  Test 10 fails: a stray value switches limits on. Urgent: shops would be locked out.
  Test 11 fails: one shop's usage affects another. Urgent: isolation broken.

---

## EXPLAINED PIECE BY PIECE

Helpers: getPlan, addProduct, setPlan, usedNow, fillTo. Group one (1 to 5) tests GET /v1/plan. Group two (6 to 12) tests the product limit on POST /v1/products with the switch off, on, upgraded, mis-spelt, and across two shops.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { asShop } from './helpers/orderKit.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
dotenv.config();
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
let a;
let b;
beforeAll(async () => {
  a = await signupTestShop('PlanA');
  b = await signupTestShop('PlanB');
});
```

WHAT THIS IS: two throw-away shops, made once. A is the shop we fill with products; B is the neighbour who must never be affected.

```js
afterEach(() => {
  delete process.env.PLAN_LIMITS_ENFORCED;
  delete process.env.BILLING_STARTED;
});
```

WHAT THIS IS: put the switch back after every test, so one test cannot leave the limit ON for the next.

```js
const getPlan = (shop) => request(app).get('/v1/plan').set('Cookie', shop.cookie);
const addProduct = (shop, name = 'Test item') =>
  request(app).post('/v1/products').set('Cookie', shop.cookie).send({ name, priceCents: 100000 });
```

WHAT THIS IS: the shop's plan card and the product creator, as the shop's owner (cookie).

```js
const setPlan = (shop, plan) => pool.query('UPDATE tenants SET plan = $1 WHERE id = $2', [plan, shop.tenantId]);
```

WHAT THIS IS: put the shop on a plan directly (tenants has no row-level security; this is what the admin batch will do properly).

```js
const usedNow = async (shop) => (await getPlan(shop)).body.data.usage.products.used;
```

WHAT THIS IS: how many products the plan screen says this shop has right now. A new shop starts with a few SAMPLE products (signup adds them), so tests never assume 0: they ask first.

```js
async function fillTo(shop, target, prefix = 'Fill') {
  const have = await usedNow(shop);
  for (let i = 0; i < target - have; i += 1) {
    await asShop(shop.tenantId, 'INSERT INTO products (tenant_id, name, price_cents) VALUES ($1, $2, 1000)', [shop.tenantId, prefix + ' ' + i]);
  }
  expect(await usedNow(shop)).toBe(target);
}
```

WHAT THIS IS: add products straight into the shop (fast), with the shop lock on so row-level security is satisfied, until the plan screen counts exactly `target`.

```js
const SLOW = 60000;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('GET /v1/plan', () => {
  // REAL LIFE: a stranger without a login must not see any shop's plan.
  test('1. no login cookie is refused (401)', async () => {
    const res = await request(app).get('/v1/plan');
    expect(res.status).toBe(401);
  }, SLOW);

  // REAL LIFE: a brand new shop opens My plan and sees Duka, its few sample products out of 10, 1 of 1 shop, Biashara as the next step, and "free while testing".
  test('2. a new shop is on Duka with only its sample products used', async () => {
    const res = await getPlan(a);
    expect(res.status).toBe(200);
    expect(res.body.error).toBeNull();
    const d = res.body.data;
    expect(d.plan).toMatchObject({ key: 'starter', name: 'Duka', monthlyKes: 199, sixMonthKes: 995 });
    expect(d.usage.products.limit).toBe(10);
    expect(d.usage.products.used).toBeGreaterThanOrEqual(0);
    expect(d.usage.products.used).toBeLessThan(10);
    expect(d.usage.products.left).toBe(10 - d.usage.products.used);
    expect(d.usage.products.reached).toBe(false);
    expect(d.usage.shops).toEqual({ limit: 1, used: 1, left: 0, reached: true });
    expect(d.next).toMatchObject({ key: 'growth', name: 'Biashara', monthlyKes: 499 });
    expect(d.limitsEnforced).toBe(false);
    expect(d.freeWhileTesting).toBe(true);
  }, SLOW);

  // REAL LIFE: the usage bar must count real products and must NOT count ones the owner deleted.
  test('3. it counts the products and ignores deleted ones', async () => {
    const before = await usedNow(a);
    await fillTo(a, before + 3, 'Count');
    expect(await usedNow(a)).toBe(before + 3);
    await asShop(a.tenantId, "UPDATE products SET deleted_at = now() WHERE name = 'Count 0'");
    const d = (await getPlan(a)).body.data;
    expect(d.usage.products.used).toBe(before + 2);
    expect(d.usage.products.left).toBe(10 - (before + 2));
  }, SLOW);

  // REAL LIFE: Pro shows no product limit and no next plan, so the screen hides the Upgrade card.
  test('4. a Pro shop has no product limit and no next plan', async () => {
    await setPlan(b, 'pro');
    const d = (await getPlan(b)).body.data;
    expect(d.plan.name).toBe('Pro');
    expect(d.usage.products.limit).toBeNull();
    expect(d.usage.products.reached).toBe(false);
    expect(d.next).toBeNull();
    expect(d.plan.features.csvExport).toBe(true);
    await setPlan(b, 'starter');
  }, SLOW);

  // REAL LIFE: after you switch billing on, the screen must stop saying "free".
  test('5. billing switch changes freeWhileTesting', async () => {
    process.env.BILLING_STARTED = 'true';
    expect((await getPlan(a)).body.data.freeWhileTesting).toBe(false);
    process.env.BILLING_STARTED = 'yes';
    expect((await getPlan(a)).body.data.freeWhileTesting).toBe(true);
  }, SLOW);
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('the product limit on POST /v1/products', () => {
  // REAL LIFE: during testing nothing is blocked. Your demo shops can keep adding products even past 10.
  test('6. switch OFF (the testing setting): a Duka shop with 10 products can still add one', async () => {
    await fillTo(a, 10, 'Fill');
    const full = (await getPlan(a)).body.data.usage.products;
    expect(full.used).toBe(10);
    expect(full.reached).toBe(true);
    const res = await addProduct(a, 'Eleventh while testing');
    expect(res.status).toBe(201);
  }, SLOW);

  // REAL LIFE: at launch (switch ON) the 11th product is refused with the friendly sentence, and nothing is saved.
  test('7. switch ON: a full Duka shop is refused with the plan message', async () => {
    process.env.PLAN_LIMITS_ENFORCED = 'true';
    // a fresh shop gives an exact 10 of 10 case.
    const c = await signupTestShop('PlanFull');
    await fillTo(c, 10, 'Full');
    const res = await addProduct(c, 'Too many');
    expect(res.status).toBe(403);
    expect(res.body.data).toBeNull();
    expect(res.body.error).toMatchObject({
      code: 'plan_limit_reached', limit: 10, used: 10,
      message: "You've added 10 of 10 products. Upgrade to Biashara to add up to 100.",
    });
    const after = (await getPlan(c)).body.data.usage.products;
    expect(after.used).toBe(10);
  }, SLOW);

  // REAL LIFE: the limit is "at most 10", so a shop with 9 can add its 10th. Off-by-one would block one product too early.
  test('8. switch ON: a shop with 9 products can add its 10th, and then the 11th is refused', async () => {
    process.env.PLAN_LIMITS_ENFORCED = 'true';
    const c = await signupTestShop('PlanNine');
    await fillTo(c, 9, 'Nine');
    expect((await addProduct(c, 'Number ten')).status).toBe(201);
    expect((await addProduct(c, 'Number eleven')).status).toBe(403);
  }, SLOW);

  // REAL LIFE: upgrading must lift the limit at once: the same shop on Biashara can add its 11th product.
  test('9. switch ON: after an upgrade to Biashara the same shop can add more', async () => {
    process.env.PLAN_LIMITS_ENFORCED = 'true';
    const c = await signupTestShop('PlanUp');
    await fillTo(c, 10, 'Up');
    expect((await addProduct(c, 'Blocked')).status).toBe(403);
    await setPlan(c, 'growth');
    expect((await addProduct(c, 'Now allowed')).status).toBe(201);
  }, SLOW);

  // REAL LIFE: the switch must be exactly the word true. A stray value must not turn limits on and lock real shops out.
  test('10. only the exact word true switches the limit on', async () => {
    const c = await signupTestShop('PlanWord');
    await fillTo(c, 10, 'Word');
    for (const v of ['TRUE', '1', 'yes', ' true']) {
      process.env.PLAN_LIMITS_ENFORCED = v;
      expect((await addProduct(c, 'Word ' + v)).status).toBe(201);
    }
  }, SLOW);

  // REAL LIFE: isolation. Shop A being full must never stop shop B, and B's numbers are its own.
  test('11. one shop being full does not affect its neighbour', async () => {
    process.env.PLAN_LIMITS_ENFORCED = 'true';
    const full = await signupTestShop('PlanNeighbourFull');
    const empty = await signupTestShop('PlanNeighbourEmpty');
    const emptyBefore = await usedNow(empty);
    await fillTo(full, 10, 'Nb');
    expect((await addProduct(full, 'No room')).status).toBe(403);
    expect((await addProduct(empty, 'Room here')).status).toBe(201);
    expect(await usedNow(full)).toBe(10);
    expect(await usedNow(empty)).toBe(emptyBefore + 1);
  }, SLOW);

  // REAL LIFE: a refused product must not change anything else: a normal save still works (name saved) for a shop with room.
  test('12. switch ON: a shop with room saves the product normally', async () => {
    process.env.PLAN_LIMITS_ENFORCED = 'true';
    const c = await signupTestShop('PlanRoom');
    const res = await addProduct(c, 'Blue dress');
    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('Blue dress');
  }, SLOW);
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

How to use this when a test fails: read the test name as a sentence, find its REAL LIFE line, and see who is affected.
  Test 1 fails: the My plan address is open to strangers. Urgent.
  Test 2 fails: new shops see the wrong plan or usage on My plan.
  Test 3 fails: deleted products are counted, so owners are told they are full when they are not.
  Test 6 fails: the limit is applied during testing; real demo shops would be blocked. Check PLAN_LIMITS_ENFORCED handling.
  Test 7 or 8 fails: the limit is off by one or the message changed.
  Test 10 fails: a stray value switches limits on. Urgent: shops would be locked out.
  Test 11 fails: one shop's usage affects another. Urgent: isolation broken.

---

## If you only read this part

- **Why This File Exists:**   planRules.test.js proves the rules alone. This file proves the wiring: a real login, a real database, real row-level security, and several shops at once. It is where 'Amina's limit never stops Wanjiru' is proven.
- **What It Solves:**   Real life: proof that during testing your demo shops are never blocked, at launch a full Duka shop gets the friendly sentence, an upgrade lifts it at once, and one full shop does not touch another.
- **How To Use:**   From apps/api with a local test database: npx jest tests/plan.routes.test.js. To test a new limit kind, copy test 7 and change the kind.
