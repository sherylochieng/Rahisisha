# planRules.js

**FILE: apps/api/src/utils/planRules.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/utils/planRules.js](../../../src/utils/planRules.js) : the code itself.
- [apps/api/docs/src/utils/planRules.md](planRules.md) : the guide for this file
- [apps/api/src/services/plan.service.js](../../../src/services/plan.service.js) : reads a shop and asks this file what its plan allows
- [apps/api/src/controllers/products.controller.js](../../../src/controllers/products.controller.js) : refuses a new product when the product limit is reached (switch off during testing)
- [apps/api/tests/planRules.test.js](../../../tests/planRules.test.js) : proves every rule in this file
- apps/web/src/lib/plans.js : the website copy of the same table (kept equal by a test, added in the website batch) (guide written alongside the delivery)
- sql/SCHEMA.sql  .. tenants.plan CHECK (starter, growth, pro): the same three words

---

## WHY THIS FILE EXISTS

Rahisisha will have three plans (Duka, Biashara, Pro) with different prices, product limits, shop limits and features. This file is the one printed price list. Every part of the app asks this list instead of remembering numbers of its own.
  Real life: you decide Duka should allow 10 products. You change one number here and the API, the screens and the tests all follow.

---

## WHY IMPORTANT

Prices and limits are business decisions that will change as you learn from real shop owners. If they were written in five places, one would be forgotten and a shop would see one price on the seller page and another on the My plan screen.

---

## DANGER

If a limit is wrong here, shops are told the wrong thing or blocked too early. If limitFor quietly returned 'no limit' for a misspelt word, every limit would switch off without anyone noticing (so it throws). If an unknown plan word became Pro, a shop with a damaged value would get paid features for free (so it becomes Duka).

---

## WHAT IT SOLVES

Real life: a Duka shop owner adds an 11th product. The app counts 10 of 10, reads this file, and says 'Upgrade to Biashara to add up to 100' using words that come from here.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: util (pure helper).

  Flow: Owner phone -> website -> GET /v1/plan or POST /v1/products -> controller -> plan.service -> [planRules] (pure rules) .. and plan.service reads tenants.plan and the product count from Postgres.

  Layer: util (pure, no database, no network).

  It takes in: a plan word and a count. It gives out: numbers, yes or no, and one sentence.
  It must never touch the database or read process.env.
  It must never fetch private data or change anything.

---

## RULES

1. The three plan words are exactly the words in the database CHECK: starter, growth, pro.

  2. An unknown or missing plan word is treated as Duka (the smallest), never as a bigger plan.

  3. null means 'no limit'. A number means 'at most this many'.

  4. Asking for a limit kind that does not exist throws, so a typo can never switch a limit off.

  5. A count that is not a whole number counts as 0.

  6. Prices are whole shillings; six months costs 5 months.

---

## WHY IT IS USED

Used by services/plan.service.js; (website batch) the My plan screen and the seller page plans section through the website copy.

---

## PRACTICAL EXAMPLE

planFor('growth').name // 'Biashara'
  roomLeft('starter', 'products', 7) // { limit: 10, used: 7, left: 3, reached: false }
  roomLeft('pro', 'products', 5000) // { limit: null, used: 5000, left: null, reached: false }
  limitMessage('starter', 'products', 10) // "You've added 10 of 10 products. Upgrade to Biashara to add up to 100."
  sixMonthKes('growth') // 2495

---

## DECISIONS

One table versus separate constants: one table, so a plan is read as a whole card. Reading the limits from the database (a plans table) versus code: code, because the numbers change rarely, need review, and a database table would need a migration and an admin screen for no benefit yet. null versus a huge number for 'no limit': null, because a huge number can be reached and null cannot.

---

## WHERE USED

services/plan.service.js; (website batch) the My plan screen and the seller page plans section through the website copy.

---

## TRADEOFFS

Gain: one place to change a price. Cost: a change needs a deploy. Change when: you want to change prices without a deploy, then move PLANS into a table and keep these functions as the readers.

---

## HOW TO USE

1. import { planFor, roomLeft, hasFeature, limitMessage } from '../utils/planRules.js';

  2. const room = roomLeft(shop.plan, 'products', productCount);

  3. if (room.reached) show limitMessage(shop.plan, 'products', productCount);

  4. if (hasFeature(shop.plan, 'csvExport')) show the Export button.
  Copyable example for a booking app: roomLeft(salon.plan, 'staff', staffCount).

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: rename the plans (Chair, Salon, Chain), change limits.products to limits.staff and limits.bookings. Copy this file and its test.

  2. School fee tracker: plans by number of pupils (50, 200, unlimited). Change the limit kinds and the plan table; keep every function.

  Copy checklist: copy planRules.js and planRules.test.js, change the table and the words in limitMessage, first test: npx jest tests/planRules.test.js. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: a shop sees the wrong limit. Cause: the number in PLANS is wrong, or the shop's tenants.plan is not what you think. Where: PLANS above, and SELECT plan FROM tenants WHERE id = '...'. Fix: correct the table or the shop's plan.

  Symptom: 'Unknown limit kind' error. Cause: a caller misspelt the kind (products, shops, helpers). Fix: use one of those three.

  Symptom: a shop is treated as Duka although it should be Pro. Cause: its plan word is not exactly 'pro'. Fix: check spelling in the database.

