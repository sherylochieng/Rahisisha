# **apps/web/src/hooks/useUpdateStock.js**: one hook for Add, Reduce and Count

*(Week 30 Day 5, Batch C1c web)*

**RELATED FILES**
- [apps/web/src/hooks/useUpdateStock.js](../../../src/hooks/useUpdateStock.js): the code.
- [apps/web/src/lib/stockAdjust.js](../../../src/lib/stockAdjust.js): the rules; guide: [stockAdjust.md](../lib/stockAdjust.md).
- [apps/web/src/lib/stockView.js](../../../src/lib/stockView.js): `variantChoices()`; guide: [stockView.md](../lib/stockView.md).
- [apps/web/src/lib/quickStock.js](../../../src/lib/quickStock.js): `cleanTyped()`.
- [apps/web/src/lib/api.js](../../../src/lib/api.js): `addStock`, `reduceStock`, `recountStock`; guide: [api.md](../lib/api.md).
- [apps/web/src/components/owner/UpdateStockPanel.js](../../../src/components/owner/UpdateStockPanel.js): shows its state; guide: [UpdateStockPanel.md](../components/owner/UpdateStockPanel.md).
- [apps/web/src/components/owner/StockRow.js](../../../src/components/owner/StockRow.js): opens the panel; guide: [StockRow.md](../components/owner/StockRow.md).
- [apps/web/src/hooks/useAddStock.js](../../../src/hooks/useAddStock.js): the older Add-only hook, kept (nothing removed); guide: [useAddStock.md](./useAddStock.md).
- [apps/api/src/controllers/stock.controller.js](../../../../api/src/controllers/stock.controller.js): the three POST endpoints.

## WHY THIS FILE EXISTS
Add, Reduce and Count are three tabs of one panel. They share the size picker, the number box and the note, so one hook holds that state and picks the right API call. The panel stays a thin shell.

## WHY IMPORTANT
This is where the owner changes real stock numbers. A wrong call changes what buyers can order.

## DANGER
If `submit` sent Reduce to the Add address, stock would go UP. The single `if (tab === ...)` table in `submit` decides, and the API tests pin each endpoint. A double tap must never save twice: `phase === 'saving'` ignores the second tap.

## WHAT IT SOLVES
Two handbags broke. Tap Update stock → Reduce stock → type 2 → Why? Damaged → Reduce stock. Stock goes from 5 to 3 and History shows a red "Reduced: Damaged".

## SYSTEM DESIGN
Layer: **hook (imperative shell)**. Flow: `Owner phone -> UpdateStockPanel -> [useUpdateStock] -> api.reduceStock -> POST /v1/stock/variants/:id/reduce -> controller -> service -> Postgres`. In: `{ variants, onSaved }`. Out: state and actions. Never touches the DOM or the router. One small request per tap. Two taps: ignored while saving. Two phones at once: the API's atomic `UPDATE ... WHERE stock >= n` decides.

## SYSTEM DESIGN PRINCIPLE
Functional core (`stockAdjust.js`) and imperative shell (this hook); DRY (one hook instead of three); idempotent UI.

## RULES
Switching tab clears the number, reason and note (a "5" typed for Add can never be saved as Reduce). The size you picked stays. The note is cut at 200 characters. Close (X, Cancel, Esc) clears everything and returns to the Add tab. The panel opens on Add.

## DECISIONS / TRADEOFFS
One hook with a tab value, because the three share four of five fields. No optimistic update: the list refreshes from the server, so what you see is what was saved. Cost: one slightly larger hook.

## HOW TO USE
```js
const update = useUpdateStock({ variants: item.variants, onSaved: () => router.refresh() });
update.toggle();                // open / close
update.setTab('reduce');        // 'add' | 'reduce' | 'count'
update.setQuantity('2'); update.setReason('damaged');
await update.submit();
// read: update.open, tab, preview, error, saving, canSave, choices, chosen, quantityText, reason, note
```

## REUSE IN FUTURE PROJECTS
1. **Farm produce marketplace** ("Harvested / Spoiled / Count the crates"): copy this file and `stockAdjust.js`, change the three `api` calls and the reason list.
2. **School shop** ("Received / Sold to staff / Count"): same copy, rename words in `TAB_WORDS`.
- General: all of it. Rahisisha-specific: the API paths. Copy checklist: this file, `stockAdjust.js`, `quickStock.cleanTyped`, the three api calls, their tests. First test: `stockAdjust.test.mjs`.

## LINE BY LINE
- `const choices = useMemo(() => variantChoices(variants), [variants]);` builds "M (4)", "L (2)" for the picker. Recomputed only when `variants` changes.
- `useState` values: `open` (panel showing), `tab` (starts `'add'`), `variantId` (`null` = first size, so a refreshed list never holds a stale id), `quantityText` (text, so `''` and `'0'` differ), `reason` (starts `'damaged'`), `note`, `phase` (`'idle'`/`'saving'`), `error`.
- `chosen` and `current`: the size we act on and its stock number.
- `preview = stockPreview(tab, current, quantityText)`; `canSave` is true only with a size, not saving, and a valid number.
- `clear()` wipes number, reason, note, error and phase.
- `toggle()` flips `open`, goes back to Add and clears.
- `setTab(next)` changes job and clears.
- `setQuantity(text)` keeps digits only and drops an old error.
- `submit()`: ignores a double tap; re-checks the number with `checkQuantityForTab`; sets `saving`; builds `{ note }` only when there is one; calls `addStock`, `reduceStock` (with `reason`) or `recountStock`; on success closes, clears and calls `onSaved`; on failure leaves the panel open and shows the API's sentence (for example "You only have 3, so you cannot reduce by 5").
- The returned object also has `saving`, `setNote` (cuts at 200) and `pickVariant`.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Button stays grey | Number empty or fails the tab rule | `update.preview.problem` | Fix the number |
| Red "You only have N" | Page was stale; someone else sold stock | The row's stock | Close, reopen, retry |
| "Could not save the change" | Network down | Browser Network tab, API logs | Tap again; nothing was saved |
| Count did nothing | Your count equalled the page (API writes no line) | History | Expected |

## IF YOU ONLY READ THIS PART
One hook, three tabs, one `submit` that picks the right API call. Tab change clears the number. Double taps are ignored. The API is the final judge.
