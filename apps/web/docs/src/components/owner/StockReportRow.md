**FILE: apps/web/src/components/owner/StockReportRow.js** (Week 31 Day 2, Stock report tab A)

RELATED FILES
- [StockReportRow.js](../../../../src/components/owner/StockReportRow.js) : the code.
- [stockReportView.md](../../lib/stockReportView.md) : stockReportRows and STOCK_REPORT_GRID.
- [SalesProductRow.md](SalesProductRow.md) : the sibling it copies.
- [reports.stock.page.md](../../app/reports.stock.page.md) : draws one per product.
- [stockReportLayout.test.md](../../../tests/stockReportLayout.test.md) : checks it stays one link.

## WHY THIS FILE EXISTS
One row of the Money in stock table: name, items, cost value, selling value. Tapping it opens the Stock list for that product.

## WHY IMPORTANT / DANGER
The grid must equal the header bar's grid or numbers sit under the wrong titles. The whole row is ONE link: no link or button inside it.

## WHAT IT SOLVES
Floral dress / 18 / KES 21,600 / KES 46,800 in columns; on a phone one grey line with the same numbers.

## SYSTEM DESIGN
Layer: component (presentational, no state). `page -> stockReportRows -> [row] -> Link`. Never fetches or decides rules. Principle: thin shell over a pure lib; responsive without JavaScript.

## RULES
"No cost yet" is grey, a real cost is navy; `partialText` sits under the cost on wide screens.

## HOW TO USE
`<StockReportRow row={row} />` with `row` from `stockReportRows`.

## REUSE IN FUTURE PROJECTS
Any value table: swap the four columns and the link.

## LINE BY LINE
`costClass` picks grey or navy. The `Link` uses `STOCK_REPORT_GRID`. Column 1 holds the name and a phone-only line (`sm:hidden`). Columns 2 to 4 are `hidden sm:block` and right-aligned.

## WHEN SOMETHING GOES WRONG
Columns misaligned with the grey bar: the grid classes differ (both must use STOCK_REPORT_GRID).

## IF YOU ONLY READ THIS PART
One link row, four columns, same grid as the header.
