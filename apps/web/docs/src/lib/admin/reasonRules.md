# reasonRules.js

**FILE: apps/web/src/lib/admin/reasonRules.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/lib/admin/reasonRules.js](../../../../src/lib/admin/reasonRules.js) : the code itself.
- [apps/web/docs/src/lib/admin/reasonRules.md](reasonRules.md) : the guide for this file
- [apps/web/src/components/admin/ReasonDialog.js](../../../../src/components/admin/ReasonDialog.js) : uses reasonError and the two limits for suspend, verify and the other powers
- [apps/web/src/components/admin/ShopPlanBox.js](../../../../src/components/admin/ShopPlanBox.js) : uses the same rule for the plan change reason
- [apps/web/src/lib/shopPlanView.js](../../../../src/lib/shopPlanView.js) : calls reasonError inside checkPlanForm
- [apps/api/src/services/adminShops.service.js](../../../../../api/src/services/adminShops.service.js) : the API twin (REASON_MIN 5, REASON_MAX 500) that has the final say
- [apps/web/tests/reasonRules.test.mjs](../../../../tests/reasonRules.test.mjs) : proves the limits and the sentences

---

## WHY THIS FILE EXISTS

Two admin screens ask for a written reason: the confirm dialog (suspend, verify and so on) and the new plan box. Without this file each would keep its own copy of "at least 5 characters", and one day they would disagree.

---

## WHY IMPORTANT

The API refuses a short reason with a 400. If a screen allowed it, the admin would type, press Save and only then be told. Checking first in one shared place keeps every screen friendly and identical.

---

## DANGER

If REASON_MIN or REASON_MAX here differ from the API, the screen either blocks reasons the API would accept, or lets through reasons the API refuses. Change all three places together (this file, adminShops.service.js, the database rule) and run the tests.

---

## WHAT IT SOLVES

Real life: you type "ok" as the reason for changing a plan. The box says "Please write a reason of at least 5 characters." before anything is sent, in both screens, with the same words.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: lib (pure data or rules).

  Flow: Admin types -> ReasonDialog or ShopPlanBox -> reasonError(text) -> '' (send to the API) or a sentence (show it).

  Layer: lib (pure rules, no React).
  It must never fetch private data or change anything.

---

## RULES

1. Pure: same text in, same answer out. 2. Never changes anything and never calls the API. 3. The API still has the final say: this file only saves the admin a round trip.

---

## WHY IT IS USED

Used by ReasonDialog.js, ShopPlanBox.js and shopPlanView.js.

---

## PRACTICAL EXAMPLE

reasonError('Paid KES 499 by M-Pesa')  ->  ''
  reasonError('ok')  ->  'Please write a reason of at least 5 characters.'

---

## DECISIONS

A shared lib file versus exporting the numbers from ReasonDialog: a lib file can be tested with plain node and imported by other libs; a component cannot.

---

## WHERE USED

ReasonDialog.js, ShopPlanBox.js and shopPlanView.js.

---

## TRADEOFFS

Gain: one place to change. Cost: one tiny file to know about. When the API limit changes, change this file in the same commit.

---

## HOW TO USE

import { reasonError, REASON_MAX } from '../../lib/admin/reasonRules';
  const problem = reasonError(text);  // '' means fine, otherwise show the sentence

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: use it for the reason a manager gives when cancelling a booking for a customer.

  2. School fee tracker: use it for the note a bursar writes when waiving a fee.

  Copy checklist: copy reasonRules.js and reasonRules.test.mjs, set the limits to match your API, first test: node --test tests/reasonRules.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: the API says the reason is too short but the screen allowed it. Cause: REASON_MIN here is lower than the API's. Fix: make both the same.
  Symptom: the dialog says 'at least 5' but the API accepts 3. Cause: the API limit was lowered and this file was not. Fix: same.

---

## EXPLAINED PIECE BY PIECE

Two numbers (the shortest and longest reason) and one function that turns a piece of text into either an empty string (fine) or one sentence to show.

THE SMALLEST REASON WE ACCEPT, in characters. The API refuses anything shorter (REASON_MIN in adminShops.service.js); the screens check first so the admin gets the message at once.
Real life: the clerk will not take a form where the "why" box says only "ok".

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const REASON_MIN = 5;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const REASON_MAX = 500;
```

THE LONGEST REASON WE ACCEPT. 500 matches the database rule on tenants and the API. Real life: the "why" box on the paper form has room for a few sentences, not a whole page.

```js
export function reasonError(text) {
  // Anything that is not text counts as empty, so a missing value never crashes the screen.
  const clean = typeof text === 'string' ? text.trim() : '';
  // Too short: tell the admin what to do, in the same words the dialog always used.
  if (clean.length < REASON_MIN) return `Please write a reason of at least ${REASON_MIN} characters.`;
  // Too long: normally the box stops typing at REASON_MAX, but a paste can still get past it.
  if (clean.length > REASON_MAX) return `Please keep the reason under ${REASON_MAX} characters.`;
  // Fine.
  return '';
}
```

Check a written reason. Returns '' when it is fine, or one plain sentence to show the admin. Spaces at both ends do not count (so "     " is empty), the same cleaning the API does. Example: reasonError('ok') -> 'Please write a reason of at least 5 characters.'          reasonError('Paid KES 499 by M-Pesa') -> ''

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the API says the reason is too short but the screen allowed it. Cause: REASON_MIN here is lower than the API's. Fix: make both the same.
  Symptom: the dialog says 'at least 5' but the API accepts 3. Cause: the API limit was lowered and this file was not. Fix: same.

---

## If you only read this part

- **Why This File Exists:**   Two admin screens ask for a written reason: the confirm dialog (suspend, verify and so on) and the new plan box. Without this file each would keep its own copy of "at least 5 characters", and one day they would disagree.
- **What It Solves:**   Real life: you type "ok" as the reason for changing a plan. The box says "Please write a reason of at least 5 characters." before anything is sent, in both screens, with the same words.
- **How To Use:**   import { reasonError, REASON_MAX } from '../../lib/admin/reasonRules';   const problem = reasonError(text);  // '' means fine, otherwise show the sentence
