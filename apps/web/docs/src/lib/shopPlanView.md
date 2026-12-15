# shopPlanView.js

**FILE: apps/web/src/lib/shopPlanView.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/lib/shopPlanView.js](../../../src/lib/shopPlanView.js) : the code itself.
- [apps/web/docs/src/lib/shopPlanView.md](shopPlanView.md) : the guide for this file
- [apps/web/src/components/admin/ShopPlanBox.js](../../../src/components/admin/ShopPlanBox.js) : the box that uses these rules
- [apps/web/src/lib/plansView.js](../../../src/lib/plansView.js) : the one price list the choices are drawn from
- [apps/web/src/lib/admin/reasonRules.js](../../../src/lib/admin/reasonRules.js) : the shared reason rule
- [apps/web/src/lib/admin/adminReceipts.js](../../../src/lib/admin/adminReceipts.js) : calls planChangeText so receipts say "Duka to Biashara"
- [apps/api/src/services/adminShops.service.js](../../../../api/src/services/adminShops.service.js) : changeShopPlan, the API twin that has the final say
- [apps/web/tests/shopPlanView.test.mjs](../../../tests/shopPlanView.test.mjs) : proves each rule

---

## WHY THIS FILE EXISTS

The Plan box needs three small decisions: which choices to show, whether the form is ready to send, and how to word a plan-change receipt. They are pure rules, so they live here and the component stays a thin shell.

---

## WHY IMPORTANT

A wrong word here (a wrong plan name, a missing check) is shown to head office, who then makes money-related decisions from it.

---

## DANGER

PLAN_CHANGED_ACTION must equal the API's receipt word, or plan changes show their raw code and the Last change line never appears. The plan names and prices come only from plansView.js: never type a price here.

---

## WHAT IT SOLVES

Real life: you pick Biashara, type "Paid KES 499 by M-Pesa", and the box lets you save. Pick the same plan as today, and it says so before sending. Later the receipts read "Duka to Biashara".

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: lib (pure data or rules).

  Flow: ShopPlanBox / ReceiptsList -> shopPlanView (choices, checkPlanForm, planChangeText, lastPlanChange) -> plansView (names, prices) and reasonRules.

  Layer: lib (pure, no React, no network).
  It must never fetch private data or change anything.

---

## RULES

1. Pure functions only. 2. Names and prices come from plansView.js. 3. The API repeats every check: this file only makes the screen friendly. 4. Never print 'undefined': damaged receipts give ''.

---

## WHY IT IS USED

Used by ShopPlanBox.js and adminReceipts.js.

---

## PRACTICAL EXAMPLE

checkPlanForm({ currentKey: 'starter', chosenKey: 'growth', reason: 'Paid KES 499 by M-Pesa' })  ->  ''
  planChangeText({ action: 'shop.plan_changed', before: { plan: 'starter' }, after: { plan: 'growth' } })  ->  'Duka to Biashara'

---

## DECISIONS

Drawing the choices from PLAN_TABLE (one list) versus typing three options in the component: one list means a renamed plan changes everywhere at once.

---

## WHERE USED

ShopPlanBox.js and adminReceipts.js.

---

## TRADEOFFS

Gain: testable with plain node, no browser. Cost: one more lib file. When a fourth plan is added, add it in plansView.js (and the API); this file follows by itself.

---

## HOW TO USE

import { PLAN_CHOICES, checkPlanForm, lastPlanChange } from '../../lib/shopPlanView';
  const problem = checkPlanForm({ currentKey: shop.plan, chosenKey: picked, reason });
  const last = lastPlanChange(shop.receipts);   // { text, by, at } or null

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: head office moves a salon between Free, Standard and Premium; copy this file and point it at your tier list.

  2. School fee tracker: move a school between tiers with a written note; same three functions.

  Copy checklist: copy shopPlanView.js and its test, point the import at your own tier list, first test: node --test tests/shopPlanView.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: the receipts show 'shop.plan_changed' as raw text. Cause: the receipt title line is missing in adminReceipts.js or PLAN_CHANGED_ACTION differs from the API.

  Symptom: 'Last change' never appears after saving. Cause: the page did not reload the shop (onDone), or the receipt has no before/after plan.

  Symptom: a plan shows as Duka when it is not. Cause: the API sent a word that is not starter, growth or pro (planOf falls back to Duka).

---

