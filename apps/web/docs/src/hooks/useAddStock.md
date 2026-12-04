**FILE: apps/web/src/hooks/useAddStock.js** (Week 30 Day 5, Batch C1)

## RELATED FILES
- [apps/web/src/hooks/useAddStock.js](../../../src/hooks/useAddStock.js) (the code)
- [apps/web/src/lib/stockView.js](../../../src/lib/stockView.js) and [guide](../lib/stockView.md) (the rules it calls)
- [apps/web/src/lib/api.js](../../../src/lib/api.js) (`api.addStock`) and [guide](../lib/api.md)
- [apps/web/src/lib/quickStock.js](../../../src/lib/quickStock.js) (`cleanTyped`)
- [apps/web/src/components/owner/StockRow.js](../../../src/components/owner/StockRow.js) (owns it) and [AddStockPanel.js](../../../src/components/owner/AddStockPanel.js) (draws it)
- [apps/web/tests/stockView.test.mjs](../../../tests/stockView.test.mjs) (tests of the rules)
- API: POST /v1/stock/variants/:variantId/add (apps/api/src/controllers/stock.controller.js)

## WHY THIS FILE EXISTS
The Add stock form has state: open, which size, how many, note, saving, error. This hook holds that state and makes the API call so the component only draws. Real life: the receiving desk for one product.

## WHY IMPORTANT / DANGER
It changes real stock. It must not send an unchecked number, must ignore a second tap while saving, and must call `onAdded` so the page refreshes (otherwise the old number stays and she adds the delivery twice).

## WHAT IT SOLVES
Handbag has 2. Amina taps Add stock, types 10, sees "Stock goes from 2 to 12.", presses Save. The form closes and the row says 12.

## SYSTEM DESIGN
Layer: hook (imperative shell). `AddStockPanel -> useAddStock -> checkAddQuantity -> api.addStock -> API -> Postgres`, then `onAdded() -> router.refresh()`. In: `variants`, `onAdded`. Out: state and actions. Never: draw, or decide what a good number is. Two taps at once: guarded by the `saving` phase here, and the API does an atomic `stock = stock + n`, so even two real requests add correctly. Principles: functional core / imperative shell, single responsibility, idempotent guard.

## LINE BY LINE
```js
const choices = useMemo(() => variantChoices(variants), [variants]);
```
The dropdown items, recomputed only when the sizes change.
```js
const [variantId, setVariantId] = useState(null);
const chosen = choices.find((c) => c.id === variantId) ?? choices[0] ?? null;
```
`null` means "the first size". After a refresh, a stale id can never leave nothing selected: it falls back to the first.
```js
const check = checkAddQuantity(quantityText);
const after = check.ok && chosen ? afterAddText(chosen.stock, check.quantity) : '';
```
Pure checks on every render; `after` is empty until the number is good.
```js
const toggle = useCallback(...)
```
Opens or closes and clears what was typed so reopening starts fresh.
```js
const setQuantity = (text) => { setQuantityText(cleanTyped(text)); setError(''); }
```
Digits only; typing clears an old error.
```js
const submit = useCallback(async () => { if (phase === 'saving' || !chosen) return; ...
```
Ignores a second tap. A bad number sets the message and stops. Otherwise `api.addStock(chosen.id, { quantity, note? })`. Success: close, clear, `onAdded()`. Failure: stay open with what she typed and show `err.details.quantity` (the API's own words) or `err.message`.
Returns `{ open, choices, chosen, quantityText, note, after, error, saving, toggle, submit, setQuantity, setNote (cut at 200), pickVariant }`.

## HOW TO USE
```js
const add = useAddStock({ variants: item.variants, onAdded: () => router.refresh() });
<button onClick={add.toggle}>Add stock</button>
{add.open && <AddStockPanel add={add} productName={item.name} />}
```

## REUSE IN FUTURE PROJECTS
1. Pharmacy "receive delivery": pass the batches as `variants`, swap `api.addStock`.
2. Farm marketplace "harvest in": same; change the words in stockView.
Copy checklist: this hook, stockView.js, quickStock.js `cleanTyped`, the API method. Snippet: `const recv = useAddStock({ variants: batches, onAdded: reload });`.

## WHEN SOMETHING GOES WRONG
- Numbers old after save: `onAdded` missing or `router.refresh` not called.
- Save grey for a good number: `cleanTyped` or `check` changed; run stockView tests.
- Red "That would take this size above 100,000": the API limit; correct the number.
- "not found": the product or size was removed in another tab; reload the page.

## IF YOU ONLY READ THIS PART
State plus one API call. Rules live in stockView.js. Always pass `onAdded` that refreshes the page.
