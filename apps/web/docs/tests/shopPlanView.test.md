# shopPlanView.test.mjs

**FILE: apps/web/tests/shopPlanView.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [tests/shopPlanView.test.mjs](../../tests/shopPlanView.test.mjs) : the code itself.
- [apps/web/docs/tests/shopPlanView.test.md](shopPlanView.test.md) : the guide for this file
- [apps/web/src/lib/shopPlanView.js](../../src/lib/shopPlanView.js) : the file under test
- [apps/web/src/lib/admin/adminReceipts.js](../../src/lib/admin/adminReceipts.js) : receiptTitle and receiptDetail, also tested here
- [apps/api/src/services/adminAudit.service.js](../../../api/src/services/adminAudit.service.js) : the receipt word that must match
- [apps/api/src/utils/planRules.js](../../../api/src/utils/planRules.js) : the plan words that must match
- [apps/web/tests/reasonRules.test.mjs](../../tests/reasonRules.test.mjs) : the reason rule this builds on

---

## WHY THIS FILE EXISTS

Proves the pure rules behind the Plan box: the receipt word equals the API's, the three choices, the form check, the receipt wording and the Last change line.

---

## WHY IMPORTANT

These words and checks are what head office reads and trusts when it changes a paying shop's plan.

---

## DANGER

Test 1 is the only thing tying the website's receipt word to the API's. Never edit it to pass.

---

## WHAT IT SOLVES

Real life: proof that you can only pick a real, different plan with a real reason, and that receipts read 'Duka to Biashara'.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: test (plain node --test).

  Flow: node --test -> import the lib file (and read source text) -> assert. No browser, no network.
  It must never fetch private data or change anything.

---

## RULES

1. One behaviour per test. 2. Every test has a REAL LIFE line. 3. No network.

---

## WHY IT IS USED

Used by Run with `npm test` in apps/web before every commit that touches the admin plan screens.

---

## PRACTICAL EXAMPLE

node --test tests/shopPlanView.test.mjs  ->  7 pass

---

## DECISIONS

Plain node:test like the other web tests, so the whole suite runs with one command.

---

## WHERE USED

Run with `npm test` in apps/web before every commit that touches the admin plan screens.

---

## TRADEOFFS

Gain: fast and exact. Cost: wiring tests read source text, so renaming something on purpose means updating the test.

---

## HOW TO USE

From apps/web: node --test tests/shopPlanView.test.mjs

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: swap the plan words and names.

  2. School fee tracker: same, with your tiers.

  Copy checklist: copy shopPlanView.js and this test, point the imports at your own price list and API constants, run it. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

How to use this when a test fails: read the test name as a sentence, find its REAL LIFE line.
  Test 1 fails: the API receipt word or PLAN_CHANGED_ACTION changed; make them equal.
  Test 2 fails: a plan name or price changed in plansView.js (then update this test on purpose) or the choices are no longer drawn from it.
  Tests 3 and 4 fail: the form check changed. Tests 5, 6 and 7 fail: receipt wording changed.

---

## EXPLAINED PIECE BY PIECE

