**FILE: apps/web/src/hooks/useCountStock.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/hooks/useCountStock.js](../../../src/hooks/useCountStock.js) (the code)
- [CountStockPanel.md](../components/owner/CountStockPanel.md) (the panel that draws this state)
- [useAddStock.md](useAddStock.md) (the sister hook for products that already have a count)
- [stockView.md](../lib/stockView.md) (`checkCountQuantity`)
- [api.md](../lib/api.md) (`api.countStock`)
- [StockRow.md](../components/owner/StockRow.md) (opens the panel and refreshes the list)

## WHY THIS FILE EXISTS
A product you never counted shows as **Not counted**. It needs a first number. This hook holds everything that job needs (is the panel open, what you typed, are we saving, what went wrong) so the panel is only a drawing.

## WHY IMPORTANT / DANGER
Without it a product without sizes can never get a stock number from the Stock page. If digits are not cleaned, letters could reach the API. If the double tap is not blocked, Save could be sent twice and the second answer (409 already counted) would show a scary error after a success.

## WHAT IT SOLVES
You have 12 cooking oils on the shelf, the row says Not counted. Tap Count stock, type 12, Save. The row refreshes and reads 12, In stock. The history gets one line, First stock count.

## SYSTEM DESIGN
`CountStockPanel -> useCountStock -> api.countStock -> POST /v1/stock/products/:id/count -> stockMovements.service.countStock -> Postgres`. Layer: hook (client). In: `{ productId, onCounted }`. Out: `{ open, quantityText, error, saving, toggle, setQuantity, submit }`. Never touches the DOM or the router (the row passes `onCounted`). 1 shop or 10,000 shops: one small request per Save.

## RULES
Digits only. 0 is allowed (reads Sold out, no history line). Maximum 100,000. A tap while saving is ignored. Closing the panel clears the number and the error.

## LINE BY LINE
```js
const [open, setOpen] = useState(false);
```
Is the panel showing. Real life: you tapped Count stock.
```js
const [quantityText, setQuantityText] = useState('');
```
What you typed, kept as text so an empty box and a zero are different things.
```js
const [phase, setPhase] = useState('idle');
```
`idle` or `saving`. It is what blocks the second tap.
```js
const toggle = useCallback(() => { setOpen((was) => !was); setQuantityText(''); setError(''); setPhase('idle'); }, []);
```
Open or close, and always start clean so yesterday's number never reappears.
```js
const setQuantity = useCallback((text) => { setQuantityText(cleanTyped(text)); setError(''); }, []);
```
`cleanTyped('1a2')` gives `12`. Typing again hides the old error.
```js
const check = checkCountQuantity(quantityText);
```
The rule from `stockView.js`: blank is refused with "Enter how many you have", over 100,000 is refused, otherwise `{ ok: true, quantity }`.
```js
await api.countStock(productId, { quantity: check.quantity });
```
Sends the number. A 409 (someone counted it already) throws; the catch shows the API's sentence.
```js
if (onCounted) onCounted();
```
The row passes `router.refresh()` so the list shows the saved number.

## HOW TO USE
`const count = useCountStock({ productId: item.productId, onCounted: () => router.refresh() });` then `<CountStockPanel count={count} productName={item.name} />` when `count.open`.

## REUSE IN FUTURE PROJECTS
A salon app: first count of shampoo bottles. A school shop: first count of exercise books. Copy the file, point `api.countStock` at your endpoint, keep `checkCountQuantity` (change the maximum). Checklist: the hook, the lib rule, the API call, one test of the rule.

## WHEN SOMETHING GOES WRONG
Save does nothing: the box is empty (the error says Enter how many you have). Error already counted: it was counted in another tab; refresh and use Update stock. Number does not appear after saving: `onCounted` was not passed, so the list did not refresh.

## IF YOU ONLY READ THIS PART
The hook is the memory of the Count stock panel. The rule is in `stockView.js`, the save is `api.countStock`, the refresh is the row's job.
