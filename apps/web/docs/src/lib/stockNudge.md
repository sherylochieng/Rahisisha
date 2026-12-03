# stockNudge.js: guide

**FILE:** `apps/web/src/lib/stockNudge.js`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [stockNudge.js](../../../src/lib/stockNudge.js) (the code) · [SizeNudge.js](../../../src/components/owner/SizeNudge.js) · [SizeNudge.md](../components/owner/SizeNudge.md) · [SizesTable.js](../../../src/components/owner/SizesTable.js) · [ProductForm.js](../../../src/components/owner/ProductForm.js) · [productSteps.js](../../../src/lib/productSteps.js) · [stockNudge.test.mjs](../../../tests/stockNudge.test.mjs) · [stockNudge.test.md](../../tests/stockNudge.test.md)

## 1. WHY THIS FILE EXISTS
Answering "One kind only" decides that buyers see Add to cart, not Choose size. A dress or a pair of shoes almost
always has sizes, so a quick tap on the wrong box would sell it without sizes. This file decides when to ask
"Most dresses come in sizes. Is this one really just one thing?".

## 2. WHY IMPORTANT
Missing sizes on a dress means buyers cannot say which size they want and the owner ships the wrong one.

## 3. DANGER
1. It must stay a gentle question: the owner may answer "Yes, just one thing" and carry on. Never block for good.
2. The word list is a guess about fashion words. A false alarm costs one tap; a miss costs nothing new.
3. Pure and tiny; never import React.

## 4. WHAT IT SOLVES
Real life: Amina picks category "Dresses", taps "One kind only" by mistake. The form asks the question; she taps
"No, add sizes" and the sizes questions open.

## 5. SYSTEM DESIGN
Layer: lib. Flow: ProductForm (category name, product name, sizes.hasOptions, stockAnswered, nudge answer) ->
nudgePending() -> SizesTable shows SizeNudge; ProductForm blocks Next/save until answered.
Must never: change the sizes or call the API. Scale: one regex test.

## 6. SYSTEM DESIGN PRINCIPLE
Guard rails, not walls (nudge, do not forbid); functional core.

## 7. RULES
1. The nudge only appears after the owner has answered Question 1 with "One kind only".
2. It looks at the category name AND the product name (a dress in a general category is still a dress).
3. Answer "Yes, just one thing" is remembered for the rest of the form (nudge === 'yes').

## 8. WHY IT IS USED
Without it, the first stock question could be answered wrongly without anyone noticing.

## 9. PRACTICAL EXAMPLE
nudgePending({ stockAnswered: true, hasOptions: false, nudge: null, categoryName: 'Women\'s fashion', productName: 'Kitenge dress' }) -> true

## 10. DECISIONS
- A word list, not a database flag per category: no migration and owners can invent categories.
- Matches whole words so "shortbread" is not "shorts".

## 11. WHERE USED
ProductForm.js, SizesTable.js (through props), productSteps.js (through ProductForm).

## 12. TRADEOFFS
+ Cheap and friendly. - English words only; Swahili words (gauni, kiatu) are added to the list below.

## 13. HOW TO USE
import { nudgePending } from '../../lib/stockNudge.js';
const pending = nudgePending({ stockAnswered, hasOptions: sizes.hasOptions, nudge, categoryName, productName });

## 14. REUSE IN FUTURE PROJECTS
(a) Farm produce app: ask "Most eggs are sold by the tray. Sold by the piece?" for words like egg or milk.
(b) Salon app: ask "Most hair services have lengths. Is this one fixed?". Copy the file, change FASHION_WORDS.
Copy checklist: this file + test. First test: node --test tests/stockNudge.test.mjs.

## 15. WHEN SOMETHING GOES WRONG
- The question never appears for shoes: the category and product names do not contain a listed word; add it.
- It appears for a tote bag: a listed word matched a name; check the whole-word regex.

## 16. LINE BY LINE

```js
const FASHION_WORDS = /\b(dress|dresses|...|viatu)\b/i;
```
One regular expression of words that usually mean sizes. \b means whole words only, so "shortbread" is safe. /i ignores capitals. Swahili words gauni, kiatu, viatu are included.

```js
export function needsSizeNudge({ categoryName = '', productName = '' } = {})
```
Joins the category name and the product name and tests the word list. Both are looked at because a dress in a general category is still a dress.

```js
export function nudgePending({ stockAnswered, hasOptions, nudge, categoryName, productName }) {
  if (!stockAnswered || hasOptions || nudge === 'yes') return false;
```
The three early exits: Question 1 not answered yet (too early), the product already has choices (nothing to ask), or she already said "Yes, just one thing".

```js
return needsSizeNudge({ categoryName, productName });
```
Only then does the look of the product decide. This single boolean makes SizesTable show the question and ProductForm hold Next.

## 17. IF YOU ONLY READ THIS PART
nudgePending() is true only after she tapped "One kind only" for something that looks like fashion and has not confirmed. It is a question with an exit, never a wall.
