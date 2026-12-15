# plan.service.js

**FILE: apps/api/src/services/plan.service.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/services/plan.service.js](../../../src/services/plan.service.js) : the code itself.
- [apps/api/docs/src/services/plan.service.md](plan.service.md) : the guide for this file
- [apps/api/src/utils/planRules.js](../../../src/utils/planRules.js) : the price list and limits this file asks
- [apps/api/src/controllers/plan.controller.js](../../../src/controllers/plan.controller.js) : calls readMyPlan for the My plan screen
- [apps/api/src/controllers/products.controller.js](../../../src/controllers/products.controller.js) : calls checkProductRoom before it saves a product
- [apps/api/tests/plan.routes.test.js](../../../tests/plan.routes.test.js) : proves it against a real Postgres, with two shops
- sql/SCHEMA.sql  .. tenants.plan and products (deleted_at) are what it reads

---

## WHY THIS FILE EXISTS

The price list (planRules) is pure and knows nothing about a particular shop. Someone has to look at THIS shop: which plan it is on and how many products it has. This file does that and nothing else.
  Real life: Amina opens My plan. This file finds her plan (Duka) and counts her products (7), then hands both to the price list to work out '7 of 10'.

---

## WHY IMPORTANT

It is the only place that decides whether a shop may add another product. A mistake here either blocks shops that have room (angry customers) or lets shops past their limit (lost income).

---

## DANGER

If it counted another shop's products, Amina would see someone else's numbers. It uses the shop number given and row-level security, so that cannot happen. If the switch were ON by accident during testing, shops with many products would suddenly be unable to add more (it is OFF unless the word is exactly 'true'). If soft-deleted products were counted, a shop that deleted items would still be blocked.

---

## WHAT IT SOLVES

Real life: a shop with 10 of 10 products taps Add product. With the switch ON the API answers 'You've added 10 of 10 products. Upgrade to Biashara to add up to 100.' With the switch OFF (testing) the product is simply saved.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: service.

  Flow: Website -> GET /v1/plan -> plan.controller -> [plan.service.readMyPlan] -> tenants + products (Postgres) -> planRules. Also POST /v1/products -> products.controller -> [plan.service.checkProductRoom].

  Layer: service (talks to the database, no HTTP words).

  It takes in: a database connection locked to one shop, and that shop's id. It gives out: plain objects.
  It must never write to the database and never read another shop.
  It must never fetch private data or change anything.

---

## RULES

1. Read-only: two SELECTs, no writes.

  2. Only the caller's own shop: id = $1 and tenant_id = $1, plus row-level security.

  3. Deleted products do not count.

  4. The product limit is applied only when PLAN_LIMITS_ENFORCED is exactly 'true'.

  5. 'Free while testing' stays on until BILLING_STARTED is exactly 'true'.

  6. An unknown plan word is treated as Duka.

---

## WHY IT IS USED

Used by controllers/plan.controller.js and controllers/products.controller.js.

---

## PRACTICAL EXAMPLE

const info = await readMyPlan(req.db, req.tenantId);
  // info.plan.name 'Duka', info.usage.products { limit: 10, used: 7, left: 3, reached: false }
  const room = await checkProductRoom(req.db, req.tenantId);
  if (!room.ok) return res.status(403).json({ ... room.message ... });

---

## DECISIONS

A switch in the environment versus a database setting: the environment, because turning limits on is a launch decision, not something a shop owner changes. Counting inside the same function versus a stored counter: counting, because 100 products is a tiny count and a stored counter can drift. Throw versus return {ok:false}: return, because a full shop is a normal event, not an error.

---

## WHERE USED

controllers/plan.controller.js and controllers/products.controller.js.

---

## TRADEOFFS

Gain: simple and always correct. Cost: one COUNT per Add product when the switch is ON; fine up to thousands of products per shop with the existing tenant index. Change when: a shop has hundreds of thousands of products (not a Rahisisha case).

