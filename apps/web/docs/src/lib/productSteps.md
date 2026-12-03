# productSteps.js: guide

**FILE:** `apps/web/src/lib/productSteps.js`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [productSteps.js](../../../src/lib/productSteps.js) (the code) · [ProductForm.js](../../../src/components/owner/ProductForm.js) · [ProductStepTracker.js](../../../src/components/owner/ProductStepTracker.js) · [ProductStepTracker.md](../components/owner/ProductStepTracker.md) · [FormCard.js](../../../src/components/owner/FormCard.js) · [productFields.js](../../../src/lib/productFields.js) · [sizesTable.js](../../../src/lib/sizesTable.js) · [productVisibility.js](../../../src/lib/productVisibility.js) · [productVisibility.md](productVisibility.md) · [productSteps.test.mjs](../../../tests/productSteps.test.mjs) · [productSteps.test.md](../../tests/productSteps.test.md)

## 1. WHY THIS FILE EXISTS
The new Add/Edit product screen has a tracker pinned at the top (Photos, About, Add stock, Who can see it,
Check and add). Each dot must be: a tick (passed and fine), red with "!" (passed but something is wrong),
the current one, or still to do. This file decides that, and writes the one-line summary each folded card shows.

## 2. WHY IMPORTANT
If this decision lived inside JSX, the tracker, the card and the bottom bar could disagree: the tracker says
"all good" while the bar says "fix About". One pure function means one answer for all three.

## 3. DANGER
1. A step is only red when the owner has already LEFT it (n < furthest). A step she has not reached yet must
never be red: it would scold her for a form she has not filled in.
2. The words must match what validateAbout() really checks. If the check changes, the words change here.
3. Pure functions only: no React, no fetch. Imports end in ".js" so `node --test` can load this file.

## 4. WHAT IT SOLVES
Real life: Amina skips the price, taps Next twice and arrives at "Who can see it". The tracker shows About in red
with "About: price missing". She taps it, types 1800, and the dot turns into an orange tick.

## 5. SYSTEM DESIGN
Layer: lib (functional core). Flow: ProductForm state -> stepProblems() / stepStates() / summaryFor() ->
ProductStepTracker + FormCard. In: plain values from the form. Out: plain arrays and strings.
Must never: change state, call the API, choose colours (the components do that).
Scale: five steps, a few string checks: free for 1 shop or 10,000.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell (decisions here, drawing in components). Single source of truth (one place
decides what is wrong). Separation of concerns.

## 7. RULES
1. TRACKER_STEPS are numbered 1..5 and match the five cards.
2. stepProblems() returns text only for step 2 (About) and step 3 (Add stock). Photos and Who can see it can
never block saving, so they never turn red; the checklist on step 5 warns about them instead.
3. stepStates(): current -> 'current'; left behind with a problem -> 'problem'; left behind and fine -> 'done';
not reached -> 'todo'.
4. summaryFor() never invents numbers: it only repeats what the owner typed.

## 8. WHY IT IS USED
ProductForm calls it on every render. Without it the colours and words would be tangled into the markup.

## 9. PRACTICAL EXAMPLE
stepProblems({ name: 'Dress', price: '', stockAnswered: true, nudgePending: false, sizesOk: true })
-> { 2: 'price missing', 3: null }

## 10. DECISIONS
- Words are short ("price missing") because they sit under a dot on a phone.
- `furthest` is passed in (not stored here) so the file stays pure.

## 11. WHERE USED
components/owner/ProductForm.js

## 12. TRADEOFFS
+ Tested in plain Node. - Step wording is duplicated in TRACKER_STEPS and the card titles in ProductForm; change both.

## 13. HOW TO USE
import { stepProblems, stepStates, summaryFor } from '../../lib/productSteps.js';
const problems = stepProblems({ name, price, stockAnswered, nudgePending, sizesOk });
const dots = stepStates({ current: step, furthest, problems });   // [{ n, label, state, note }]

## 14. REUSE IN FUTURE PROJECTS
(a) Salon booking app: steps Service, Time, Details, Confirm. Copy this file, rename TRACKER_STEPS, rewrite
stepProblems() for "no time chosen". Keep stepStates() as it is.
(b) School fee tracker: steps Pupil, Fees, Payment, Receipt, same idea.
Copy checklist: this file, ProductStepTracker.js, the test. First test: node --test tests/productSteps.test.mjs.
General: stepStates(). Specific to Rahisisha: the words and stepProblems().

## 15. WHEN SOMETHING GOES WRONG
- A dot is red though the owner never visited that step: `furthest` is wrong in the form (it must be the highest
step reached, not the current one).
- A dot is a tick though the price is empty: stepProblems() was fed the wrong `price`; log it in ProductForm.
- The test "red only after leaving" fails: someone made stepStates() mark the current step red.

## 16. LINE BY LINE

```js
export const TRACKER_STEPS = [{ n: 1, label: 'Photos', short: 'Photos' }, ...]
```
The five dots. `n` is the step number, `label` is the name under the dot, `short` is the word used in the red note ("About: price missing"). Real life: the tracker maps over this list, so renaming a step is one edit.

```js
const about = validateAbout({ name, price });
```
Reuses the one name and price check the form already had, so the tracker and the Add button can never disagree about what is wrong.

```js
if (about.name && about.price) aboutText = 'name and price missing';
```
When both are wrong we say both, in the shortest words that fit under a dot on a phone.

```js
else if (about.price) aboutText = String(price ?? '').trim() === '' ? 'price missing' : 'price not valid';
```
An empty box is "missing"; letters or a wrong shape is "not valid". Different problem, different advice.

```js
if (!stockAnswered) stockText = 'choose an answer';
else if (nudgePending) stockText = 'answer the question';
else if (!sizesOk) stockText = 'check the sizes';
```
Stock problems in priority order: first question unanswered, then the sizes question, then invalid sizes. Only one is shown.

```js
return { 2: aboutText, 3: stockText };
```
Only steps 2 and 3 can have problems: photos and visibility never block saving.

```js
if (s.n === current) state = 'current';
else if (s.n < furthest) state = problem ? 'problem' : 'done';
```
The heart of the file. The current step is never red. A step she has already left is red if it has a problem and a tick if not. A step she has not reached stays 'todo' (grey), so nothing scolds her early.

```js
note: state === 'problem' ? `${...}: ${problem}` : ''
```
Builds "About: price missing" or "Add stock: choose an answer". Empty for every other state.

```js
export function stockSummary(sizes)
```
One line for the folded stock card: "Has choices · 3 rows · 10 in stock", "12 in stock" or "Not counted yet". Uses sizesTotal() so the number is the same one the preview uses.

```js
export function summaryFor(n, {...})
```
The one-line text on a folded card. It only repeats what the owner typed (name, price, category, photo count, stock, visibility); it never invents.

## 17. IF YOU ONLY READ THIS PART
productSteps.js decides what each dot looks like and what the red words say. A step is red only after she has left it; the current step is never red. Words come from validateAbout, so the tracker and the Add button agree.
