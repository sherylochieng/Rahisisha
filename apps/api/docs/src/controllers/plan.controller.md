# plan.controller.js

**FILE: apps/api/src/controllers/plan.controller.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/controllers/plan.controller.js](../../../src/controllers/plan.controller.js) : the code itself.
- [apps/api/docs/src/controllers/plan.controller.md](plan.controller.md) : the guide for this file
- [apps/api/src/services/plan.service.js](../../../src/services/plan.service.js) : does the work
- [apps/api/src/routes/plan.routes.js](../../../src/routes/plan.routes.js) : the address GET /v1/plan that calls this
- [apps/api/tests/plan.routes.test.js](../../../tests/plan.routes.test.js) : proves the answer over real HTTP
- apps/api/docs/api-reference.md : documents GET /v1/plan (guide written alongside the delivery)

---

## WHY THIS FILE EXISTS

A controller turns an HTTP request into a service call and the answer into an HTTP reply. This one is deliberately tiny: it asks plan.service and wraps the answer in the usual { data, error } envelope.

---

## WHY IMPORTANT

It is the line between the web and your rules. Keeping it thin means the rules can be tested without HTTP, and the HTTP can be tested without the rules.

---

## DANGER

If it took the shop id from the request body or address, one owner could read another shop's plan. It only uses req.tenantId, set by the login middleware.

---

## WHAT IT SOLVES

Real life: the My plan screen needs one call to show the plan, the usage bars and the upgrade card.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: controller.

  Flow: Owner phone -> website -> GET /v1/plan -> requireAuth -> withTenant -> routes -> [plan.controller] -> plan.service -> Postgres.

  Layer: controller.

  It takes in: req (with req.db and req.tenantId). It gives out: JSON 200.
  It must never read a shop id from the request.
  It must never fetch private data or change anything.

---

## RULES

1. The shop comes only from req.tenantId.

  2. The answer is { data, error: null }.

  3. No business rule lives here.

---

## WHY IT IS USED

Used by routes/plan.routes.js.

---

## PRACTICAL EXAMPLE

GET /v1/plan  ->  200 { data: { plan: { key: 'starter', name: 'Duka', ... }, usage: { products: { limit: 10, used: 7, left: 3, reached: false }, shops: {...} }, next: { name: 'Biashara', ... }, limitsEnforced: false, freeWhileTesting: true }, error: null }

---

## DECISIONS

A controller per feature versus one big file: one small file per feature, so each is easy to find.

---

## WHERE USED

routes/plan.routes.js.

---

## TRADEOFFS

Gain: very easy to read. Cost: one more file. Change when: never needed for such a small handler.

---

## HOW TO USE

1. import { getMyPlan } from '../controllers/plan.controller.js';

  2. router.get('/', asyncHandler(getMyPlan));

  3. Mount the router with requireAuth and withTenant.

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy and rename to getMySubscription; same three lines.

  2. School fee tracker: same, returns the school's plan.

  Copy checklist: copy plan.controller.js, plan.routes.js and the mount line in app.js, first test: the plan routes test. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: 401 Unauthorized. Cause: no login cookie. Fix: log in.
  Symptom: 500. Cause: the database query failed. Where: the server log. Fix: check the tenants table and products columns.

---

## EXPLAINED PIECE BY PIECE

getMyPlan calls readMyPlan with the caller's own connection and shop id, and sends the result.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { readMyPlan } from '../services/plan.service.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export async function getMyPlan(req, res) {
  const data = await readMyPlan(req.db, req.tenantId);
  return res.status(200).json({ data, error: null });
}
```

getMyPlan = GET /v1/plan. Answers the owner's My plan screen for THIS shop only.   req.db and req.tenantId come from the withTenant middleware, so the shop is the logged-in owner's own, never taken from the address or the body.   Success: 200 { data: { plan, usage, next, limitsEnforced, freeWhileTesting }, error: null }.   Unexpected problems are passed on by asyncHandler to the global error handler (a clean 500). Real life: the owner taps My plan; this is the clerk who reads the file card and hands it over.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: 401 Unauthorized. Cause: no login cookie. Fix: log in.
  Symptom: 500. Cause: the database query failed. Where: the server log. Fix: check the tenants table and products columns.

---

## If you only read this part

- **Why This File Exists:**   A controller turns an HTTP request into a service call and the answer into an HTTP reply. This one is deliberately tiny: it asks plan.service and wraps the answer in the usual { data, error } envelope.
- **What It Solves:**   Real life: the My plan screen needs one call to show the plan, the usage bars and the upgrade card.
- **How To Use:**   1. import { getMyPlan } from '../controllers/plan.controller.js';   2. router.get('/', asyncHandler(getMyPlan));   3. Mount the router with requireAuth and withTenant.
