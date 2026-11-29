# quickStock.js: the rules of the quick stock panel

**FILE:** `apps/web/src/lib/quickStock.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [quickStock.md](quickStock.md) (its guide) · [sizesTable.js](../../../src/lib/sizesTable.js) (sizesFromApi, sizesToBody, validateSizes, rowStatus, MAX_STOCK; imported here) · [useQuickStock.js](../../../src/hooks/useQuickStock.js) (uses this file; does the two API calls) · [api.js](../../../src/lib/api.js) (getVariants and saveVariants) · `apps/web/src/components/owner/StockPanel.js` (will draw the boxes in 2b) (created in step 2b, so not a link yet) · [quickStock.test.mjs](../../../tests/quickStock.test.mjs) (15 tests of this file) · [variants.service.js](../../../../api/src/services/variants.service.js) (the API that saves the table)

## 1. WHY THIS FILE EXISTS
After a sale or a delivery the owner only needs to correct a number. The "Update stock" panel inside a product row does
that without opening the whole form. This file holds the rules of that panel: what boxes to show, what is valid,
and exactly what to send, reusing the full form's own rules (lib/sizesTable.js).

## 2. WHY IMPORTANT
The stock panel saves through the same PUT /products/:id/variants that replaces the WHOLE table. A mistake here could
wipe prices or choices while "just fixing a number". The rules here guarantee that only stock numbers change.

## 3. DANGER
1. applyQuickStock must keep every other field (ids, updatedAt, names, prices). Losing an id makes the API treat a
   row as new and drop the old one with its history (test 5 guards it).
2. Validation must use validateSizes (the form's rule), not a second copy: two screens must never disagree.
3. A blank number on a CHOICE must be refused (it would become "unknown"); a blank on a plain product is allowed
   (it means "not counted").

## 4. WHAT IT SOLVES
Real life: 3 red blouses sold. The owner opens Update stock on the Blouse row, presses minus three times on
"M, Red / Checked", presses Save. Only that stock number is sent; the price of 250 stays exactly as it was.

## 5. SYSTEM DESIGN
Layer: lib (pure). Flow:
  GET /products/:id/variants -> sizesFromApi -> quickStockModel -> boxes on screen -> applyQuickStock -> validateQuickStock
    -> quickStockBody -> PUT /products/:id/variants      (the two API calls live in hooks/useQuickStock.js)
In: the screen state (sizesFromApi shape) and { key: text } values. Out: models, values, errors, the PUT body.
Must never: call the API or React. Depended on by: hooks/useQuickStock.js. Scale: at most 30 rows (API limit).
Bad input: errors beside the box, never a crash. Two phones at once: the API's updatedAt check refuses the stale save.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell (pure rules here, network in the hook). Single source of truth: validation and the
body come from sizesTable.js. Defence in depth: this file checks, then the API checks again.

## 7. RULES
1. Only stock numbers change. 2. Digits only, 0 to 100000, whole numbers. 3. + and - never go below 0 or above the
limit; blank counts as 0 for the buttons. 4. Pure: never change the object passed in (return a new one).

## 8. WHY IT IS USED
hooks/useQuickStock.js uses every function here; the StockPanel component (2b) draws the result.

## 9. PRACTICAL EXAMPLE
quickStockModel(sizesFromApi(api)) -> { kind:'rows', items:[{ key:'row-1', label:'S, Red / Checked', value:'3' }, ...] }
applyQuickStock(sizes, { 'row-1': '1' }) -> the same sizes with row-1 stock '1'.
bumpValue('', 1) -> '1'.  cleanTyped('1,200 pcs') -> '1200'.

## 10. DECISIONS
- The panel reads the product fresh every time it opens, then PUTs the whole table back with only stock changed. No new
  API endpoint was added: the existing one already does exactly this safely (with updatedAt checks).
- A product with option names but no rows shows "needs choices" (add them on Edit) instead of inventing rows.
- Row labels are "S, Red / Checked": the same words the owner chose in the form.

## 11. WHERE USED
hooks/useQuickStock.js. Tests: tests/quickStock.test.mjs.

## 12. TRADEOFFS
+ No new API, same safety as the form. - Sends the whole table for a one-number change; fine for at most 30 rows.

## 13. HOW TO USE
  const sizes = sizesFromApi(res.data);
  const model = quickStockModel(sizes);                       // what boxes to draw
  const values = initialValues(model);                        // { key: '3', ... }
  const check = validateQuickStock(sizes, { ...values, [k]: '' });   // { ok:false, errors:{ [k]: 'Enter a whole number...' } }
  const body = quickStockBody(sizes, values);                 // body for PUT /products/:id/variants

## 14. REUSE IN FUTURE PROJECTS
(a) A pharmacy app: quick "restock" of batch quantities from a list. (b) A salon: quick "slots left" per class. Copy
quickStock.js, point it at your own table state and validator. Snippet: const body = quickStockBody(state, edits).
Copy checklist: this file, its test, and the table-state helpers it imports. Rahisisha-specific: stock words and the
100000 limit. General: "change one field, keep the rest, validate with the form's rule".

## 15. WHEN SOMETHING GOES WRONG
- Prices or choices change after a stock save: applyQuickStock stopped spreading the row (test 5 fails).
- "Save stock" is lit with nothing changed: isDirty compares the wrong values.
- A box accepts letters: cleanTyped lost its digit filter.
- The API answers 409/400: someone changed the product meanwhile; the hook shows the message and keeps the panel open.

## 16. LINE BY LINE
### quickStockModel
```js
export function quickStockModel(sizes) { ... }
```
`sizes` is the screen state from `sizesFromApi`. With choices (`hasOptions` and rows) it returns `{ kind: 'rows', items }` with one item per row: `{ key: row.key, label, value }`. With option names but no rows: `{ kind: 'needs-choices', items: [] }`. Without choices: `{ kind: 'plain', items: [{ key: PLAIN_KEY, label: 'In total', value }] }` (the value is `''` when the product was never counted).

### rowLabel
Joins the two choice words with `, ` ("S, Red / Checked"); a row with no words is "Choice".

### initialValues
`{ key: value }` for every item: the starting text of each box.

### applyQuickStock
Returns a NEW `sizes`. Plain product: replaces `plainStock`. Product with choices: for each row whose `key` is in `values`, `{ ...row, stock }`; every other field of the row (id, updatedAt, names, price) is kept by the spread. A key that is not in the product is ignored.

### validateQuickStock
Runs the form's own `validateSizes` on the applied sizes and keeps only the stock errors, as `{ key: message }`. A blank choice is an error; a blank plain product is fine (means not counted).

### quickStockBody
`sizesToBody(applyQuickStock(...))`: exactly the body the form would send, with only stock changed.

### isDirty
True when any box differs from the loaded value. The Save button uses it.

### bumpValue and cleanTyped
`bumpValue(text, delta)`: reads a whole number (blank or junk counts as 0), adds `delta`, keeps it between 0 and `MAX_STOCK`, returns text. `cleanTyped` removes everything that is not a digit and keeps at most six.

### choiceStatus
Uses the form's `rowStatus` and returns it only for low or sold out (tone not `ok`), so the panel can show a small "Low" or "Sold out" word beside a box while typing.

## 17. IF YOU ONLY READ THIS PART
`quickStock.js` lets the owner fix stock numbers fast and safely: it decides what boxes to show, checks the numbers with the form's own rule, and builds a body where ONLY stock changed. Everything else about the product is carried through untouched.
