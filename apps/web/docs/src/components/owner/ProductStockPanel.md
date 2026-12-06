# **apps/web/src/components/owner/ProductStockPanel.js**: the stock panel under a product card

*(Week 30 Day 7, Products page on the shared UI kit)*

**RELATED FILES**
- [apps/web/src/components/owner/ProductStockPanel.js](../../../../src/components/owner/ProductStockPanel.js): the code this guide explains.
- [apps/web/src/hooks/useProductVariants.js](../../../../src/hooks/useProductVariants.js): loads the sizes
- [apps/web/src/lib/productStockPanel.js](../../../../src/lib/productStockPanel.js): isCounted picks which panel
- [apps/web/src/components/owner/UpdateStockPanel.js](../../../../src/components/owner/UpdateStockPanel.js): the Add / Reduce / Count tabs, reused as is
- [apps/web/src/components/owner/CountStockPanel.js](../../../../src/components/owner/CountStockPanel.js): the first-count form, reused as is
- [apps/web/src/hooks/useUpdateStock.js](../../../../src/hooks/useUpdateStock.js): state for the tabs
- [apps/web/src/hooks/useCountStock.js](../../../../src/hooks/useCountStock.js): state for the first count
- [apps/web/src/components/shared/OpenPanel.js](../../../../src/components/shared/OpenPanel.js): the blue frame for loading and error messages
- [apps/web/src/components/owner/ProductRow.js](../../../../src/components/owner/ProductRow.js): opens this panel under the card

## WHY THIS FILE EXISTS
On the Stock page the Update stock panel already exists. The Products page needs the same panel under a product card. This component loads the sizes, then shows the right panel (tabs for a counted product, first count for a new one).

## WHY IMPORTANT
One panel, two pages: stock changes made from Products get the same safety (reasons, history lines, no negative stock) as from Stock.

## DANGER
If this showed the wrong panel, an owner could try to count a product twice (the API refuses, 409) or be unable to add stock to a counted one. If it did not close after saving, the old numbers would stay on screen.

## WHAT IT SOLVES
Real life: you tap Count stock on Sandals; the blue panel asks how many are on the shelf. Tap Update stock on Maxi Dress and you get Add, Reduce, Count.

## SYSTEM DESIGN
Layer = component (thin shell). Flow: Owner phone -> ProductRow -> [ProductStockPanel] -> useProductVariants + useUpdateStock/useCountStock -> API stock routes -> Postgres. In: product, onSaved, onClose. Out: JSX. It must never change stock itself; the hooks do.

## SYSTEM DESIGN PRINCIPLE
Reuse over rebuild (DRY): the panels and hooks are unchanged. Composition: the same panel gets a different close action from its parent.

## RULES
While loading show one line; on failure show the message and say to close and reopen; once ready show the tabs panel if the product has size rows, else the first-count panel. After a successful save: refresh the list and close the panel. The X and Cancel buttons close the panel.

## WHY IT IS USED
ProductRow opens it when the owner taps Update stock, Count stock or the red Restock strip button.

## PRACTICAL EXAMPLE
<ProductStockPanel product={product} onSaved={refresh} onClose={() => setPanel(null)} />

## DECISIONS
Why not edit the panels: they work and are tested on Stock. Why override toggle with onClose: the panels close through a toggle that belongs to the Stock row; here the parent decides.

## WHERE USED
ProductRow.js.

## TRADEOFFS
Gain: no duplicate stock UI. Cost: both hooks run even though only one panel shows (React rules), a few cheap state variables.

## HOW TO USE
Render it only while the panel is open: {panel === "stock" && <ProductStockPanel product={product} onSaved={refresh} onClose={close} />}.

## REUSE IN FUTURE PROJECTS
1) A salon app: reuse one "adjust product stock" panel on both the shelf page and the services page. 2) A farm marketplace: the same panel for crates. Copy checklist: this component, the two panels, the two hooks, api.js calls. First test: node --test tests/productStockPanel.test.mjs.

## WHEN SOMETHING GOES WRONG
Symptom: nothing happens after Save. Cause: the API refused (for example "You only have 3, so you cannot reduce by 5"). Where: the red message inside the panel. Fix: change the number. Symptom: loading never ends: the variants request failed or is stuck; reopen.

## EXPLAINED PIECE BY PIECE
ProductStockPanel handles loading and failed. LoadedPanel runs the hooks and picks the right panel. closeable() swaps the panels toggle for the parents close.

## LINE BY LINE

```js
const { phase, variants, message } = useProductVariants(product.id);
```
Starts loading this product's sizes as soon as the panel exists.

```js
if (phase === 'loading') { return <OpenPanel ...> }
```
While waiting, show one line in the blue frame, so opening the panel never looks broken.

```js
if (phase === 'failed') { ... }
```
Shows the plain error and tells the owner to close and reopen.

```js
function LoadedPanel(...)
```
A separate component because the two hooks need the sizes from their first run.

```js
const done = () => { onSaved(); onClose(); };
```
After saving: refresh the list (numbers and tags change) and close the panel.

```js
const update = useUpdateStock(...); const count = useCountStock(...);
```
Both are created every time (a React rule). Only one panel is shown.

```js
const closeable = (hook) => ({ ...hook, toggle: onClose });
```
The panels close via toggle. Replacing toggle lets the product row decide when it closes.

```js
return counted ? <UpdateStockPanel/> : <CountStockPanel/>;
```
A counted product gets Add / Reduce / Count; a never-counted one gets the first count.

## IF YOU ONLY READ THIS PART
Load sizes, show Update stock tabs or the first count, close after saving.