---

## HOW TO USE

1. import { readMyPlan, checkProductRoom } from '../services/plan.service.js';

  2. const info = await readMyPlan(req.db, req.tenantId); res.json({ data: info, error: null });

  3. Before saving a product: const room = await checkProductRoom(req.db, req.tenantId); if (!room.ok) refuse with room.message.

  4. To switch limits on at launch: set the host variable PLAN_LIMITS_ENFORCED=true and redeploy.

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy this file, change countProducts to count staff or bookings this month, keep checkProductRoom's shape.

  2. School fee tracker: count pupils instead of products; the 'ok/limit/used/message' answer stays the same.

  Copy checklist: copy plan.service.js and plan.routes.test.js, rename the table and the kind, env PLAN_LIMITS_ENFORCED, first test: npx jest tests/plan.routes.test.js. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: every shop can add unlimited products. Cause: PLAN_LIMITS_ENFORCED is not 'true' (this is the testing setting). Fix: set it to true on the host and redeploy.

  Symptom: shops are blocked at 10 products during testing. Cause: the switch is ON. Fix: remove the variable or set it to anything else.

  Symptom: 'used' looks too high. Cause: products in draft or archived still count; only deleted ones do not. Fix: decide the rule in countProducts.

---

## EXPLAINED PIECE BY PIECE

