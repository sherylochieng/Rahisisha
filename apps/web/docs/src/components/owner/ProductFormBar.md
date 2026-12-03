# ProductFormBar.js: guide

**FILE:** `apps/web/src/components/owner/ProductFormBar.js`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [ProductFormBar.js](../../../../src/components/owner/ProductFormBar.js) (the code) · [ProductForm.js](../../../../src/components/owner/ProductForm.js) · [ProductStepTracker.js](../../../../src/components/owner/ProductStepTracker.js) · [ProductStepTracker.md](ProductStepTracker.md) · [productSteps.js](../../../../src/lib/productSteps.js)

## 1. WHY THIS FILE EXISTS
The pinned bar at the bottom of the Add/Edit screen: a sentence on the left (where you are, or what to fix) and Cancel, Back, Next or Add product on the right.

## 2. WHY IMPORTANT
The buttons are always in reach, even on a long card, and the bar repeats what the tracker says so the owner is never unsure what to do next.

## 3. DANGER
1. It is sticky to the bottom; keep its parent free of overflow hidden. 2. The submit button is handed in as a child (submitButton) so the Add look stays defined once in ProductForm. 3. Next is type=button; only the submit button submits.

## 4. WHAT IT SOLVES
Step 3 of 5 with a red About step: the bar says 'Fix the red step: About: price missing' and Next still works; she is guided, not blocked.

## 5. SYSTEM DESIGN
Layer: presentational component. Flow: ProductForm (state) -> lib decision -> this component -> the owner's screen;
taps go back up through the props. Must never call the API or keep form data of its own.
Scale: a few small elements; no cost at 10,000 shops (it runs in one browser).

## 6. SYSTEM DESIGN PRINCIPLE
Thin component, decisions in lib files (functional core, imperative shell); single source of truth in ProductForm.

## 7. RULES
1. message and problem are plain text from the form. 2. Back shows from step 2. 3. In edit mode the Save button shows on every step; in add mode only on the last.

## 8. WHY IT IS USED
Without it the look would be copied into ProductForm, which is already long.

## 9. PRACTICAL EXAMPLE
Bar at the bottom of the screen; she taps Next to move on.

## 10. DECISIONS
Plain Tailwind classes from the brand set (brand-orange, brand-navy), real <button>s for keyboard use, no icon library
(small inline SVG) so nothing extra loads.

## 11. WHERE USED
components/owner/ProductForm.js

## 12. TRADEOFFS
+ Reusable and easy to read. - Colours are Tailwind class names, not tokens.

## 13. HOW TO USE
<ProductFormBar step={step} total={5} problem={bad?.note} onBack={goBack} onNext={goNext} showSave={isEdit || step === 5} submitButton={<AddButton>Add product</AddButton>} />

## 14. REUSE IN FUTURE PROJECTS
ProductFormBar.js0

## 15. WHEN SOMETHING GOES WRONG
ProductFormBar.js1

## 16. LINE BY LINE

```js
export default function ProductFormBar({ step, total, problem = '', onBack, onNext, showSave, submitButton, isEdit = false })
```
Props: where we are (step of total), the red words if any, the Back and Next handlers, whether to show the Save/Add button and the button itself (handed in so its look is defined once).

```js
<div className="sticky bottom-0 z-20 -mx-4 mt-5 border-t ...">
```
Pinned to the bottom of the screen. -mx-4 stretches it over the page padding; the soft shadow separates it from the cards.

```js
Step {step} of {total}.{' '} {problem ? ... : isEdit ? ... : 'Nothing is saved until you press Add product.'}
```
The sentence: red when a step needs fixing; in edit mode it says changes are saved with Save changes; otherwise it reminds that nothing is saved yet.

```js
<Link href="/products" ...>Cancel</Link>
```
Cancel is a link back to the list; nothing was saved so there is nothing to undo.

```js
{step > 1 && (<button type="button" onClick={onBack}>Back</button>)}
```
Back appears from step 2.

```js
{!last && (<button type="button" onClick={onNext}>Next</button>)}
```
Next appears until the last step. type=button means it never submits the form.

```js
{showSave && submitButton}
```
The orange Add product / Save changes submit button: only on the last step when adding, on every step when editing.

## 17. IF YOU ONLY READ THIS PART
The bar always shows where you are and what to fix. Next moves, the submit button saves, Cancel leaves without saving.


---

## UPDATE (Week 30 Day 5, smaller sizes)

The page looked too large, so sizes were reduced in this file only (colours, logic and layout unchanged): titles `text-lg` to `text-base`, extra-bold to bold, 2px borders to 1px, card padding `p-5` to `p-4`, and buttons `min-h` 44/48 down to 38/40 (bottom bar buttons are `text-sm`). If something looks too small again, raise it back in this one file; nothing else depends on these numbers.


---

## UPDATE (Week 30 Day 5, same page edges as Products)

The sticky bar now bleeds to the page edge exactly like the Products filter bar (`-mx-4 px-4 sm:-mx-8 sm:px-8`), and the form no longer has a 980px maximum width, so it is as wide as the Products and Orders pages.
