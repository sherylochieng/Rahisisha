# readyChecklist.js: guide

**FILE:** `apps/web/src/lib/readyChecklist.js`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [readyChecklist.js](../../../src/lib/readyChecklist.js) (the code) · [ReadyChecklist.js](../../../src/components/owner/ReadyChecklist.js) · [ReadyChecklist.md](../components/owner/ReadyChecklist.md) · [ProductForm.js](../../../src/components/owner/ProductForm.js) · [productVisibility.js](../../../src/lib/productVisibility.js) · [productSteps.js](../../../src/lib/productSteps.js) · [readyChecklist.test.mjs](../../../tests/readyChecklist.test.mjs) · [readyChecklist.test.md](../../tests/readyChecklist.test.md)

## 1. WHY THIS FILE EXISTS
Step 5 "Check and add" shows a "Ready to add?" list: photo, name and price, category, stock, visibility. Each line is
either a tick or an orange warning with a button that jumps back to the step that fixes it. This builds that list.

## 2. WHY IMPORTANT
A product can be saved without a photo or category, but it will not show on the marketplace. The checklist is where
the owner learns that BEFORE pressing Add, not after wondering why nobody sees it.

## 3. DANGER
1. The list only WARNS. It never blocks saving (name and price are blocked by validateAbout, not here).
2. fixStep must be a real step number (1 to 4) or the Fix button does nothing.
3. "Needed for the marketplace" is only said when it is true: a missing photo is only a problem for the marketplace.

## 4. WHAT IT SOLVES
Real life: Amina reaches step 5. The list shows "Photo: No photo yet (needed for the marketplace) [Add one]". She taps
it, lands on step 1, adds a photo, and comes back to a full set of ticks.

## 5. SYSTEM DESIGN
Layer: lib. Flow: ProductForm values -> readyChecklist() -> ReadyChecklist component. Out: { items, issues, line }.
Must never fetch or change state. Scale: five items.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core; single source of truth for "what is missing"; progressive disclosure (warn at the end, not nag throughout).

## 7. RULES
1. Five items in this order: photo, name and price, category, stock, visibility.
2. Each item: { key, label, note, ok, fixStep }.
3. Stock is ok only when Question 1 was answered, no nudge is pending, the sizes are valid and something is counted.
4. Visibility is ok when the shop link is on and, if the marketplace is on, nothing is missing for it.
5. issues = number of items that are not ok.

## 8. WHY IT IS USED
Without it the owner would learn about missing marketplace needs only from the Products list later.

## 9. PRACTICAL EXAMPLE
readyChecklist({ photosCount: 0, ... }).items[0] -> { key: 'photo', ok: false, note: 'No photo yet (needed for the marketplace)', fixStep: 1 }

## 10. DECISIONS
- Warn, do not block: unfinished products are normal (drafts).
- Notes are one short line each so they fit beside the Fix button on a phone.

## 11. WHERE USED
ProductForm.js (step 5) through ReadyChecklist.js.

## 12. TRADEOFFS
+ One list for every kind of missing piece. - The order is fixed; a new item means a code change here.

## 13. HOW TO USE
const { items, issues, line } = readyChecklist({ photosCount, nameOk, priceOk, categoryId, stockAnswered, nudgeIsPending, sizesOk, hasStock, shopOn, marketplaceOn });

## 14. REUSE IN FUTURE PROJECTS
(a) Salon app: "Ready to publish?" with service, price, hours, photo. (b) Farm marketplace: produce, unit, price, pickup point.
Copy this file, change the five items, keep { key, label, note, ok, fixStep }.
Copy checklist: this file + ReadyChecklist.js + test. First test: node --test tests/readyChecklist.test.mjs.

## 15. WHEN SOMETHING GOES WRONG
- A tick shows though the photo is missing: photosCount passed in was not the live photos.length.
- The Fix button jumps to the wrong card: check fixStep numbers against the five cards.

## 16. LINE BY LINE

```js
const needs = marketplaceNeeds({ photosCount, priceOk, categoryId, hasStock });
```
Asks productVisibility what the marketplace lacks; the visibility row uses it.

```js
const stockOk = stockAnswered && !nudgeIsPending && sizesOk && hasStock;
```
Stock is a tick only when all four are true. Not counted is allowed when saving but is shown as something to look at.

```js
else if (!hasStock) stockNote = 'Not counted (buyers will not see Sold out)';
```
The honest cost of leaving stock empty.

```js
const visibleOk = shopOn && (!marketplaceOn || needs.length === 0);
```
Visible to buyers is fine when the shop link is on and, if the marketplace is on, nothing is missing for it.

```js
{ key: 'photo', ..., fixStep: 1 }
```
Each item has a key, label, ok flag, one-line note and fixStep (the card the Fix button opens). Order is fixed: photo, name and price, category, stock, visibility.

```js
const issues = items.filter((i) => !i.ok).length;
```
How many orange lines. The sentence under "Ready to add?" is built from it, with the singular "thing" for one.

## 17. IF YOU ONLY READ THIS PART
readyChecklist() returns five lines with a tick or a warning, a note and the step to jump to. It only warns; it never blocks saving.