---

## EXPLAINED PIECE BY PIECE

PLAN_KEYS and DEFAULT_PLAN are the words. PLANS is the price list. isPlanKey is the doorman. planFor reads a card. sixMonthKes works out six months. limitFor reads a limit. roomLeft is the fuel gauge. hasFeature is the yes or no switch. nextPlanKey points one step up. limitMessage writes the friendly note.

PLAN_KEYS = the three plan words the database allows. They are the same words as the CHECK on tenants.plan (starter, growth, pro).
The words stay as they are in the database; only the names shop owners see are different (Duka, Biashara, Pro).

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const PLAN_KEYS = Object.freeze(['starter', 'growth', 'pro']);
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const DEFAULT_PLAN = 'starter';
```

DEFAULT_PLAN = the plan a shop is on when nothing else is known (also the database default for a new shop).

```js
export const SIX_MONTH_PAID_MONTHS = 5;
```

SIX_MONTH_PAID_MONTHS = how many months you pay for when you pay for six at once. 5 means "pay 5, get the 6th month free". Real life: Biashara is 499 a month, so six months together is 499 x 5 = 2,495.

```js
export const PLANS = Object.freeze({
  starter: Object.freeze({
    key: 'starter', name: 'Duka', monthlyKes: 199,
    limits: Object.freeze({ products: 10, shops: 1, helpers: 0 }),
    extraShopKes: null, maxShopsWithExtras: 1,
    features: Object.freeze({ autoMpesa: false, ownLogo: false, csvExport: false, hidePoweredBy: false, prioritySupport: false }),
  }),
  growth: Object.freeze({
    key: 'growth', name: 'Biashara', monthlyKes: 499,
    limits: Object.freeze({ products: 100, shops: 2, helpers: 0 }),
    extraShopKes: 250, maxShopsWithExtras: 5,
    features: Object.freeze({ autoMpesa: true, ownLogo: true, csvExport: false, hidePoweredBy: false, prioritySupport: false }),
  }),
  pro: Object.freeze({
    key: 'pro', name: 'Pro', monthlyKes: 1499,
    limits: Object.freeze({ products: null, shops: 5, helpers: 3 }),
    extraShopKes: 200, maxShopsWithExtras: 10,
    features: Object.freeze({ autoMpesa: true, ownLogo: true, csvExport: true, hidePoweredBy: true, prioritySupport: true }),
  }),
});
```

PLANS = the one table that says what each plan costs and allows. Every other file asks this table, so a price or a limit is changed in ONE place.   monthlyKes         the price in whole shillings for one month.   limits.products    how many products a shop may keep (null = no limit).   limits.shops       how many shops one account may run (the multi-shop screens are built later; the number is already decided).   limits.helpers     how many helper logins (null = no limit; 0 = none). Built later.   extraShopKes       the price of one shop beyond the included ones (null = not allowed, upgrade instead).   maxShopsWithExtras the most shops an account can have even when paying for extras.   features           yes or no switches for the things a plan unlocks. Real life: the printed price list on the shop wall. The cashier does not remember prices; they read the list.

```js
export function isPlanKey(key) {
  return typeof key === 'string' && PLAN_KEYS.includes(key);
}
```

isPlanKey(key) = true only for the three real plan words. Real life: the doorman checks the name on the list; "admin" or a missing name is not on it. It uses the list (not PLANS[key]) so odd words like "__proto__" or "constructor" can never slip through.

```js
export function planFor(key) {
  return PLANS[isPlanKey(key) ? key : DEFAULT_PLAN];
}
```

planFor(key) = the plan card for that word. An unknown or missing word gives the default plan, so a strange value in the database can never crash a page. Real life: a shop with a blank plan is treated as Duka, the smallest plan, never as Pro.

```js
export function sixMonthKes(key) {
  return planFor(key).monthlyKes * SIX_MONTH_PAID_MONTHS;
}
```

sixMonthKes(key) = the price of six months paid together (one month free). Real life: Pro is 1,499 a month, so six months together is 7,495.

```js
export function limitFor(key, kind) {
  const limits = planFor(key).limits;
  if (!Object.prototype.hasOwnProperty.call(limits, kind)) throw new Error('Unknown limit kind: ' + String(kind));
  return limits[kind];
}
```

limitFor(key, kind) = the limit for 'products', 'shops' or 'helpers'. null means "no limit". An unknown kind THROWS on purpose: a misspelt kind that quietly returned "no limit" would switch every limit off without anyone noticing. Real life: asking the price list for a line that is not printed on it is a mistake to shout about, not to guess.

```js
export function roomLeft(key, kind, used) {
  const limit = limitFor(key, kind);
  const n = Number.isInteger(used) && used >= 0 ? used : 0;
  if (limit === null) return { limit: null, used: n, left: null, reached: false };
  return { limit, used: n, left: Math.max(0, limit - n), reached: n >= limit };
}
```

roomLeft(key, kind, used) = how full this shop is for one kind of limit.   used = how many the shop has now (a whole number; anything else counts as 0).   Returns { limit, used, left, reached }. For "no limit": limit null, left null, reached false. Real life: the fuel gauge. "7 of 10 products, 3 left, not full yet".

```js
export function hasFeature(key, feature) {
  return planFor(key).features[feature] === true;
}
```

hasFeature(key, feature) = true when the plan unlocks that feature. An unknown feature is false (closed by default). Real life: the door only opens when the list says "yes" for this plan.

```js
export function nextPlanKey(key) {
  const index = PLAN_KEYS.indexOf(planFor(key).key);
  return index + 1 < PLAN_KEYS.length ? PLAN_KEYS[index + 1] : null;
}
```

nextPlanKey(key) = the plan one step up, or null when the shop is already on the top plan. Real life: the "Upgrade to ..." button always points one step up: Duka to Biashara, Biashara to Pro.

```js
export function limitMessage(key, kind, used) {
  const limit = limitFor(key, kind);
  const n = Number.isInteger(used) && used >= 0 ? used : 0;
  const head = "You've added " + n + ' of ' + limit + ' ' + kind + '.';
  const nextKey = nextPlanKey(key);
  if (!nextKey) return head + ' You have reached the limit for your plan.';
  const next = PLANS[nextKey];
  const nextLimit = next.limits[kind];
  const tail = nextLimit === null ? 'as many as you like' : 'up to ' + nextLimit;
  return head + ' Upgrade to ' + next.name + ' to add ' + tail + '.';
}
```

limitMessage(key, kind, used) = the sentence shown when a shop reaches a limit.   For products on Duka with 10 products: "You've added 10 of 10 products. Upgrade to Biashara to add up to 100."   When the next plan has no limit: "... Upgrade to Pro to add as many as you like."   When there is no next plan: "... You have reached the limit for your plan." One function means the API, the screens and the tests all say the same words. Real life: the friendly note at the till, not a shout.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a shop sees the wrong limit. Cause: the number in PLANS is wrong, or the shop's tenants.plan is not what you think. Where: PLANS above, and SELECT plan FROM tenants WHERE id = '...'. Fix: correct the table or the shop's plan.

  Symptom: 'Unknown limit kind' error. Cause: a caller misspelt the kind (products, shops, helpers). Fix: use one of those three.

  Symptom: a shop is treated as Duka although it should be Pro. Cause: its plan word is not exactly 'pro'. Fix: check spelling in the database.

---

## If you only read this part

- **Why This File Exists:**   Rahisisha will have three plans (Duka, Biashara, Pro) with different prices, product limits, shop limits and features. This file is the one printed price list. Every part of the app asks this list instead of remembering numbers of its own.   Real life: you decide Duka should allow 10 products. You change one number here and the API, the screens and the tests all follow.
- **What It Solves:**   Real life: a Duka shop owner adds an 11th product. The app counts 10 of 10, reads this file, and says 'Upgrade to Biashara to add up to 100' using words that come from here.
- **How To Use:**   1. import { planFor, roomLeft, hasFeature, limitMessage } from '../utils/planRules.js';   2. const room = roomLeft(shop.plan, 'products', productCount);   3. if (room.reached) show limitMessage(shop.plan, 'products', productCount);   4. if (hasFeature(shop.plan, 'csvExport')) show the Export button.   Copyable example for a booking app: roomLeft(salon.plan, 'staff', staffCount).

---

## UPDATE (Week 31 Day 5, yearly plan)

Added `YEARLY_PAID_MONTHS = 10` and `yearlyKes(key)`: pay for 10 months, get 12 (2 months free). Duka 1,990, Biashara 4,990, Pro 14,990. The rule stays "1 free month for every 6 months", so a year is exactly two six-month payments (test 16). Nothing existing changed. The website copy is in [plansView.md](../../../../web/docs/src/lib/plansView.md); its test proves both sides agree. To change the deal later, change `YEARLY_PAID_MONTHS` here and in `plansView.js`, then run both test files.