## EXPLAINED PIECE BY PIECE

One constant (the receipt word), the three choices, and four small functions: planName, checkPlanForm, planChangeText and lastPlanChange.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { PLAN_ORDER, PLAN_TABLE, kes, planOf } from './plansView.js';
import { reasonError } from './admin/reasonRules.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const PLAN_CHANGED_ACTION = 'shop.plan_changed';
```

The receipt word the API writes when head office changes a plan. It must equal ADMIN_AUDIT_ACTIONS.SHOP_PLAN_CHANGED in adminAudit.service.js. Real life: the tick-box on the paper receipt that says "plan changed".

```js
export const PLAN_CHOICES = Object.freeze(
  PLAN_ORDER.map((key) =>
    Object.freeze({ key, name: PLAN_TABLE[key].name, price: kes(PLAN_TABLE[key].monthlyKes) })
  )
);
```

The three choices the admin can pick, in order, drawn from the one price list (plansView.js) so a price or name changes in ONE place. Example item: { key: 'growth', name: 'Biashara', price: 'KES 499' }

```js
export function planName(key) {
  return planOf(key).name;
}
```

The friendly name of a plan word. 'growth' -> 'Biashara'. An unknown word is shown as Duka, like everywhere else (planOf).

```js
export function checkPlanForm({ currentKey, chosenKey, reason } = {}) {
  // Only the three real words can be chosen.
  if (!PLAN_ORDER.includes(chosenKey)) return 'Choose a plan.';
  // Saving the plan the shop is already on would only make a confusing receipt (the API refuses it too).
  if (chosenKey === currentKey) return 'This shop is already on that plan. Choose a different one.';
  // The shared reason rule (5 to 500 characters).
  return reasonError(reason);
}
```

Check the Plan box form before anything is sent. Returns '' when fine, or ONE plain sentence to show. Order of checks: a plan must be chosen, it must differ from today's, then the reason rule. Real life: the clerk looks at the form before walking to the cabinet.

```js
export function planChangeText(receipt) {
  // Not a plan change: nothing to say.
  if (!receipt || receipt.action !== PLAN_CHANGED_ACTION) return '';
  const from = receipt.before && receipt.before.plan;
  const to = receipt.after && receipt.after.plan;
  // A damaged receipt without both words must not crash the page or print "undefined".
  if (typeof from !== 'string' || typeof to !== 'string') return '';
  return `${planName(from)} to ${planName(to)}`;
}
```

The sentence for a plan-change receipt: "Duka to Biashara". Returns '' when the receipt is not a plan change or has no plan words. The receipt's before/after pictures come from the API (they hold only the plan word and the reason).

```js
export function lastPlanChange(receipts) {
  // No list yet (still loading) or an empty one: no change to show.
  if (!Array.isArray(receipts)) return null;
  const found = receipts.find((r) => planChangeText(r) !== '');
  if (!found) return null;
  return { text: planChangeText(found), by: found.adminName || 'Unknown admin', at: found.createdAt };
}
```

The newest plan change in a shop's receipts (the API lists newest first), or null if the plan was never changed. Returns { text: 'Duka to Biashara', by: 'Wanjiku', at: '2026-12-15T...' } so the screen can show "Last change: ..."

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the receipts show 'shop.plan_changed' as raw text. Cause: the receipt title line is missing in adminReceipts.js or PLAN_CHANGED_ACTION differs from the API.

  Symptom: 'Last change' never appears after saving. Cause: the page did not reload the shop (onDone), or the receipt has no before/after plan.

  Symptom: a plan shows as Duka when it is not. Cause: the API sent a word that is not starter, growth or pro (planOf falls back to Duka).

---

## If you only read this part

- **Why This File Exists:**   The Plan box needs three small decisions: which choices to show, whether the form is ready to send, and how to word a plan-change receipt. They are pure rules, so they live here and the component stays a thin shell.
- **What It Solves:**   Real life: you pick Biashara, type "Paid KES 499 by M-Pesa", and the box lets you save. Pick the same plan as today, and it says so before sending. Later the receipts read "Duka to Biashara".
- **How To Use:**   import { PLAN_CHOICES, checkPlanForm, lastPlanChange } from '../../lib/shopPlanView';   const problem = checkPlanForm({ currentKey: shop.plan, chosenKey: picked, reason });   const last = lastPlanChange(shop.receipts);   // { text, by, at } or null
