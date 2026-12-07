**FILE: apps/web/src/components/owner/StockMovedRow.js** (Week 31 Day 2, tab B one table row)

RELATED FILES
- [StockMovedRow.js](../../../../src/components/owner/StockMovedRow.js) : the code.
- [stockMovedView.md](../../lib/stockMovedView.md) : stockMovedRows and STOCK_MOVED_GRID.
- [StockReportRow.md](StockReportRow.md) : the tab A sibling.
- [reports.stock.moved.page.md](../../app/reports.stock.moved.page.md) : draws one per product.
- [stockMovedLayout.test.md](../../../tests/stockMovedLayout.test.md) : checks one plain link.

## WHY THIS FILE EXISTS
One row: name, added, sold, lost, count. Tapping it opens the Stock list for that product.

## WHY IMPORTANT
The grid must equal the header bar's grid or numbers sit under the wrong titles.

## DANGER
The whole row is ONE link; never put another link or button inside it.

## WHAT IT SOLVES
Floral dress / 24 / 31 / 1 / 0 in columns; on a phone one grey line with the same numbers.

## SYSTEM DESIGN
Layer: component (presentational, server-safe, no state). `page -> stockMovedRows -> [row] -> Link`.

## SYSTEM DESIGN PRINCIPLE
Thin shell over a pure lib; DRY shared grid; responsive without JavaScript.

## RULES
1. Zeros are grey. 2. Lost above 0 is red. 3. A Count below 0 is red.

## HOW TO USE
`<StockMovedRow row={row} />` with row from stockMovedRows.

## REUSE IN FUTURE PROJECTS
Any in-and-out table: swap the columns and the link.

## LINE BY LINE
`cell(isZero, on)` returns grey for zero else the given colour; four colour constants use it. The Link carries the shared grid. The first span holds the name and, under `sm:hidden`, the phone line. The four `hidden ... sm:block` spans are the wide-screen columns, right-aligned.

## WHEN SOMETHING GOES WRONG
Misaligned columns: the grid classes differ between bar and row.

## IF YOU ONLY READ THIS PART
One link per row; zeros grey; losses red.
