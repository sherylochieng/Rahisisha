# useOptionsBuilder.js: wiring the stock rules to the form

**FILE:** `apps/web/src/hooks/useOptionsBuilder.js`   **Added in:** Week 30 Day 3, Batch 4c-4

**RELATED FILES**
- [useOptionsBuilder.js](../../../src/hooks/useOptionsBuilder.js): the code this guide explains.
- [optionsBuilder.js](../../../src/lib/optionsBuilder.js) ([guide](../lib/optionsBuilder.md)): every rule; the hook only wires them.
- [SizesTable.js](../../../src/components/owner/SizesTable.js) ([guide](../components/owner/SizesTable.md)): uses it for the step-1 boxes.
- [OptionsBuilder.js](../../../src/components/owner/OptionsBuilder.js) ([guide](../components/owner/OptionsBuilder.md)): uses it for every tap and every row edit.
- [ProductForm.js](../../../src/components/owner/ProductForm.js) ([guide](../components/owner/ProductForm.md)): owns the `sizes` state it reads and writes.
- [useDraftAction.js](../../../src/hooks/useDraftAction.js) ([guide](useDraftAction.md)): the sibling hook for typed boxes.

## 1. WHY THIS FILE EXISTS
Two components need the same things: the ticks for the current `sizes`, "rebuild the rows after a tap", and "edit or remove one row". Without this hook each would repeat them and one would drift.

## 2. WHY IMPORTANT
The card must decide ONCE whether to show the tap screen or the old typed table, and the tap screen must make the same decision. One hook means they cannot disagree.

## 3. DANGER
1. No state of its own: `sizes` and `onChange` come from the parent. A second copy would show different rows than the form saves.
2. `builder` is `null` for products that must stay on the old table. Callers must check for it (SizesTable does before it renders OptionsBuilder).
3. The parent's setter is the only writer; these functions return nothing.

## 4. WHAT IT SOLVES
Mama Njeri taps Colour. SizesTable and OptionsBuilder both read the same ticks and the same rebuilt rows because both got them from this hook.

## 5. SYSTEM DESIGN
**Layer:** custom hook (web).
```
Owner taps -> component -> useOptionsBuilder -> lib/optionsBuilder.js (pure) -> onChange(sizes) -> ProductForm state
```
**In:** `sizes`, `onChange`. **Out:** `{ builder, change, setRow, removeRow, fillAll, switchTo }`. **Never:** call the API, keep its own rows, or hold a rule. **Scale:** ticks recomputed only when `sizes` changes (`useMemo`).

## 6. SYSTEM DESIGN PRINCIPLE
Separation of concerns (lib decides, hook wires, components draw); DRY; single source of truth (the parent's `sizes`).

## 7. RULES
1. `builder = builderFromSizes(sizes)`, only recalculated when `sizes` changes. 2. `change(next) = onChange(applyBuilder(sizes, next))`. 3. `switchTo(want)` returns `true` when the tap screen handled it and `false` when the caller must use the old switch.

## 8. PRACTICAL EXAMPLE
```js
const { builder, change, setRow, removeRow, fillAll, switchTo } = useOptionsBuilder(sizes, onChange);
change(toggleKind(builder, 'colour'));   // tap Colour
setRow(row.key, { stock: '5' });         // type 5 in a row
if (!switchTo(true)) legacyToggle();     // step 1 box
```

## 9. DECISIONS
A hook, not a context: only two components need it and both get `sizes` from the same parent. Pure decisions stay in the lib so `node --test` covers them without a browser (hooks themselves need a browser to run).

## 10. WHERE USED / TRADEOFFS
SizesTable and OptionsBuilder. + One wiring. - A small indirection to learn.

## 11. HOW TO USE
Call at the top of the component with `(sizes, onChange)`. Draw from `builder`; call the others from events.

## 12. REUSE IN FUTURE PROJECTS
- **Salon booking app:** `builder` = chosen lengths and stylists; `change` rebuilds the price rows.
- **School fee tracker:** `builder` = classes and terms; `change` rebuilds the fee rows.
Copy this file with a lib that exports `builderFromSizes`, `applyBuilder`, `setRowField`, `removeRowFromBuilder`, `fillAllStock`, `switchOptions` (rename freely). First test: `switchTo` on an empty form.

## 13. WHEN SOMETHING GOES WRONG
- The card and the tap screen disagree about which table to show: one of them does not use this hook.
- Taps do nothing: the parent's `onChange` is not the setter of the `sizes` state.
- `builder` is `null` in OptionsBuilder: it was rendered for an old product; render it only after SizesTable checks.

---

## LINE BY LINE
```js
const builder = useMemo(() => builderFromSizes(sizes), [sizes]);
```
Reads the ticks from the current rows. `useMemo` repeats the work only when `sizes` is a new object. `null` = old table.

```js
const change = useCallback((next) => onChange(applyBuilder(sizes, next)), [sizes, onChange]);
```
A tap gives a new builder (`next`). `applyBuilder` writes the names and rows (keeping typed numbers and ids). The result goes to the parent.

```js
const setRow = useCallback((key, patch) => onChange(setRowField(sizes, key, patch)), [sizes, onChange]);
const removeRow = useCallback((key) => onChange(removeRowFromBuilder(sizes, key)), [sizes, onChange]);
const fillAll = useCallback((text) => onChange(fillAllStock(sizes, text)), [sizes, onChange]);
```
Type in one row (by key, never by position), cross a row out (it stays removed), or write one number in every row.

```js
const switchTo = useCallback((want) => {
  const next = switchOptions(sizes, want);
  if (next === null) return false;
  if (next !== sizes) onChange(next);
  return true;
}, [sizes, onChange]);
```
Step 1. `null` from the lib means "old table", so we tell the caller (`false`). Same object back means nothing to do. Otherwise report the new state.

## If you only read this part
One hook gives both components the ticks and the same way to change rows. It never holds data. `switchTo` returning `false` means "use the old switch".
