**FILE: apps/web/src/components/owner/StockHistory.js** (Week 30 Day 5, Batch C1)

## RELATED FILES
- [apps/web/src/components/owner/StockHistory.js](../../../../src/components/owner/StockHistory.js) (the code)
- [useStockHistory.md](../../hooks/useStockHistory.md) (loads the lines)
- [stockView.md](../../lib/stockView.md) (`historyView` makes each row)
- [StockRow.md](StockRow.md) (shows this panel)
- API: GET /v1/stock/products/:productId/history

## WHY THIS FILE EXISTS
Answers "why does it say 3?": every change newest first with what it was and when.

## WHY IMPORTANT / DANGER
Read only. It must not reorder or hide lines; a sign is always shown so a sale is never mistaken for an arrival.

## WHAT IT SOLVES
"+10 Added by you, From Gikomba, 3 Dec 17:20" above "-1 Sold, Paid order".

## SYSTEM DESIGN
Layer: component (presentational). `StockRow -> useStockHistory -> this file`. In: `history`, `productName`. Out: a list. Never: fetch, sort, format dates. Principles: thin shell, honest empty states.

## LINE BY LINE
- `const { phase, rows, message } = history;` the four states.
- `loading`: "Loading the history...".
- `failed`: red alert with the message and "close and open again".
- `ready` and empty: "No changes recorded yet. From now on..." (history starts the day the feature went live).
- `ready` with rows: a `<ul>`; each `<li>` has the signed number (green for up, red for down), title, size label in brackets, detail line, and time.

## HOW TO USE
`{history.open && <StockHistory history={history} productName={item.name} />}`

## REUSE IN FUTURE PROJECTS
1. Customer activity list on a CRM.
2. School fee payments list for a student.
Copy: file plus the hook plus a view function.

## WHEN SOMETHING GOES WRONG
- Empty on an old product: nothing was recorded before this feature.
- Wrong colour: the `tone` from `historyView`.
- Failed: network or product removed.

## IF YOU ONLY READ THIS PART
Draws four states of a list; all words come from historyView.

## UPDATE (Week 30 Day 5, Stock list v2)
The history panel now has the same blue top border (2px) on a light blue background as the Update panel, so every panel that opens under a row looks the same. Only the colours changed.

---

## UPDATE (Week 30 Day 5, Batch C1c web): the coloured tag

**New related files:** [TagPill.js](../../../../src/components/shared/TagPill.js) (guide [TagPill.md](../shared/TagPill.md)), [stockAdjust.js](../../../../src/lib/stockAdjust.js).

Each line now shows a small `TagPill` after the title, from `row.tag`: green "Added by you", indigo "Sold", red "Reduced: Damaged", blue "Counted 9, had 12", amber "Returned by buyer", grey "First count". Everything that was there stays (sign and number, title, size, note, time). A tag is added, nothing removed. No tag on a line -> `row.tag` is missing, see `stockView.historyView`.

---

## UPDATE (6 Dec, shared UI kit v1): frame and tag

The panel frame (light orange, title, X, Esc) comes from [OpenPanel.js](../../../../src/components/shared/OpenPanel.js). Each line now shows only the coloured tag for the kind of change; the plain title word that used to sit beside it (for example "Added by you" twice) was removed because the tag says the same thing. The sign and number, size, note and time are unchanged.
