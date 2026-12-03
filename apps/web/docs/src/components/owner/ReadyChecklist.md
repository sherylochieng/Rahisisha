# ReadyChecklist.js: guide

**FILE:** `apps/web/src/components/owner/ReadyChecklist.js`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [ReadyChecklist.js](../../../../src/components/owner/ReadyChecklist.js) (the code) · [readyChecklist.js](../../../../src/lib/readyChecklist.js) · [readyChecklist.md](../../lib/readyChecklist.md) · [ProductForm.js](../../../../src/components/owner/ProductForm.js) · [ProductPreview.js](../../../../src/components/owner/ProductPreview.js)

## 1. WHY THIS FILE EXISTS
The right half of step 5: 'Ready to add?', one line saying how many things to look at, and a row per item (photo, name and price, category, stock, who can see it) with a tick or an orange warning and a Fix button.

## 2. WHY IMPORTANT
It tells the owner what a buyer or the marketplace will miss BEFORE she presses Add, and takes her straight to the right step.

## 3. DANGER
1. It only displays; warnings never block saving. 2. The Fix button calls onFix(step): the form must really move to that step. 3. Warnings use orange (not red): red is reserved for the tracker's real problems.

## 4. WHAT IT SOLVES
No photo: the row says 'No photo yet (needed for the marketplace)' with [Fix]. One tap and she is on the Photos card.

## 5. SYSTEM DESIGN
Layer: presentational component. Flow: ProductForm (state) -> lib decision -> this component -> the owner's screen;
taps go back up through the props. Must never call the API or keep form data of its own.
Scale: a few small elements; no cost at 10,000 shops (it runs in one browser).

## 6. SYSTEM DESIGN PRINCIPLE
Thin component, decisions in lib files (functional core, imperative shell); single source of truth in ProductForm.

## 7. RULES
1. result = readyChecklist() output { items, line }. 2. onFix(stepNumber).

## 8. WHY IT IS USED
Without it the look would be copied into ProductForm, which is already long.

## 9. PRACTICAL EXAMPLE
<ReadyChecklist result={checklist} onFix={goTo} />

## 10. DECISIONS
Plain Tailwind classes from the brand set (brand-orange, brand-navy), real <button>s for keyboard use, no icon library
(small inline SVG) so nothing extra loads.

## 11. WHERE USED
components/owner/ProductForm.js

## 12. TRADEOFFS
+ Reusable and easy to read. - Colours are Tailwind class names, not tokens.

## 13. HOW TO USE
(a) Salon app 'Ready to publish?'. (b) Farm marketplace. Copy this file and readyChecklist.js. First check: remove the photo and see the orange line.

## 14. REUSE IN FUTURE PROJECTS
ReadyChecklist.js0

## 15. WHEN SOMETHING GOES WRONG
ReadyChecklist.js1

## 16. LINE BY LINE

```js
export default function ReadyChecklist({ result, onFix })
```
result is what readyChecklist() returned; onFix(step) jumps to a card.

```js
<p ... aria-live="polite">{result.line}</p>
```
The sentence under the heading ("1 thing to look at. You can still add it."). aria-live so it is read when it changes.

```js
className={`... ${item.ok ? 'border-gray-200 bg-white' : 'border-orange-300 bg-orange-50'}`}
```
Ticks are plain white rows; warnings are orange (not red: red is kept for the tracker's real problems).

```js
{!item.ok && (<button type="button" onClick={() => onFix(item.fixStep)}>Fix</button>)}
```
Only a warning has a Fix button, and it opens the step that fixes it.

```js
<p ...>Your product link and the WhatsApp share button appear on the Products list as soon as you add it.</p>
```
Honest one-liner replacing the old disabled share box.

## 17. IF YOU ONLY READ THIS PART
One row per thing a buyer or the marketplace needs. Orange means look at it; Fix takes you to the right step. Nothing here blocks saving.


---

## UPDATE (Week 30 Day 5, batch 2): share note

The orange note now says: Add the product first, then open it on the Products page and tap Copy link or Share on WhatsApp. Why: the link needs the product id, which exists only after saving.


---

## UPDATE (Week 30 Day 5, smaller sizes)

The page looked too large, so sizes were reduced in this file only (colours, logic and layout unchanged): titles `text-lg` to `text-base`, extra-bold to bold, 2px borders to 1px, card padding `p-5` to `p-4`, and buttons `min-h` 44/48 down to 38/40 (bottom bar buttons are `text-sm`). If something looks too small again, raise it back in this one file; nothing else depends on these numbers.
