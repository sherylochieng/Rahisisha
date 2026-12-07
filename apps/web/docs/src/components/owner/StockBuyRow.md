**FILE: apps/web/src/components/owner/StockBuyRow.js** (Week 31 Day 2, tab C one table row)

RELATED FILES
- [StockBuyRow.js](../../../../src/components/owner/StockBuyRow.js) : the code.
- [stockBuyView.md](../../lib/stockBuyView.md) : stockBuyRows and STOCK_BUY_GRID.
- [StockMovedRow.md](StockMovedRow.md) : the tab B sibling.
- [reports.stock.buy.page.md](../../app/reports.stock.buy.page.md) : draws one per size.
- [stockBuyLayout.test.md](../../../tests/stockBuyLayout.test.md) : checks one plain link.

## WHY THIS FILE EXISTS
One row of the shopping list: product, option, left, sold in 30 days, and how many to buy. Tapping it opens the Stock list for that product.

## WHY IMPORTANT
The grid must equal the header bar's grid or numbers sit under the wrong titles.

## DANGER
The whole row is ONE link; never put another link or button inside it.

## WHAT IT SOLVES
Floral dress / M / 0 / 12 / 12 in columns; on a phone one grey line with the same facts.

## SYSTEM DESIGN
Layer: component (presentational, server-safe, no state). `page -> stockBuyRows -> [row] -> Link`.

## SYSTEM DESIGN PRINCIPLE
Thin shell over a pure lib; DRY shared grid; responsive without JavaScript.

## RULES
1. Left is red when sold out. 2. Buy is bold navy: it is the number you act on.

## HOW TO USE
`<StockBuyRow row={row} />` with row from stockBuyRows.

## REUSE IN FUTURE PROJECTS
Any reorder table: swap the columns and the link.

## LINE BY LINE
`leftClass` is red when `row.soldOut`, grey otherwise. The Link carries the shared grid. The first span holds the name and, under `sm:hidden`, the phone line. The four `hidden ... sm:block` spans are the wide-screen columns.

## WHEN SOMETHING GOES WRONG
Misaligned columns: the grid classes differ between bar and row.

## IF YOU ONLY READ THIS PART
One link per row; red when sold out; Buy is the bold number.
