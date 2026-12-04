**FILE: apps/web/src/components/owner/AddStockPanel.js** (Week 30 Day 5, Batch C1)

## RELATED FILES
- [apps/web/src/components/owner/AddStockPanel.js](../../../../src/components/owner/AddStockPanel.js) (the code)
- [useAddStock.md](../../hooks/useAddStock.md) (state and API call)
- [stockView.md](../../lib/stockView.md) (the sentence under the box)
- [StockRow.md](StockRow.md) (shows this panel)
- [apps/web/src/components/owner/buttonStyles.js](../../../../src/components/owner/buttonStyles.js)
- API: POST /v1/stock/variants/:variantId/add

## WHY THIS FILE EXISTS
"10 handbags arrived" is what the owner knows. The form lets her say that instead of working out a new total.

## WHY IMPORTANT / DANGER
It changes real stock through the hook. It shows the result BEFORE saving ("Stock goes from 2 to 12.") so a typo is caught. It decides nothing about validity.

## WHAT IT SOLVES
Pick the size (only if more than one), type 10, add a note "From Gikomba", see the result, press Add stock.

## SYSTEM DESIGN
Layer: component (presentational shell). `StockRow -> useAddStock -> this file draws`. In: `add`, `productName`. Out: a form. Never: call the API. Principles: separation of concerns, DRY.

## LINE BY LINE
- `canSave = add.chosen !== null && !add.saving && add.quantityText !== ''`: only a filled form that is not already saving. A bad number still shows its message on press.
- Size `<select>` only when `add.choices.length > 1`; `onChange` calls `pickVariant`.
- Quantity input: `inputMode="numeric"` (number keypad on phones), `maxLength={6}` (100,000), `aria-invalid` when there is an error.
- Note input: optional, `maxLength={200}` (the API's limit).
- `{add.after && <p>}`: the result sentence.
- `{add.error && <p role="alert">}`: red message the screen reader announces.
- Buttons: `Add stock` (disabled unless `canSave`, reads "Saving..." while saving) and `Cancel` (`add.toggle`).

## HOW TO USE
`{add.open && <AddStockPanel add={add} productName={item.name} />}`

## REUSE IN FUTURE PROJECTS
1. Pharmacy "receive delivery": relabel "How many arrived?".
2. Farm "harvest in": relabel the note placeholder.
Copy the file, the hook and buttonStyles.

## WHEN SOMETHING GOES WRONG
- Save stays grey: nothing typed or the hook says saving.
- Red message: the server's own words; read them.
- Form closes but numbers old: StockRow's refresh did not run.

## IF YOU ONLY READ THIS PART
A small form that draws what the hook gives it and previews the new total.

## UPDATE (Week 30 Day 5, Stock list v2)
The panel now has a blue top border (2px) on a light blue background, so it is easy to notice when a row opens. Only the colours changed (before: orange line on cream). Nothing else in the panel changed.
