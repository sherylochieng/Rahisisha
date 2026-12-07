**FILE: apps/web/src/lib/costsView.js** (Week 31 Day 2, Add costs quick list)

RELATED FILES
- [costsView.js](../../../src/lib/costsView.js) : the code this guide explains.
- [useAddCosts.md](../hooks/useAddCosts.md) : the hook that calls these rules.
- [AddCostsForm.md](../components/owner/AddCostsForm.md) : the form that shows the words.
- [costs.page.md](../app/costs.page.md) : the server page.
- [costPrice.md](costPrice.md) : costTextToCents (blank is null, never 0).
- [salesView.md](salesView.md) : kes and bestSellerHref.
- [costsView.test.md](../../tests/costsView.test.md) : the checks.
- API twin: apps/api/src/services/costsParams.js (limits that must stay equal).

## WHY THIS FILE EXISTS
Every sentence and decision of the Add costs page is a plain function here, so the page, hook and form stay thin and each rule is testable without a browser.

## WHY IMPORTANT
The page writes money data. "A blank box saves nothing" and "a bad number is never sent" must be provably true.

## DANGER
- Replace `costTextToCents` with `Number()` and a blank box becomes 0: every profit looks perfect.
- Send blank rows and the API stores a cost of nothing.
- Let the page size drift from the API (20) and page numbers lie. Test 8 guards this.

## WHAT IT SOLVES
"Floral dress: 24 past sales will get a cost" and "Type a number like 900".

## SYSTEM DESIGN
Layer: lib (pure functional core). `costs page -> costsApiPath -> API -> costRows -> AddCostsForm -> useAddCosts -> draftsToItems -> api.saveCosts`. In: API answers and what you typed. Out: plain objects and sentences. Never React, fetch or clock. One shop or 10,000: a loop over at most 20 rows.

## SYSTEM DESIGN PRINCIPLE
Functional core / imperative shell; single source of truth for words; DRY (reuses `kes`, `costTextToCents`); validate at the edge.

## RULES
1. Blank is skipped, never 0. 2. A typed value must pass `costTextToCents`, else "Type a number like 900". 3. The sentence counts units sold ("24 sold" is "24 past sales"). 4. Switch OFF says past sales stay as they are. 5. A product with no sizes is told to open the product. 6. Page words are 1 to 1000, else 1.

## DECISIONS
Units, not order lines, so the page numbers agree with the list. Each page saves its own rows.

## TRADEOFFS
English only. Typed drafts are lost when you change page (the page says "save before you go on").

## HOW TO USE (worked example)
```js
const rows = costRows([{ name: 'Floral dress', units: 24, priceCents: 260000, futureReady: true }]);
draftsToItems(rows, { 'Floral dress': '1200' });  // { items: [{ name:'Floral dress', costCents:120000 }], errors:{} }
fillLines(rows, { 'Floral dress': '1200' }, true); // ['Floral dress: 24 past sales will get a cost']
```

## REUSE IN FUTURE PROJECTS
1. Salon app "Add supply costs": rename units to bookings. 2. School fee tracker "Add fees": same draft-to-items rule. Checklist: copy this file and its test, change the nouns and the money formatter. Rahisisha-specific: KES, product names.

## LINE BY LINE
```js
export const COSTS_PAGE_SIZE = 20;
```
Must equal the API's page size. Test 8 compares them.
```js
export function parseCostsPageParams(raw = {}) { ... }
```
Takes the first of a repeated `?page`, trims, accepts only whole numbers 1 to 1000; anything else is page 1.
```js
export function costsHref({ page = 1 } = {})   // '/costs' or '/costs?page=2'
export function costsApiPath({ page = 1 } = {}) // '/costs' or '/costs?page=2'
```
Page 1 leaves the word out (defaults stay out of the address).
```js
export function costRows(items = []) { ... }
```
API rows to what a row shows: name, units, "24 sold · last price KES 2,600", futureReady. A missing list gives `[]`.
```js
export function draftsToItems(rows, drafts) { ... }
```
For each row: trimmed text; blank is skipped; `costTextToCents` null is an error under that product; otherwise `{ name, costCents }`. Output: `{ items, errors }`.
```js
export function fillLines(rows, drafts, backfill) { ... }
```
One sentence per product with a good cost; wording follows the switch.
```js
export function saveSummary(results) { ... }
```
Headline "Saved N products. M past sales now have a cost." and one note per product whose `futureReady` is false, with a link to open it.

## WHEN SOMETHING GOES WRONG
- A correctly typed box is not sent: `costTextToCents` returned null (letter or more than 2 decimals).
- A product stays on the list after saving: its name on the orders differs from the product's name.
- Test 8 fails: someone changed a limit on one side only.

## IF YOU ONLY READ THIS PART
Blank means skip, bad means red words, good means whole cents; sentences say exactly how many past sales will change.
