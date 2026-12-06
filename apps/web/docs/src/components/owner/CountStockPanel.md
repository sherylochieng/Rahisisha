**FILE: apps/web/src/components/owner/CountStockPanel.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/components/owner/CountStockPanel.js](../../../../src/components/owner/CountStockPanel.js) (the code)
- [useCountStock.md](../../hooks/useCountStock.md) (the state)
- [AddStockPanel.md](AddStockPanel.md) (sister panel)
- [StockRow.md](StockRow.md) (shows it)

## WHY THIS FILE EXISTS
A Not counted product has nothing to add to. It needs its first count.

## WHY IMPORTANT / DANGER
The words must say How many do you have, not Add stock, or you would think you are adding to an existing number.

## WHAT IT SOLVES
Type 12, Save count, the row becomes In stock.

## SYSTEM DESIGN
Thin shell over `useCountStock`. `StockRow -> CountStockPanel -> hook -> API`.

## RULES
Digits only; 0 allowed; Save grey while empty or saving; the error is red with `role=alert`.

## LINE BY LINE
```js
const canSave = count.quantityText !== '' && !count.saving;
```
Save only works with a number and not mid-save.
```js
<input inputMode="numeric" value={count.quantityText} onChange={(e) => count.setQuantity(e.target.value)} />
```
A number pad on phones; the hook cleans the digits.

## HOW TO USE
`{count.open && <CountStockPanel count={count} productName={item.name} />}`

## REUSE IN FUTURE PROJECTS
Any set the first value form.

## WHEN SOMETHING GOES WRONG
Save stays grey: the box is empty.

## IF YOU ONLY READ THIS PART
One box and Save count.

---

## UPDATE (6 Dec, shared UI kit v1): the shared frame

The title row, X, Esc and the light orange colour now come from [OpenPanel.js](../../../../src/components/shared/OpenPanel.js) (guide [OpenPanel.md](../shared/OpenPanel.md)). The number box, the error line and the Save count / Cancel buttons are unchanged.

---

## UPDATE (6 Dec, later): same tabs, preview and blue panel as Update stock

For a **Not counted** product the panel now shows the same three tabs as Update stock: **+ Add stock** and **- Reduce stock** greyed out (hover says "Available after your first count") and **Count stock** lit, with the note "Add and Reduce unlock after your first count." Why greyed: a Not counted product has no size rows yet, so there is nothing to add to or reduce; the first count creates the row. The label is now "How many are on the shelf now?" (the Count tab's words) and a preview box reads "Total stock now: not counted" then "after your count: 12". Save still sends the one first-count call (0 is allowed). Related: [stockAdjust.js](../../../../src/lib/stockAdjust.js), [theme.js](../../../../src/lib/theme.js).
