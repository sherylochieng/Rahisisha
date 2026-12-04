**FILE: apps/web/src/hooks/useStockHistory.js** (Week 30 Day 5, Batch C1)

## RELATED FILES
- [apps/web/src/hooks/useStockHistory.js](../../../src/hooks/useStockHistory.js) (the code)
- [apps/web/src/lib/stockView.js](../../../src/lib/stockView.js) and [guide](../lib/stockView.md) (`historyView`)
- [apps/web/src/lib/api.js](../../../src/lib/api.js) (`api.getStockHistory`)
- [apps/web/src/components/owner/StockRow.js](../../../src/components/owner/StockRow.js) (owns it) and [StockHistory.js](../../../src/components/owner/StockHistory.js) (draws it)
- API: GET /v1/stock/products/:productId/history (stock.controller.js, stockMovements.service.js `readStockHistory`)

## WHY THIS FILE EXISTS
Loads one product's stock history only when the owner opens it (not for every row at page load). Real life: opening the stock book at one page instead of photocopying the whole book.

## WHY IMPORTANT / DANGER
Read only, so low risk. If it loaded on page load, a 200-product page would make 200 requests. If it hid rows or reordered them, the history would lie; the API order (newest first) is kept.

## WHAT IT SOLVES
"Why 3 when I thought 5?" She opens History and sees "-1 Sold, Paid order" and "+10 Added by you".

## SYSTEM DESIGN
Layer: hook. `StockHistory -> useStockHistory -> api.getStockHistory -> API -> inventory_movements (RLS)`; rows pass through `historyView`. In: `{ productId }`. Out: `{ open, phase, rows, message, toggle }`. 10,000 shops: it is one small request per open click, limited to 50 lines by the API.

## LINE BY LINE
```js
const [phase, setPhase] = useState('idle'); // idle | loading | ready | failed
```
One word describes the screen state, so the component can show a message per state.
```js
const load = useCallback(async () => { ... api.getStockHistory(productId) ... (res.data?.items ?? []).map(historyView) ...
```
Sets loading, asks the API, maps each line to words; a missing list becomes empty. On error: `failed` with the message.
```js
const toggle = () => { if (open) { setOpen(false); return; } setOpen(true); load(); }
```
Closing does nothing else; opening always reloads so it is fresh after a sale.

## HOW TO USE
```js
const history = useStockHistory({ productId: item.productId });
<button onClick={history.toggle}>History</button>
{history.open && <StockHistory history={history} productName={item.name} />}
```

## REUSE IN FUTURE PROJECTS
1. Customer "activity" panel on a CRM: swap the api call and the view function.
2. School fee tracker "payments of this student": same shape.
Copy: the hook plus your own `xxxView` function.

## WHEN SOMETHING GOES WRONG
- Always empty: the product has no lines yet (history starts from the day this feature went live).
- "Could not load": network, or the product was removed.
- Stale list: it reloads on each open, so close and open again.

## IF YOU ONLY READ THIS PART
Open = load on demand, four phases, rows already in plain words.
