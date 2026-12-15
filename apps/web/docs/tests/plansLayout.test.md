# plansLayout.test.mjs

**FILE: apps/web/tests/plansLayout.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [tests/plansLayout.test.mjs](../../tests/plansLayout.test.mjs) : the code itself.
- [apps/web/docs/tests/plansLayout.test.md](plansLayout.test.md) : the guide for this file
- [apps/web/src/components/owner/MyPlanView.js](../../src/components/owner/MyPlanView.js) : checked
- [apps/web/src/components/owner/UpgradeCard.js](../../src/components/owner/UpgradeCard.js) : checked (disabled button)
- [apps/web/src/components/shared/BillingSwitch.js](../../src/components/shared/BillingSwitch.js) : checked
- [apps/web/src/components/shared/PlanBox.js](../../src/components/shared/PlanBox.js) : checked
- [apps/web/src/components/site/sell/PlanBoxes.js](../../src/components/site/sell/PlanBoxes.js) : checked
- [apps/web/src/components/site/sell/PlansSection.js](../../src/components/site/sell/PlansSection.js) : checked
- [apps/web/src/app/(authed)/settings/plan/page.js](../../src/app/%28authed%29/settings/plan/page.js) : checked
- [apps/web/src/lib/sellContent.js](../../src/lib/sellContent.js) : the wording checked
- [apps/web/tests/plansView.test.mjs](../../tests/plansView.test.mjs) : the pure rules test

---

## WHY THIS FILE EXISTS

plansView.test.mjs proves the numbers. This file proves the pieces are connected: the Settings row opens a real page, the page loads GET /plan, the public section uses the boxes, the upgrade button cannot be pressed, and the public words are honest.

---

## WHY IMPORTANT

A page that is not linked, a section that forgot the boxes, or an enabled Upgrade button with no payment behind it would each be a real problem for a visitor or a shop owner.

---

## DANGER

These are text-wiring tests (they read the source files). They cannot see how the page looks, so you still check it in the browser. They catch the silent mistakes: a deleted line, a renamed file, a wrong address.

---

## WHAT IT SOLVES

Real life: someone tidies PlansSection and removes the banner; test 3 fails and says so before it is published.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: test (plain node --test).

  Flow: node --test -> readFileSync of each source file -> assert on the text.
  It must never fetch private data or change anything.

---

## RULES

1. Plain node:test. 2. A REAL LIFE comment per test. 3. Test the words that carry a promise (free while testing, Coming soon, stay visible).

---

## WHY IT IS USED

Used by npm test in apps/web.

---

## PRACTICAL EXAMPLE

node --test tests/plansLayout.test.mjs

---

## DECISIONS

Text-wiring tests or a full browser test: text tests run in a second and catch the common slips; the browser check is done by eye before commit.

---

## WHERE USED

npm test in apps/web.

---

## TRADEOFFS

Gain: fast and simple. Cost: they check text, not looks.

---

## HOW TO USE

cd apps/web; node --test tests/plansLayout.test.mjs

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: same two tests, with your own plans.

  2. School fee tracker: same, with pupils.

  Copy checklist: copy the test and adjust the file paths. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

How to use this when a test fails: read the test name, find its REAL LIFE line.
  Test 1 fails: Settings row or page missing. A dead link.
  Test 3 fails: the /sell section lost the banner or the boxes.
  Test 4 fails: the upgrade button is enabled or lost its honest words. Urgent.
  Test 6 fails: a page promises Unlimited products or says everything is simply free.

---

## EXPLAINED PIECE BY PIECE

