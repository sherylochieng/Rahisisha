# **apps/web/src/hooks/useProductVariants.js**: load one products sizes when its stock panel opens

*(Week 30 Day 7, Products page on the shared UI kit)*

**RELATED FILES**
- [apps/web/src/hooks/useProductVariants.js](../../../src/hooks/useProductVariants.js): the code this guide explains.
- [apps/web/src/lib/productStockPanel.js](../../../src/lib/productStockPanel.js): panelVariants shapes the answer
- [apps/web/src/lib/api.js](../../../src/lib/api.js): api.getVariants makes the request
- [apps/web/src/components/owner/ProductStockPanel.js](../../../src/components/owner/ProductStockPanel.js): the only user: shows loading, error or the panel
- [apps/web/tests/productStockPanel.test.mjs](../../../tests/productStockPanel.test.mjs): tests the pure shaping rule (the hook is a thin shell)

## WHY THIS FILE EXISTS
A product row only knows the product, not its sizes. When the owner opens the stock panel, something must fetch the sizes. This hook does that one job and tells the panel whether it is loading, failed or ready.

## WHY IMPORTANT
It keeps the list fast: sizes load only for the row the owner opens, not for all 20 rows on the page.

## DANGER
If it fetched for every row, one page view would send 20 extra requests. If it forgot to cancel, a slow answer could update a panel that has already closed (a React warning and stale numbers).

## WHAT IT SOLVES
Real life: you tap Update stock on Maxi Dress; for a moment it says "Loading the current numbers..." then the tabs appear.

## SYSTEM DESIGN
Layer = custom hook (imperative shell). Flow: ProductRow -> ProductStockPanel -> [useProductVariants] -> api.getVariants -> GET /v1/products/:id/variants -> Postgres (shop-isolated by RLS). In: productId. Out: { phase, variants, message }. It never renders anything. One request per opened panel.

## SYSTEM DESIGN PRINCIPLE
Single responsibility (fetching only); the shaping rule lives in a pure lib file; cleanup on unmount prevents stale updates.

## RULES
Starts in phase "loading". On success phase "ready" with shaped variants. On failure phase "failed" with a plain message. The effect cancels its result if the panel closes first.

## WHY IT IS USED
ProductStockPanel is the only caller. A hook (not inline code) so the component stays a thin shell and the loading rules can be reused.

## PRACTICAL EXAMPLE
const { phase, variants, message } = useProductVariants(product.id);

## DECISIONS
Why on mount and not on page load: speed. Why a hook: the same loading pattern repeats in other panels (Sales, Orders) later.

## WHERE USED
ProductStockPanel.js.

## TRADEOFFS
Gain: no wasted requests. Cost: a brief loading moment when the panel opens.

## HOW TO USE
Call it inside a component that only mounts when the panel is open: const { phase, variants, message } = useProductVariants(productId); show a loading line while phase is "loading", the message when "failed", and the panel when "ready".

## REUSE IN FUTURE PROJECTS
1) A salon app: load a clients past bookings only when their card opens. 2) A school fee tracker: load a students payments on tap. Snippet: const { phase, data } = useLoadOnOpen(studentId). Copy checklist: this hook, the api call, a test for the shaping function.

## WHEN SOMETHING GOES WRONG
Symptom: the panel says "Could not load the stock". Cause: the request failed (offline, or the session expired). Where: browser network tab for /variants. Fix: close and reopen the panel; log in again if the session ended.

## EXPLAINED PIECE BY PIECE
State for phase, variants and message; an effect that fetches once per product and ignores the answer if the panel closed; returns the three values.

## LINE BY LINE

```js
const [phase, setPhase] = useState('loading');
```
Three possible states. It starts as loading because the component only exists while the panel is open.

```js
let cancelled = false;
```
A flag for this one request. If the owner closes the panel first, the cleanup sets it true and the late answer is thrown away.

```js
const res = await api.getVariants(productId);
```
Asks the API for this product's sizes. The API only returns the signed-in shop's data.

```js
setVariants(panelVariants(res.data)); setPhase('ready');
```
Shapes the answer into {id,label,stock} and tells the panel it can draw.

```js
setMessage(err?.message || '...'); setPhase('failed');
```
On any failure: a plain sentence for the owner and the failed state.

```js
return () => { cancelled = true; };
```
Cleanup when the panel closes or the product changes.

```js
return { phase, variants, message };
```
What the panel needs, nothing more.

## IF YOU ONLY READ THIS PART
Fetch one products sizes when its panel opens; report loading, failed or ready.
