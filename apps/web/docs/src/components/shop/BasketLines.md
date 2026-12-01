**FILE: apps/web/src/components/shop/BasketLines.js**

## RELATED FILES

- [apps/web/src/components/shop/BasketLines.js](../../../../src/components/shop/BasketPanel.js) the code itself
- [apps/web/src/components/shop/BasketPanel.js](../../../../src/components/shop/BasketPanel.js) pop-up, shows all lines
- [apps/web/src/components/shop/CheckoutForm.js](../../../../src/components/shop/CheckoutForm.js) checkout, folds after 3
- [apps/web/src/components/shop/CartProvider.js](../../../../src/components/shop/CartProvider.js) items, setQty, remove
- [apps/web/src/lib/basketPanel.js](../../../../src/lib/basketPanel.js) names, totals, minus/plus and fold rules
- [apps/web/tests/basketFold.test.mjs](../../../../tests/basketFold.test.mjs) tests the fold rules

## WHY THIS FILE EXISTS

The editable list of basket lines (photo, name, - n +, Remove, line total) used to live inside the pop-up. Checkout needs the same list, so it is one shared component.

## WHY IMPORTANT / DANGER

A bug here edits the basket in two places. "-" at 1 must remove; "+" must stop at 50 (the server refuses more). Prices shown are for display only: the server re-prices when the order is created.

## SYSTEM DESIGN

Component layer. Page -> BasketLines -> useCart -> localStorage. `foldAfter={null}` shows everything (pop-up); `foldAfter={3}` folds the rest behind "Show N more items" (checkout). Defence in depth: the server re-prices and checks stock on Pay.

## HOW TO USE (worked example)

```js
<BasketLines foldAfter={3} />            // checkout
<BasketLines foldAfter={null} className="px-4" />  // pop-up
```

## REUSE IN FUTURE PROJECTS

Salon app: "services in this booking". Farm app: the produce box. Copy this file and the lib rules, swap `useCart` for your own list state.

## LINE BY LINE

`const { items, setQty, remove } = useCart();` the shared basket. `const [expanded, setExpanded] = useState(false);` has the shopper opened the folded part. `visibleLines(items, expanded, foldAfter)` the lines to draw; `hiddenCount(...)` how many are tucked away; `canFold` is true only when there are more lines than `foldAfter`, so the button also appears as "Show fewer items" after opening. Each `<li>` is keyed by `lineKey(productId, variantId)` so "dress M" and "dress L" are two rows. The "-" button calls `remove` when `minusAction(line)` says 'remove' (quantity 1), otherwise `setQty(quantity-1)`. "+" is disabled by `plusDisabled(line)` at 50. `variantId ?? null` keeps products without sizes working. Props: `foldAfter` (number or null), `className` (outer wrapper classes).

## WHEN SOMETHING GOES WRONG

| Symptom | Cause | Fix |
|---|---|---|
| Lines do not update | page is outside CartProvider | wrap the page |
| Two rows for one product | lineKey changed | keep product+size key |
| No fold button | 3 or fewer lines | expected |

## IF YOU ONLY READ THIS PART

One list component, two places: pop-up shows all, checkout folds after 3.
