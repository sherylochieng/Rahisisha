# CostPriceBox.js: the one "Cost price" box

**File:** `apps/web/src/components/owner/CostPriceBox.js`
**Guide:** `apps/web/docs/src/components/owner/CostPriceBox.md`
**Added:** Week 30 Day 7 (Batch C2, web part)

**RELATED FILES**
- [CostPriceBox.js](../../../../src/components/owner/CostPriceBox.js): the code
- [costPrice.js](../../../../src/lib/costPrice.js) and [its guide](../../lib/costPrice.md): every rule it uses
- [ProductForm.js](../../../../src/components/owner/ProductForm.js) and [its guide](ProductForm.md): draws it under the price
- [OptionsBuilder.js](../../../../src/components/owner/OptionsBuilder.js) and [its guide](OptionsBuilder.md): the per-size cost boxes
- [formParts.js](../../../../src/components/shared/formParts.js): `inputClass` and `FieldError`
- [costPriceLayout.test.md](../../../tests/costPriceLayout.test.md): guards this file's wording

## WHY THIS FILE EXISTS
Owners need one place to say what an item cost them. This box fills every size and shows the profit per item as you type.

## WHY IMPORTANT
It asks for private business numbers. If it is confusing or forced, nobody fills it in and the profit pages that come next have nothing to show.

## DANGER
- It must stay optional.
- It must never appear on a page buyers see.
- Its value lives in `sizes.productCost`. A second copy in its own `useState` would show a number that is never saved.

## WHAT IT SOLVES (real life)
You type 900 under the price 1500 and read "Profit per item: KES 600 (40%)". If you typed 1500 as the cost, it says there is no profit and you catch the mistake before saving.

## SYSTEM DESIGN
Layer: component, a thin shell. `owner types -> onChange(setProductCost(sizes, text)) -> ProductForm sizes state -> sizesToBody -> API`. It never saves, never calls the network and never decides money rules. One text box, so nothing grows with the number of shops.

## SYSTEM DESIGN PRINCIPLE
Thin component, rules in a pure lib. Single source of truth: the box reads and writes `sizes`, the same state the save reads.

## RULES
1. Optional, and it says so.
2. Never switched off for want of stock: you type price, then cost, then stock. While no stock is counted, the helper line says the cost is saved together with the stock.
3. Profit line only when price and cost are both real amounts.
4. A loss is shown in warning colours, not as an error.

## DECISIONS
Placed under the price (a money question), not in the stock card. The profit line is one plain sentence, not a chart.

## TRADEOFFS
Gain: one number fills every size. Cost: on a new product the cost is only stored once you say how many you have; it waits in the form until then.

## LINE BY LINE
```js
const usable = costCanBeSaved(sizes);
```
Is there a size row, or a stock number for a one-kind product? If not, the box waits.

```js
const profit = profitInfo(price, sizes.productCost);
```
Price minus cost, or `null` while either is blank or not an amount.

```js
const profitClass = profit && profit.kind === 'profit' ? 'text-green-800' : 'text-orange-800';
```
Calm green for profit, warning orange for zero or a loss.

```js
onChange={(e) => onChange(setProductCost(sizes, e.target.value))}
```
Typing builds the next `sizes` (with `costTouched` on) and hands it to the parent.

```js
disabled={disabled || !usable}
```
Off only while the form is saving. It is NOT switched off when there is nowhere to store a cost yet (an earlier version did that and blocked the natural order price, cost, stock). `usable` now only changes the helper line.

```js
aria-describedby={error ? 'cost-price-error' : 'cost-price-help'}
```
Screen readers read the error if there is one, else the helper line. The profit sentence has `role="status"` so a screen reader announces it when it changes.

## HOW TO USE
```jsx
<CostPriceBox sizes={sizes} onChange={setSizes} price={price} disabled={saving} error={sizeErrors.productCost} />
```

## REUSE IN FUTURE PROJECTS
1. Salon booking app: label "Materials cost", under the service price. Copy this file and `costPrice.js`.
2. Farm marketplace: "Buying price per kg" under the selling price.
Checklist: `CostPriceBox.js`, `costPrice.js`, `formParts.js`, both test files.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Cost did not save | no counted stock, so no size row to hold it | `costCanBeSaved` | count the stock, then save again |
| Typing does nothing | parent did not pass `setSizes` as `onChange` | ProductForm | pass it |
| No profit line | price empty or not an amount | the price box | type the price |

## IF YOU ONLY READ THIS PART
One optional private box under the price. It writes into `sizes`, shows profit, and keeps the cost in the form until a stock row exists.
