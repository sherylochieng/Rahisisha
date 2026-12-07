**FILE: apps/web/src/app/(authed)/reports/stock/page.js** (Week 31 Day 2, Stock report tab A)

RELATED FILES
- [page.js](../../../src/app/(authed)/reports/stock/page.js) : the code.
- [reports.stock.loading.md](reports.stock.loading.md) : the grey boxes.
- [stockReportView.md](../lib/stockReportView.md) : every rule.
- [StockReportToolbar.md](../components/owner/StockReportToolbar.md), [StockReportRow.md](../components/owner/StockReportRow.md) : the components.
- [reports.page.md](reports.page.md) : the hub that links here.
- API: apps/api/src/controllers/stockValue.controller.js (GET /v1/reports/stock/value).

## WHY THIS FILE EXISTS
"How much money is sitting on my shelf?" Four tiles for the whole shop and a table per product.

## WHY IMPORTANT
It turns stock numbers and costs into money, so you see what is tied up and what is not moving.

## DANGER
`serverGet` is loud on purpose: a failing API must show an error page, never a calm zero. Keep it a server component.

## WHAT IT SOLVES
Stock at cost KES 482,300, worth KES 891,000 when sold, KES 36,000 not moved in 30 days.

## SYSTEM DESIGN
Layer: page (server). `owner phone -> [page] -> serverGet /v1/reports/stock/value -> tiles + rows`. Never SQL or rules. Principle: server-first rendering, URL as state.

## RULES
1. Tiles are the whole shop and never change with the search. 2. A missing cost is told honestly with a link. 3. Page numbers only when needed.

## HOW TO USE
Open `/reports/stock` from the Stock page button, the Reports menu or the Dashboard card.

## REUSE IN FUTURE PROJECTS
Any report tab: tiles plus a searchable table; copy, change the API path and the words.

## LINE BY LINE
`parseStockReportParams(await searchParams)` safe words. `serverGet(stockReportApiPath(params))` the numbers. `stockReportTiles`, `stockCostNote`, `stockReportRows` shape them. The tab bar lists `STOCK_REPORT_TABS`. Tiles use `StatTile`. The table card holds the toolbar, `ColumnHeaderBar`, rows, `Pagination` (when `list.pages > 1`) and the cost note.

## WHEN SOMETHING GOES WRONG
Error page: API off or signed out. Zero everywhere with stock: sizes have no stock numbers, or products have no size rows (not counted).

## IF YOU ONLY READ THIS PART
Four tiles for the shop, one searchable table, an honest note about missing costs.