A small helper reads a source file; seven tests assert on the text.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { settingsGroups } from '../src/lib/settingsView.js';
import * as S from '../src/lib/sellContent.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const src = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const exists = (p) => existsSync(new URL('../' + p, import.meta.url));
```

WHAT THIS IS: read one source file as text. Path is from apps/web.

```js
test('1. Settings, Plan and billing opens /settings/plan, which loads GET /plan', () => {
  const row = settingsGroups().flatMap((g) => g.rows).find((r) => r.key === 'plan');
  assert.equal(row.href, '/settings/plan');
  assert.ok(!row.soon);
  assert.ok(exists('src/app/(authed)/settings/plan/page.js') && exists('src/app/(authed)/settings/plan/loading.js'));
  const page = src('src/app/(authed)/settings/plan/page.js');
  assert.match(page, /serverGet\(PLAN_API_PATH\)/);
  assert.match(page, /PLAN_API_PATH = '\/plan'/);
  assert.match(page, /<MyPlanView data=\{data\}/);
});
```

REAL LIFE: the Plan and billing row on Settings used to say Coming soon; now it must open a real page that loads the shop's plan.

```js
test('2. My plan shows plan, products and shops bars, the note and the upgrade card', () => {
  const v = src('src/components/owner/MyPlanView.js');
  assert.match(v, /label="Products"/);
  assert.match(v, /label="Shops"/);
  assert.match(v, /Free while testing/);
  assert.match(v, /Your existing products stay visible to customers\./);
  assert.match(v, /Nothing is blocked while we test\./);
  assert.match(v, /<UpgradeCard nextKey=\{nextKey\}/);
  assert.match(v, /productLimitNotice\(/);
});

// REAL LIFE: the public page must lead with "all plans are free while we test", then the three boxes.
test('3. /sell plans section: banner, then the boxes, then what every plan includes', () => {
  const sec = src('src/components/site/sell/PlansSection.js');
  assert.match(sec, /import PlanBoxes from '\.\/PlanBoxes'/);
  assert.match(sec, /\{PLANS\.banner\}/);
  assert.match(sec, /<PlanBoxes \/>/);
  assert.ok(sec.indexOf('PLANS.banner') < sec.indexOf('<PlanBoxes'));
  assert.match(S.PLANS.banner, /free while we test/i);
  const boxes = src('src/components/site/sell/PlanBoxes.js');
  assert.match(boxes, /<BillingSwitch /);
  assert.match(boxes, /planCards\(billing\)/);
  assert.match(boxes, /PLANS\.cta\.href/);
});

// REAL LIFE: nothing can be bought yet. The upgrade button must be disabled and say so, never look like it works.
test('4. the upgrade button is disabled and honest', () => {
  const u = src('src/components/owner/UpgradeCard.js');
  assert.match(u, /<button type="button" disabled /);
  assert.match(u, /Upgrading opens soon/);
  assert.match(u, /Plans are free while we test/);
  assert.doesNotMatch(u, /onClick/);
});

// REAL LIFE: the switch must tell a screen reader which price list is on, and both choices must exist.
test('5. the billing switch has two choices and says which is pressed', () => {
  const b = src('src/components/shared/BillingSwitch.js');
  assert.match(b, /aria-pressed=\{on\}/);
  assert.match(b, /type="button"/);
  const w = src('src/lib/plansView.js');
  assert.match(w, /label: 'Monthly'/);
  assert.match(w, /label: '6 months, 1 free'/);
  const box = src('src/components/shared/PlanBox.js');
  assert.match(box, /Most popular/);
  assert.match(box, /Coming soon/);
});

// REAL LIFE: the old page said "Unlimited products" and "everything is free". Duka has 10 products, so that would now be a false promise.
test('6. public words: no Unlimited products for everyone, and the cost answer names the real start price', () => {
  const text = JSON.stringify({ PLANS: S.PLANS, FAQ: S.FAQ });
  assert.doesNotMatch(S.PLANS.includes.join(' '), /unlimited/i);
  assert.match(S.PLANS.title, /free/i);
  const cost = S.FAQ.items.find((f) => /cost/i.test(f.q));
  assert.match(cost.a, /KES 199/);
  assert.match(cost.a, /free/i);
  assert.doesNotMatch(text, /\bSTK\b/);
});

// REAL LIFE: the coming-next row stays honest after the boxes were added.
test('7. the Coming next row is still there and still says not live', () => {
  const sec = src('src/components/site/sell/PlansSection.js');
  assert.match(sec, /COMING_NEXT\.items\.map/);
  assert.match(S.COMING_NEXT.sub, /not live yet/i);
});
```

REAL LIFE: My plan must show the plan, both bars, the calm limit note and the reassurance, and the upgrade card.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

How to use this when a test fails: read the test name, find its REAL LIFE line.
  Test 1 fails: Settings row or page missing. A dead link.
  Test 3 fails: the /sell section lost the banner or the boxes.
  Test 4 fails: the upgrade button is enabled or lost its honest words. Urgent.
  Test 6 fails: a page promises Unlimited products or says everything is simply free.

---

## If you only read this part

- **Why This File Exists:**   plansView.test.mjs proves the numbers. This file proves the pieces are connected: the Settings row opens a real page, the page loads GET /plan, the public section uses the boxes, the upgrade button cannot be pressed, and the public words are honest.
- **What It Solves:**   Real life: someone tidies PlansSection and removes the banner; test 3 fails and says so before it is published.
- **How To Use:**   cd apps/web; node --test tests/plansLayout.test.mjs

---

## UPDATE (Week 31 Day 5, yearly plan)

Test 5 also checks that the third switch label `Yearly, 2 free` exists. If it fails, the yearly choice was removed from `BILLING_CHOICES`.

---

## UPDATE (Week 31 Day 5, DRY: one shared look)

Test 5 now looks for the Coming soon tag in the shared `PlanFeatureList.js` (and that PlanBox uses it). New **test 8** checks the plan screens use the shared list and the theme recipes (`THEME.notice`, `outlineButton`, `ctaButton`, `ctaButtonOff`) and that nobody hand-writes the Coming soon pill again. If test 8 fails, someone copied styling instead of reusing it: replace the copy with the shared piece. The file now has 8 tests.
