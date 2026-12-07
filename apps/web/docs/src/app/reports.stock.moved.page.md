**FILE: apps/web/src/app/(authed)/reports/stock/moved/page.js** (Week 31 Day 2, tab B "What moved")

RELATED FILES
- [page.js](../../../src/app/(authed)/reports/stock/moved/page.js) : the code.
- [reports.stock.moved.loading.md](reports.stock.moved.loading.md) : its grey boxes.
- [stockMovedView.md](../lib/stockMovedView.md) : every rule.
- [StockReportTabs.md](../components/owner/StockReportTabs.md), [StockMovedToolbar.md](../components/owner/StockMovedToolbar.md), [StockMovedRow.md](../components/owner/StockMovedRow.md) : the components.
- [reports.stock.page.md](reports.stock.page.md) : tab A.
- [stockMovedLayout.test.md](../../tests/stockMovedLayout.test.md) : layout rules.
- API: apps/api/src/controllers/stockMoved.controller.js.

## WHY THIS FILE EXISTS
"Where did my stock go?" Four tiles for the whole shop, where the losses went, and a table per product.

## WHY IMPORTANT
It explains your stock numbers and shows damaged and lost items so you can act.

## DANGER
`serverGet` is loud on purpose: a failing API must show an error page, never a calm zero. Keep it a server component.

## WHAT IT SOLVES
30 days: added 64, sold 55, lost 2, count -3; "Where the 2 went".

## SYSTEM DESIGN
Layer: page (server). `phone -> [page] -> serverGet /v1/reports/stock/moved -> tiles, reasons, rows`. Never SQL or rules.

## SYSTEM DESIGN PRINCIPLE
Server-first rendering; thin page over pure rules; URL as state (the period too).

## RULES
1. Tiles and reasons are the whole shop; search never changes them. 2. Period pills keep the search. 3. Page numbers only when needed.

## HOW TO USE
Open `/reports/stock/moved` or tap the What moved tab.

## REUSE IN FUTURE PROJECTS
Any report tab: tabs, period pills, tiles, a searchable table.

## LINE BY LINE
STEP 1 `parseStockMovedParams(await searchParams)`. STEP 2 `serverGet(stockMovedApiPath(params))`. STEP 3 builds tiles, reasons, rows. Then the page draws the header, `StockReportTabs current="moved"`, `FilterPills` with the period pills, the four `StatTile`s, a `SectionCard` of reason bars (bar width is a percentage from the lib), and a `SectionCard` holding the toolbar, the `ColumnHeaderBar`, the rows and `Pagination`. `hasAnyMovement` chooses between the "No matches" and "Nothing moved" empty words.

## WHEN SOMETHING GOES WRONG
Error page: API off or signed out. All zeros though you sold things: the period holds no stock book rows yet.

## IF YOU ONLY READ THIS PART
Server page: pills, tiles, reasons, table; all words come from stockMovedView.