limitsEnforced and billingStarted read the two switches. readPlanKey reads the shop's plan word. countProducts counts the products. card trims a plan for the screens. readMyPlan builds the whole My plan answer. checkProductRoom answers 'may this shop add one more?'.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { DEFAULT_PLAN, planFor, sixMonthKes, roomLeft, nextPlanKey, limitMessage, PLANS } from '../utils/planRules.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function limitsEnforced(env = process.env) {
  return env.PLAN_LIMITS_ENFORCED === 'true';
}
```

limitsEnforced(env) = true only when the switch PLAN_LIMITS_ENFORCED is exactly the word 'true'. It is OFF by default, so shops can keep adding products while you test. The switch is read on every call (not once at start-up) so a test can flip it. Real life: the turnstile at the gate is installed but switched off until opening day.

```js
export function billingStarted(env = process.env) {
  return env.BILLING_STARTED === 'true';
}
```

billingStarted(env) = true only when BILLING_STARTED is exactly 'true'. Until then the screens say "Free while testing". Real life: the sign that says "All free this month".

```js
async function readPlanKey(db, tenantId) {
  const { rows } = await db.query('SELECT plan FROM tenants WHERE id = $1', [tenantId]);
  return rows[0] ? rows[0].plan : DEFAULT_PLAN;
}
```

readPlanKey(db, tenantId) = the plan word saved on this shop (starter, growth or pro). A missing shop gives the default plan. tenants has no row-level security, so the WHERE id = $1 is the safeguard: it reads exactly the caller's own shop.

```js
async function countProducts(db, tenantId) {
  const { rows } = await db.query(
    'SELECT COUNT(*)::int AS n FROM products WHERE tenant_id = $1 AND deleted_at IS NULL',
    [tenantId]
  );
  return rows[0].n;
}
```

countProducts(db, tenantId) = how many products this shop keeps. Products that were deleted (soft delete) do not count. Row-level security already limits the rows to this shop; tenant_id = $1 repeats it on purpose (defence in depth). ::int turns Postgres's big number into a normal one.

```js
function card(key) {
  const p = planFor(key);
  return {
    key: p.key, name: p.name, monthlyKes: p.monthlyKes, sixMonthKes: sixMonthKes(p.key),
    limits: { ...p.limits }, features: { ...p.features },
    extraShopKes: p.extraShopKes, maxShopsWithExtras: p.maxShopsWithExtras,
  };
}
```

card(key) = the part of a plan the screens need (no internal fields).

```js
export async function readMyPlan(db, tenantId) {
  const key = planFor(await readPlanKey(db, tenantId)).key;
  const productsUsed = await countProducts(db, tenantId);
  const nextKey = nextPlanKey(key);
  return {
    plan: card(key),
    usage: {
      products: roomLeft(key, 'products', productsUsed),
      shops: roomLeft(key, 'shops', 1),
    },
    next: nextKey ? card(nextKey) : null,
    limitsEnforced: limitsEnforced(),
    freeWhileTesting: !billingStarted(),
  };
}
```

readMyPlan(db, tenantId) = everything the My plan screen needs, in one answer.   plan             the shop's own plan card.   usage.products   { limit, used, left, reached } for products.   usage.shops      the same for shops. Until the multi-shop screens exist every account runs exactly 1 shop, so used is 1.   next             the plan one step up (for the Upgrade card), or null on Pro.   limitsEnforced   true when the product limit is really being applied.   freeWhileTesting true until you switch billing on. It never returns another shop's data and never any secret. Real life: the screen at the top of the stairs that says "You are on Duka. 7 of 10 products. Next step: Biashara."

```js
export async function checkProductRoom(db, tenantId) {
  if (!limitsEnforced()) return { ok: true, enforced: false };
  const key = planFor(await readPlanKey(db, tenantId)).key;
  const used = await countProducts(db, tenantId);
  const room = roomLeft(key, 'products', used);
  if (!room.reached) return { ok: true, enforced: true };
  return { ok: false, enforced: true, limit: room.limit, used, message: limitMessage(key, 'products', used) };
}
```

checkProductRoom(db, tenantId) = may this shop add ONE more product right now?   Switch off (testing): { ok: true, enforced: false } without even counting.   Switch on and room left: { ok: true, enforced: true }.   Switch on and full: { ok: false, enforced: true, limit, used, message }. The caller (products.controller) refuses the new product with the message when ok is false. Real life: the doorman counts the people inside only when the "full house" sign is switched on.

```js
export { PLANS };
```

PLANS is re-exported so a caller that needs the whole table (the admin batch) does not reach into planRules by a second path.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: every shop can add unlimited products. Cause: PLAN_LIMITS_ENFORCED is not 'true' (this is the testing setting). Fix: set it to true on the host and redeploy.

  Symptom: shops are blocked at 10 products during testing. Cause: the switch is ON. Fix: remove the variable or set it to anything else.

  Symptom: 'used' looks too high. Cause: products in draft or archived still count; only deleted ones do not. Fix: decide the rule in countProducts.

---

## If you only read this part

- **Why This File Exists:**   The price list (planRules) is pure and knows nothing about a particular shop. Someone has to look at THIS shop: which plan it is on and how many products it has. This file does that and nothing else.   Real life: Amina opens My plan. This file finds her plan (Duka) and counts her products (7), then hands both to the price list to work out '7 of 10'.
- **What It Solves:**   Real life: a shop with 10 of 10 products taps Add product. With the switch ON the API answers 'You've added 10 of 10 products. Upgrade to Biashara to add up to 100.' With the switch OFF (testing) the product is simply saved.
- **How To Use:**   1. import { readMyPlan, checkProductRoom } from '../services/plan.service.js';   2. const info = await readMyPlan(req.db, req.tenantId); res.json({ data: info, error: null });   3. Before saving a product: const room = await checkProductRoom(req.db, req.tenantId); if (!room.ok) refuse with room.message.   4. To switch limits on at launch: set the host variable PLAN_LIMITS_ENFORCED=true and redeploy.

---

## UPDATE (Week 31 Day 5, yearly plan)

The plan card in the answer of `readMyPlan` (and so `GET /v1/plan`) now also has `yearlyKes` (for example 1990 for Duka), next to `monthlyKes` and `sixMonthKes`. One import and one field were added; nothing was removed. Test: [plan.routes.test.md](../../tests/plan.routes.test.md) test 2.