Seven tests: receipt word, choices, form check twice, wording, last change, receipts list.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN_AUDIT_ACTIONS } from '../../api/src/services/adminAudit.service.js';
import { PLAN_KEYS } from '../../api/src/utils/planRules.js';
import {
  PLAN_CHANGED_ACTION, PLAN_CHOICES, planName, checkPlanForm, planChangeText, lastPlanChange,
} from '../src/lib/shopPlanView.js';
import { receiptTitle, receiptDetail } from '../src/lib/admin/adminReceipts.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const GOOD = 'Paid KES 499 by M-Pesa';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
test('1. the receipt word equals the API receipt word', () => {
  assert.equal(PLAN_CHANGED_ACTION, ADMIN_AUDIT_ACTIONS.SHOP_PLAN_CHANGED);
});
```

REAL LIFE: if the receipt word differs from the API's, plan changes show their raw code and the Last change line never appears.

```js
test('2. the choices are the three real plans with their names and monthly prices', () => {
  assert.deepEqual(PLAN_CHOICES.map((c) => c.key), PLAN_KEYS);
  assert.deepEqual(PLAN_CHOICES.map((c) => c.name), ['Duka', 'Biashara', 'Pro']);
  assert.deepEqual(PLAN_CHOICES.map((c) => c.price), ['KES 199', 'KES 499', 'KES 1,499']);
  assert.equal(planName('growth'), 'Biashara');
});
```

REAL LIFE: the admin picks from exactly the three real plans, in order, with the names and prices you decided.

```js
test('3. the form check refuses no plan, a wrong word and the same plan', () => {
  assert.equal(checkPlanForm({ currentKey: 'starter', chosenKey: '', reason: GOOD }), 'Choose a plan.');
  assert.equal(checkPlanForm({ currentKey: 'starter', chosenKey: 'platinum', reason: GOOD }), 'Choose a plan.');
  assert.match(checkPlanForm({ currentKey: 'growth', chosenKey: 'growth', reason: GOOD }), /already on that plan/);
  assert.equal(checkPlanForm(), 'Choose a plan.');
});
```

REAL LIFE: no plan picked, or the same plan as today, must be stopped on the screen before anything is sent.

```js
test('4. the form check uses the shared reason rule', () => {
  assert.equal(checkPlanForm({ currentKey: 'starter', chosenKey: 'growth', reason: GOOD }), '');
  assert.match(checkPlanForm({ currentKey: 'starter', chosenKey: 'growth', reason: 'ok' }), /at least 5 characters/);
  assert.match(checkPlanForm({ currentKey: 'starter', chosenKey: 'growth' }), /at least 5 characters/);
});
```

REAL LIFE: a different plan with a real reason may be saved; a missing or short reason may not.

```js
test('5. the plan change sentence, and silence for anything else', () => {
  const ok = { action: 'shop.plan_changed', before: { plan: 'starter' }, after: { plan: 'growth', reason: GOOD } };
  assert.equal(planChangeText(ok), 'Duka to Biashara');
  assert.equal(planChangeText({ action: 'shop.verified', before: null, after: null }), '');
  // Another kind of receipt that happens to carry plan words must stay silent: only plan changes get the sentence.
  assert.equal(planChangeText({ action: 'shop.verified', before: { plan: 'starter' }, after: { plan: 'growth' } }), '');
  assert.equal(planChangeText({ action: 'shop.plan_changed', before: null, after: { plan: 'pro' } }), '');
  assert.equal(planChangeText(null), '');
});
```

REAL LIFE: receipts must read "Duka to Biashara", and other receipts or damaged ones must stay quiet (never "undefined").

```js
test('6. the last plan change is the newest plan receipt, or null', () => {
  const newest = { action: 'shop.plan_changed', before: { plan: 'growth' }, after: { plan: 'pro' }, adminName: 'Sheryl', createdAt: '2026-12-15T10:00:00Z' };
  const older = { action: 'shop.plan_changed', before: { plan: 'starter' }, after: { plan: 'growth' }, adminName: 'Sheryl', createdAt: '2026-12-01T10:00:00Z' };
  const other = { action: 'shop.verified', before: null, after: null, adminName: 'Sheryl', createdAt: '2026-12-16T10:00:00Z' };
  assert.deepEqual(lastPlanChange([other, newest, older]), { text: 'Biashara to Pro', by: 'Sheryl', at: '2026-12-15T10:00:00Z' });
  assert.equal(lastPlanChange([other]), null);
  assert.equal(lastPlanChange([]), null);
  assert.equal(lastPlanChange(undefined), null);
});
```

REAL LIFE: the shop page says who changed the plan last and how; no change yet means no line.

```js
test('7. the receipts list shows the title and the from-to line', () => {
  assert.equal(receiptTitle('shop.plan_changed'), 'Plan changed');
  assert.equal(receiptDetail({ action: 'shop.plan_changed', before: { plan: 'starter' }, after: { plan: 'pro' } }), 'Duka to Pro');
  assert.equal(receiptDetail({ action: 'shop.suspended', before: null, after: null }), '');
});
```

REAL LIFE: the receipts list must call it "Plan changed" and show the from-to line.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

How to use this when a test fails: read the test name as a sentence, find its REAL LIFE line.
  Test 1 fails: the API receipt word or PLAN_CHANGED_ACTION changed; make them equal.
  Test 2 fails: a plan name or price changed in plansView.js (then update this test on purpose) or the choices are no longer drawn from it.
  Tests 3 and 4 fail: the form check changed. Tests 5, 6 and 7 fail: receipt wording changed.

---

## If you only read this part

- **Why This File Exists:**   Proves the pure rules behind the Plan box: the receipt word equals the API's, the three choices, the form check, the receipt wording and the Last change line.
- **What It Solves:**   Real life: proof that you can only pick a real, different plan with a real reason, and that receipts read 'Duka to Biashara'.
- **How To Use:**   From apps/web: node --test tests/shopPlanView.test.mjs
