# **apps/web/src/components/owner/UpdateStockPanel.js**: the Update stock panel

*(Week 30 Day 5, Batch C1c web)*

**RELATED FILES**
- [apps/web/src/components/owner/UpdateStockPanel.js](../../../../src/components/owner/UpdateStockPanel.js): the code.
- [apps/web/src/hooks/useUpdateStock.js](../../../../src/hooks/useUpdateStock.js): all state and the save; guide: [useUpdateStock.md](../../hooks/useUpdateStock.md).
- [apps/web/src/lib/stockAdjust.js](../../../../src/lib/stockAdjust.js): every word on screen; guide: [stockAdjust.md](../../lib/stockAdjust.md).
- [apps/web/src/lib/theme.js](../../../../src/lib/theme.js): sizes and blue panel; guide: [theme.md](../../lib/theme.md).
- [apps/web/src/components/owner/buttonStyles.js](../../../../src/components/owner/buttonStyles.js): `primary`, `dangerSolid`, `neutral`; guide: [buttonStyles.md](./buttonStyles.md).
- [apps/web/src/components/owner/StockRow.js](../../../../src/components/owner/StockRow.js): shows it; guide: [StockRow.md](./StockRow.md).
- [apps/web/src/components/owner/CountStockPanel.js](../../../../src/components/owner/CountStockPanel.js): the FIRST count of a Not counted item (a different job, unchanged).

## WHY THIS FILE EXISTS
You asked for one place to Add, Reduce or Count stock, with a clear preview and an obvious way out.

## WHY IMPORTANT / DANGER
Stock changes here. If the action button and the tab disagreed (a red "Reduce stock" that adds), stock would move the wrong way. Both read `TAB_WORDS[tab]` from the same table the hook uses, so they cannot drift.

## WHAT IT SOLVES
"What does 'how many arrived' mean? Where do I exit?" Now: three tabs, plain questions, an X, Cancel and Esc, and a preview box.

## SYSTEM DESIGN
Layer: **component (thin shell)**. Flow: `StockRow -> [UpdateStockPanel] <- useUpdateStock <- stockAdjust.js`. In: `{ update, productName }`. Out: markup. No state, no API calls. It renders only for the one open row.

## SYSTEM DESIGN PRINCIPLE
Presentational component over a hook; DRY (one `TAB_WORDS`); accessibility (tablist, labels, `role="alert"`, `aria-live`, Esc).

## RULES
Tabs in this order: + Add stock, − Reduce stock, Count stock. X, Cancel and Esc all close and clear. Reduce button is red. "Why?" shows only on Reduce. The size picker shows only with several sizes. Count shows its hint. The preview reads "Total stock now: X" then "after adding / reducing / your count: Y" (Y green, or red for Reduce).

## DECISIONS / TRADEOFFS
Tabs instead of three panels so the size, number box and note stay in one place. Three ways to close, because you asked for an obvious exit.

## HOW TO USE
```jsx
{update.open && <UpdateStockPanel update={update} productName={item.name} />}
```

## REUSE IN FUTURE PROJECTS
1. **Farm marketplace "Update harvest":** copy this file, `useUpdateStock.js` and `stockAdjust.js`; change the words in `TAB_WORDS`.
2. **School shop "Update books":** same.
- Rahisisha-specific: brand colours. General: layout. Checklist: this file, the hook, `stockAdjust.js`, `theme.js`, the `buttonStyles` kinds used.

## LINE BY LINE
- `const words = TAB_WORDS[update.tab]; const isReduce = update.tab === 'reduce';` the words for this tab, and one flag for the red parts.
- `onKeyDown`: on Escape, stop the event and call `update.toggle()` (closes and clears). Works because key presses inside the inputs bubble up to the wrapper.
- Title row: `h3` "Update stock: <name>" and a `×` button (`aria-label="Close"`) in the top right.
- Tabs: `role="tablist"`, one `role="tab"` per `UPDATE_TABS`; the lit tab is white with a navy word; clicking calls `update.setTab(value)`.
- `words.hint`: the Count sentence, empty for other tabs.
- Size picker: a `select` only when `choices.length > 1`.
- Number box: label from `words.quantityLabel`, `inputMode="numeric"`, `maxLength=6`, `aria-invalid` when there is a problem.
- Why? select: only when `isReduce`, from `REDUCE_REASONS`.
- Note box: placeholder from `words.notePlaceholder`.
- Preview: always the "Total stock now" chip; when `preview.valid` an arrow and the "after ..." chip.
- Problem line: `update.error || preview.problem` in red with `role="alert"`.
- Buttons: the action (`primary`, or `dangerSolid` on Reduce; grey while not `canSave`; "Saving..." while saving) and Cancel.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Fix |
|---|---|---|
| Esc does nothing | Focus is outside the panel | Click inside once |
| Tabs do nothing | `update` not passed whole | Check StockRow passes the hook's object |
| Action stays grey | Number empty or bad | Read the red line |

## IF YOU ONLY READ THIS PART
A thin panel: tabs, a number, optional Why and note, a preview, one action button, three ways out. All state is in `useUpdateStock`, all words in `stockAdjust.js`.

---

## UPDATE (6 Dec, shared UI kit v1): the frame and the tabs

**New related files:** [OpenPanel.js](../../../../src/components/shared/OpenPanel.js) (guide [OpenPanel.md](../shared/OpenPanel.md)), [theme.js](../../../../src/lib/theme.js).

The title row, the X, the Esc key and the panel colour now come from `OpenPanel` (light blue), instead of being written inside this file. The three tabs use `THEME.tab` with `THEME.tabOn` (light orange, orange outline) and `THEME.tabOff`. Behaviour is the same: three tabs, X, Cancel, Esc, preview box, red Reduce button. If the panel is blue anywhere, it is not using OpenPanel.
