**FILE: apps/web/src/app/(authed)/reports/stock/buy/page.js** (Week 31 Day 2, tab C "What to buy")

RELATED FILES
- [page.js](../../../src/app/(authed)/reports/stock/buy/page.js) : the code.
- [reports.stock.buy.loading.md](reports.stock.buy.loading.md) : its grey boxes.
- [stockBuyView.md](../lib/stockBuyView.md) : every rule.
- [StockReportTabs.md](../components/owner/StockReportTabs.md), [StockBuyRow.md](../components/owner/StockBuyRow.md) : the components.
- [reports.stock.moved.page.md](reports.stock.moved.page.md) : tab B, the sibling.
- [stockBuyLayout.test.md](../../tests/stockBuyLayout.test.md) : layout rules.
- API: apps/api/src/controllers/stockBuy.controller.js.

## WHY THIS FILE EXISTS
"What should I buy?" Four tiles, filter pills, a shopping list per option and one button to send it on WhatsApp.

## WHY IMPORTANT
It turns your stock and sales into an order you can send to a supplier in one tap.

## DANGER
`serverGet` is loud on purpose: a failing API must show an error page, never a calm empty list. Keep it a server component. The message must never carry costs or prices.

## WHAT IT SOLVES
"Floral dress M: 0 left, sold 12, buy 12 (or Cooking oil 5 litre)" and a ready message for your supplier.

## SYSTEM DESIGN
Layer: page (server). `phone -> [page] -> serverGet /v1/reports/stock/buy -> pills, tiles, rows, share link`.

## SYSTEM DESIGN PRINCIPLE
Server-first rendering; thin page over pure rules; URL as state (the filter).

## RULES
1. Tiles and pill counts cover the whole list. 2. The share button sends the rows you see. 3. No button when the list is empty. 4. A note says counts are per option (a size, a litre amount, a colour...).

## HOW TO USE
Open `/reports/stock/buy` or tap the What to buy tab.

## REUSE IN FUTURE PROJECTS
Any "what to reorder" page: pills, tiles, a table and a plain share link.

## LINE BY LINE
STEP 1 `parseStockBuyParams(await searchParams)`. STEP 2 `serverGet(stockBuyApiPath(params))`. STEP 3 builds tiles, pills, rows and the share link. The page draws the header, `StockReportTabs current="buy"`, the tiles, `FilterPills`, and a `SectionCard` whose `aside` is the orange "Share list on WhatsApp" link (opens a new tab with `noopener noreferrer`). Inside: the grey `ColumnHeaderBar`, the rows, a note when the list was cut, and the per-size note.

## WHEN SOMETHING GOES WRONG
Error page: API off or signed out. Empty list though you are short: nothing sold in 30 days, or the product is a draft.

## IF YOU ONLY READ THIS PART
Server page: tiles, pills, shopping list and a money-free WhatsApp button.

## UPDATE (Week 31 Day 2, tiles as filters)
The first three tiles are filters: they pass `active` and `href` to StatTile, show the link arrow, and light when chosen; tapping the lit one goes back to All. Units to buy stays a plain read-out tile. The page now calls `stockBuyTiles(data?.totals, params)`.
