# ProductStepTracker.js: guide

**FILE:** `apps/web/src/components/owner/ProductStepTracker.js`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [ProductStepTracker.js](../../../../src/components/owner/ProductStepTracker.js) (the code) · [productSteps.js](../../../../src/lib/productSteps.js) · [productSteps.md](../../lib/productSteps.md) · [ProductForm.js](../../../../src/components/owner/ProductForm.js) · [FormCard.js](../../../../src/components/owner/FormCard.js) · [ProductFormBar.js](../../../../src/components/owner/ProductFormBar.js) · [ProductFormBar.md](ProductFormBar.md)

## 1. WHY THIS FILE EXISTS
The pinned row of five dots at the top of the Add/Edit product screen: orange ticks for finished steps, a red ! (with words) for a step that needs fixing, the current step, and the steps still to come.

## 2. WHY IMPORTANT
It is the owner's map of the form. She always sees where she is and which step needs her.

## 3. DANGER
1. It is sticky; a parent with overflow hidden would break that. 2. Every dot is a real <button> so keyboard and screen reader users can jump. 3. Never decide colours from raw form values here; read the state from lib/productSteps.js.

## 4. WHAT IT SOLVES
Amina on step 4 sees About in red: 'About: price missing'. One tap and she is back on the price box.

## 5. SYSTEM DESIGN
Layer: presentational component. Flow: ProductForm (state) -> lib decision -> this component -> the owner's screen;
taps go back up through the props. Must never call the API or keep form data of its own.
Scale: five small elements; no cost at 10,000 shops (it runs in one browser).

## 6. SYSTEM DESIGN PRINCIPLE
Thin component, decisions in lib files (functional core, imperative shell); single source of truth in ProductForm.

## 7. RULES
1. Props: steps = stepStates() result; onGo(n) = go to that step; current = number. 2. Phone: only the current label shows plus a line 'Step 3 of 5: Add stock'; a red step shows its words as well.

## 8. WHY IT IS USED
Without it the look would be copied into ProductForm, which is already long.

## 9. PRACTICAL EXAMPLE
Pinned under the page title. Tap 'About' and the form jumps to step 2.

## 10. DECISIONS
Plain Tailwind classes from the brand set (brand-orange, brand-navy), real <button>s for keyboard use, no icon library
(small inline SVG) so nothing extra loads.

## 11. WHERE USED
components/owner/ProductForm.js

## 12. TRADEOFFS
+ Reusable and testable by eye. - Colours are Tailwind class names, not tokens.

## 13. HOW TO USE
import ProductStepTracker from './ProductStepTracker'; <ProductStepTracker steps={dots} current={step} onGo={goTo} />

## 14. REUSE IN FUTURE PROJECTS
ProductStepTracker.js0

## 15. WHEN SOMETHING GOES WRONG
ProductStepTracker.js1

## 16. LINE BY LINE

```js
function Tick()
```
A small white check mark drawn as SVG, so no icon library is needed. aria-hidden because the button's label says the same thing in words.

```js
const DOT_STYLES = { done: ..., current: ..., problem: ..., todo: ... }
```
The circle colours per state. Tailwind needs full class names written out, so they are listed, not built.

```js
<nav aria-label="Product steps" className="sticky top-0 z-20 -mx-4 border-b ... bg-gray-50">
```
The pinned bar. sticky top-0 keeps it in view while scrolling; -mx-4 stretches it across the page padding; z-20 keeps it above the cards. Same technique as the Products filter bar.

```js
<button type="button" onClick={() => onGo(s.n)} aria-current=... aria-label=...>
```
One dot is one real button. type=button so it never submits the form. aria-current marks the current step; the label says "needs fixing" or "done" for screen readers.

```js
{s.state === 'done' ? <Tick /> : s.state === 'problem' ? '!' : s.n}
```
Tick for finished, ! for a problem, the number otherwise.

```js
className={`${s.n === current ? 'block' : 'hidden sm:block'} ...`}
```
Labels show from the sm breakpoint up; on a phone only the current label shows.

```js
<span aria-hidden="true" className={`mx-1 mt-5 h-0.5 flex-1 ${s.n < current ? 'bg-brand-orange' : 'bg-gray-200'}`} />
```
The connector line between dots: orange up to the current step, grey after.

```js
<p className="mt-2 text-sm text-gray-600 sm:hidden" aria-live="polite">
```
The phone-only line "Step 3 of 5: Add stock", plus the red words when a step needs fixing. aria-live reads changes aloud.

## 17. IF YOU ONLY READ THIS PART
The tracker draws what stepStates() returns. Orange tick = done, red ! with words = fix this, outlined = you are here. Tapping a dot calls onGo(n).


---

## UPDATE (Week 30 Day 5, smaller sizes)

The page looked too large, so sizes were reduced in this file only (colours, logic and layout unchanged): titles `text-lg` to `text-base`, extra-bold to bold, 2px borders to 1px, card padding `p-5` to `p-4`, and buttons `min-h` 44/48 down to 38/40 (bottom bar buttons are `text-sm`). If something looks too small again, raise it back in this one file; nothing else depends on these numbers.


---

## UPDATE (Week 30 Day 5, same page edges as Products)

The sticky bar now bleeds to the page edge exactly like the Products filter bar (`-mx-4 px-4 sm:-mx-8 sm:px-8`), and the form no longer has a 980px maximum width, so it is as wide as the Products and Orders pages.
