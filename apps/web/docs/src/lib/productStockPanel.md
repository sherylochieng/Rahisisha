# **apps/web/src/lib/productStockPanel.js**: turn the API sizes into the Update stock choices

*(Week 30 Day 7, Products page on the shared UI kit)*

**RELATED FILES**
- [apps/web/src/lib/productStockPanel.js](../../../src/lib/productStockPanel.js): the code this guide explains.
- [apps/web/src/hooks/useProductVariants.js](../../../src/hooks/useProductVariants.js): loads the sizes and passes them through panelVariants
- [apps/web/src/components/owner/ProductStockPanel.js](../../../src/components/owner/ProductStockPanel.js): decides Update stock or Count stock with isCounted
- [apps/web/src/lib/stockView.js](../../../src/lib/stockView.js): variantChoices reads the {id,label,stock} shape made here
- [apps/web/tests/productStockPanel.test.mjs](../../../tests/productStockPanel.test.mjs): tests these two rules

## WHY THIS FILE EXISTS
The Products page has the product, but the Update stock panel (built for the Stock page) wants a list of sizes shaped {id, label, stock}. The Products API returns sizes in a different shape (option1_value, option2_value). This file converts one into the other, and decides whether the product has been counted yet.

## WHY IMPORTANT
It lets Products reuse the exact same Add / Reduce / Count panel as the Stock page, so stock is changed the same safe way (with a reason and a history line) everywhere.

## DANGER
If the label is built wrongly the owner sees "Stock (3)" instead of "M (3)" and may add stock to the wrong size. If isCounted is wrong, a counted product could be offered the first-count panel, which the API refuses (409 already_counted).

## WHAT IT SOLVES
Real life: Maxi Dress has sizes S, M, L. The Products row opens the panel; this file turns the API sizes into the three choices S, M, L.

## SYSTEM DESIGN
Layer = lib (pure functions, functional core). Flow: Owner phone -> ProductRow -> ProductStockPanel -> useProductVariants -> api.getVariants -> [panelVariants] -> useUpdateStock. In: the GET /products/:id/variants data. Out: [{id,label,stock}]. It must never call the API or touch the DOM. Same cost for 1 or 10,000 shops: one product at a time.

## SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell: the rule is a pure function with plain node tests; the hook is the thin shell. Single source of truth for how a size is named (same " / " join the API uses for history).

## RULES
Label = option1 and option2 joined with " / ", empty when the product has no sizes. Stock is turned into a number. A product with NO size rows is "not counted"; one or more rows means "counted". A missing or odd response gives an empty list, never a crash.

## WHY IT IS USED
useProductVariants calls panelVariants; ProductStockPanel calls isCounted. Without it each would repeat the mapping.

## PRACTICAL EXAMPLE
panelVariants({ variants:[{id:"a",option1_value:"M",option2_value:"Red",stock:3}] }) -> [{id:"a",label:"M / Red",stock:3}]

## DECISIONS
Why not change the API: it already serves the product form. Why not reuse sizesFromApi: it builds a form table, not panel choices.

## WHERE USED
useProductVariants.js, ProductStockPanel.js, tests/productStockPanel.test.mjs.

## TRADEOFFS
Gain: one safe stock panel for both pages. Cost: one small extra request when the panel opens (it loads the sizes then, not for every row).

## HOW TO USE
const variants = panelVariants(res.data); const counted = isCounted(variants);

## REUSE IN FUTURE PROJECTS
1) A farm produce marketplace: a crate has variants by weight; reuse to feed a "receive stock" panel. 2) A salon product shelf: same idea for bottle sizes. Copy this file and its test; rename the option fields to match your API. Rahisisha specific: option1/option2 names. General: the shape and the counted rule.

## WHEN SOMETHING GOES WRONG
Symptom: the panel offers "Stock (3)" for a product with sizes. Cause: the labels are empty (option fields missing). Where: this file and the API response. Fix: check option1_value in the response. Symptom: Count stock offered for a counted product: the list came back empty; check the request failed quietly.

## EXPLAINED PIECE BY PIECE
panelVariants maps each API size into {id,label,stock}. isCounted says whether any size rows exist.

## LINE BY LINE

```js
const list = set && Array.isArray(set.variants) ? set.variants : [];
```
Takes the sizes array if there is one, otherwise an empty list. Real life: the request returned nothing, so the panel shows the first-count form instead of crashing.

```js
label: [v.option1_value, v.option2_value].filter(Boolean).join(' / ')
```
Joins the size words that exist. 'M' and 'Red' become 'M / Red'; a plain product (no words) becomes an empty label.

```js
stock: Number(v.stock) || 0
```
Makes sure the stock is a number; a missing value counts as 0.

```js
return Array.isArray(variants) && variants.length > 0;
```
One or more size rows means the product has been counted.

## IF YOU ONLY READ THIS PART
Sizes in, {id,label,stock} out; no size rows means not counted.
