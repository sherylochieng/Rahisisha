# costPrice.js: the cost and profit rules

**File:** `apps/web/src/lib/costPrice.js`
**Guide:** `apps/web/docs/src/lib/costPrice.md`
**Added:** Week 30 Day 7 (Batch C2, web part)

**RELATED FILES**
- [costPrice.js](../../../src/lib/costPrice.js): the code this guide explains
- [costPrice.test.md](../../tests/costPrice.test.md): guide to the tests
- [sizesTable.js](../../../src/lib/sizesTable.js) and [its guide](sizesTable.md): reads and saves costs using these rules
- [optionsBuilder.js](../../../src/lib/optionsBuilder.js) and [its guide](optionsBuilder.md): `setRowField` marks a typed cost as touched
- [CostPriceBox.js](../../../src/components/owner/CostPriceBox.js) and [its guide](../components/owner/CostPriceBox.md): draws the box and the profit line
- [kesToCents.js](../../../src/lib/kesToCents.js) and [centsToKes.js](../../../src/lib/centsToKes.js): the only money converters
- [variants.service.md (API)](../../../../api/docs/src/services/variants.service.md): the API rule this file matches (left out keeps, null clears, number sets)

## WHY THIS FILE EXISTS
The API can store what each size costs the shop. The screens need small shared rules about that cost: is the typed text an amount, which cost does a size use when its own box is empty, how much profit is that, and is there even a size row to hold it. They live here once so the product form, the sizes builder and the older sizes table never disagree (DRY).

## WHY IMPORTANT
Profit is only as good as the cost behind it. A blank turned into 0, a comma turned into a decimal, or a cost wiped by an unrelated save all give wrong profit with no error message.

## DANGER
- Money is whole cents only. Never floating point shillings.
- Empty means "not set". Only a typed `0` means zero.
- The cost is private. Nothing here may be used on a page buyers see.
- Changing how an empty box is read can make old products show fake profit or lose costs.

## WHAT IT SOLVES (real life)
You type 900 as the cost and 1500 as the price. The screen says "Profit per item: KES 600 (40%)". Your XL costs 1,100, so you type 1100 in that row only. S and M use 900 without you typing it.

## SYSTEM DESIGN
- Layer: lib, pure functions (functional core). No React, no network.
- Flow: `owner types -> CostPriceBox / size row -> costPrice.js rules -> sizesTable.sizesToBody -> api.saveVariants -> PUT /v1/products/:id/variants -> variants.service -> Postgres product_variants.cost_cents`
- In: typed text and the sizes state. Out: booleans, cents, small objects, the next sizes state.
- Must never: call the network, read the DOM, show a cost to a buyer, or do money with floating point.
- 1 shop vs 10,000 shops: stateless, nothing to scale. Bad input gives a safe answer and never throws.
- Depends on it: `sizesTable.js`, `CostPriceBox.js`, `OptionsBuilder.js`, `SizesTable.js`.

## SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell. DRY. Single source of truth (`kesToCents` is the only way text becomes cents). Least privilege.

## RULES
1. Blank cost text means not set (the API gets `null`), never 0.
2. A typed cost is a normal amount, 0 or more, at most 2147483647 cents.
3. A size with an empty cost box uses the product cost box (same habit as "Different price").
4. Costs are only sent when the owner touched a cost box (`costTouched`). Otherwise the API keeps what it has.
5. A product with no counted stock has no size row, so a cost cannot be stored (`costCanBeSaved`).

## DECISIONS
- Blank = "same as the product cost" copies the existing price pattern, so owners learn one habit. Rejected: copying the product cost into every row box.
- A touched flag instead of always sending, so a stock count from the Stock page never rewrites costs.
- Margin is profit divided by price, as a whole percent.

## TRADEOFFS
Gain: one reading of "cost" everywhere. Cost: a size with no cost of its own takes the product cost when you save after touching a cost box. If owners want some sizes to stay unset, add a "no cost" choice per row.

## LINE BY LINE
```js
export const MAX_COST_CENTS = 2147483647;
```
The biggest number the database INTEGER holds. The API uses the same number. Real life: stops 99999999999 from ever reaching the server.

```js
export function isCostText(text) {
  const t = String(text ?? '').trim();
  if (t === '') return true;
  const cents = kesToCents(t);
  return cents !== null && cents <= MAX_COST_CENTS;
}
```
Blank is fine (not set). Otherwise it must be an amount `kesToCents` accepts and small enough. `'1,200'` true, `'12a'` false, `'-5'` false.

```js
export function costTextToCents(text) { ... }
```
Same checks, but returns the cents (`'900'` gives 90000) or `null` for blank or wrong. Why `null`: that is how the API says "not set". A blank must never become 0.

```js
export function formatKes(cents) { ... }
```
Cents to screen text with thousands commas: 90000 gives `900`, 123450 gives `1,234.50`. Only whole-number maths (`Math.floor`, `%`).

```js
export function profitInfo(priceText, costText) { ... }
```
Returns `null` until the price and the cost are both real amounts (and the price is above 0). Then `profitCents = price - cost` and `marginPercent = round(profit / price * 100)`. Three kinds: `profit` ("Profit per item: KES 600 (40%)"), `zero` (cost equals price) and `loss` ("The cost is higher than the price: you lose KES 100 on each one."). A loss is a calm message, not an error, because selling at a loss can be on purpose.

```js
export function rowCostText(sizes, row) { ... }
```
The cost a size really uses: its own box if filled, else the product box, else empty.

```js
export function modeCostText(costsInCents) { ... }
```
When an existing product is opened: the cost most sizes share becomes the product box. Ties go to the first seen. `[90000, 90000, 110000, null]` gives `900`. Only sizes with a different cost show their own number.

```js
export function setProductCost(sizes, text) { return { ...sizes, productCost: text, costTouched: true }; }
export function setRowCost(sizes, key, text) { ... }
```
Typing in a box. They return a NEW sizes state (never change the old one) and set `costTouched` so the save sends costs. A row is found by its `key`, never by position.

```js
export function costCanBeSaved(sizes) { ... }
```
Choices on: needs at least one row. One kind only: needs a stock number (that creates the one row). Otherwise the product has no size row, so the cost box waits.

## HOW TO USE
```js
import { profitInfo, setProductCost } from '../lib/costPrice';
const next = setProductCost(sizes, '900');   // pass to setSizes
profitInfo('1500', '900').text;              // "Profit per item: KES 600 (40%)"
```

## REUSE IN FUTURE PROJECTS
1. Salon booking app: "materials cost" per service. Copy `costPrice.js`, `kesToCents.js`, `centsToKes.js`, `costPrice.test.mjs`; rename `costTextToCents` to `materialsCostCents`; keep `profitInfo`. First test to run: the copied test file.
2. Farm produce marketplace: "buying price per kg" per crop. Same file; "size row" becomes "grade row".
Specific to Rahisisha: shillings text, size rows. General: blank = not set, touched flag, profit and margin.

## WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| No profit line | price or cost blank or not an amount | the two boxes | type real amounts |
| A cost did not save | no counted stock, or no cost box touched | `costCanBeSaved`, `costTouched` | answer the stock question; type in a cost box |
| Costs vanished after a stock count | a save sent `costCents: null` without a touch | `costPart` in sizesTable.js | costs must be left out unless touched |
| Test "blank is not zero" fails | a blank became 0 | `costTextToCents` | fix the function, never the test |

## IF YOU ONLY READ THIS PART
Blank means not set. A touched cost box sends costs, an untouched one sends nothing. A size's empty cost box means "same as the product box". Profit = price minus cost, margin is of the price.
