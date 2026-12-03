# SizeNudge.js: guide

**FILE:** `apps/web/src/components/owner/SizeNudge.js`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [SizeNudge.js](../../../../src/components/owner/SizeNudge.js) (the code) · [stockNudge.js](../../../../src/lib/stockNudge.js) · [stockNudge.md](../../lib/stockNudge.md) · [SizesTable.js](../../../../src/components/owner/SizesTable.js) · [ProductForm.js](../../../../src/components/owner/ProductForm.js)

## 1. WHY THIS FILE EXISTS
The small peach question 'Most dresses come in sizes. Is this one really just one thing?' with two answers: Yes, just one thing / No, add sizes.

## 2. WHY IMPORTANT
It catches the most expensive mistake in the stock card: tapping 'One kind only' for something that has sizes.

## 3. DANGER
1. It must offer an exit ('Yes') so the owner is never stuck. 2. 'No, add sizes' must switch the card to Different choices. 3. Only render it when stockNudge.nudgePending() is true.

## 4. WHAT IT SOLVES
Amina picks 'One kind only' for a Kitenge dress. This box appears; she taps 'No, add sizes' and the sizes questions open.

## 5. SYSTEM DESIGN
Layer: presentational component. Flow: ProductForm (state) -> lib decision -> this component -> the owner's screen;
taps go back up through the props. Must never call the API or keep form data of its own.
Scale: a few small elements; no cost at 10,000 shops (it runs in one browser).

## 6. SYSTEM DESIGN PRINCIPLE
Thin component, decisions in lib files (functional core, imperative shell); single source of truth in ProductForm.

## 7. RULES
Props: onYes(), onNo().

## 8. WHY IT IS USED
Without it the look would be copied into ProductForm, which is already long.

## 9. PRACTICAL EXAMPLE
{nudgeOpen && <SizeNudge onYes={onNudgeYes} onNo={() => chooseKind(true)} />}

## 10. DECISIONS
Plain Tailwind classes from the brand set (brand-orange, brand-navy), real <button>s for keyboard use, no icon library
(small inline SVG) so nothing extra loads.

## 11. WHERE USED
components/owner/ProductForm.js

## 12. TRADEOFFS
+ Reusable and easy to read. - Colours are Tailwind class names, not tokens.

## 13. HOW TO USE
(a) Farm app 'Sold by the tray?'. (b) Salon 'Fixed price?'. Copy this file + stockNudge.js. First check: pick One kind only with 'dress' in the name.

## 14. REUSE IN FUTURE PROJECTS
SizeNudge.js0

## 15. WHEN SOMETHING GOES WRONG
SizeNudge.js1

## 16. LINE BY LINE

```js
<div role="group" aria-label="Does this product have sizes?" ...>
```
A labelled group so screen readers announce the question as one unit. Orange outline so it reads as a friendly warning, not an error.

```js
Most dresses and shoes come in sizes. Is this one really just one thing?
```
The question, in everyday words.

```js
<button type="button" onClick={onYes}>Yes, just one thing</button>
```
Keeps "One kind only". The form remembers nudge = 'yes' so the question does not return.

```js
<button type="button" onClick={onNo}>No, add sizes</button>
```
SizesTable passes () => chooseKind(true), so this switches the card to Different choices and the four sizes questions open.

## 17. IF YOU ONLY READ THIS PART
A one-line question with an exit. Yes keeps the product plain; No opens the sizes questions.


---

## UPDATE (Week 30 Day 5, smaller sizes)

The page looked too large, so sizes were reduced in this file only (colours, logic and layout unchanged): titles `text-lg` to `text-base`, extra-bold to bold, 2px borders to 1px, card padding `p-5` to `p-4`, and buttons `min-h` 44/48 down to 38/40 (bottom bar buttons are `text-sm`). If something looks too small again, raise it back in this one file; nothing else depends on these numbers.
