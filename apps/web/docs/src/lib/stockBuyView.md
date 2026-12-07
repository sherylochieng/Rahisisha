**FILE: apps/web/src/lib/stockBuyView.js** (Week 31 Day 2, Stock report tab C "What to buy")

RELATED FILES
- [stockBuyView.js](../../../src/lib/stockBuyView.js) : the code.
- [reports.stock.buy.page.md](../app/reports.stock.buy.page.md) : the page that uses every rule.
- [StockBuyRow.md](../components/owner/StockBuyRow.md) : the row.
- [stockReportView.md](stockReportView.md) : the tab list. [stockView.md](stockView.md) : stockHref.
- [stockBuyView.test.md](../../tests/stockBuyView.test.md) : the checks.
- API twins: apps/api/src/services/stockBuyParams.js and stockBuy.service.js.

## WHY THIS FILE EXISTS
Every sentence and decision of the What to buy tab is a plain function, including the WhatsApp message, so the page stays thin and each rule is testable without a browser.

## WHY IMPORTANT
The WhatsApp text is what a supplier receives. It must carry product, option (a size, a litre amount, a colour...) and quantity and nothing private.

## DANGER
- Filter words drifting from the API: a pill silently shows everything (test 7).
- A cost or price added to the share text would send your private numbers to a supplier (test 6).
- A message with no length limit makes the WhatsApp link too long to open (test 8).

## WHAT IT SOLVES
"Floral dress (M): 12" or "Cooking oil (5 litre): 8" lines ready to send; "Sold out 1" and "Running low 3" pills.

## SYSTEM DESIGN
Layer: lib (pure functional core). `buy page -> stockBuyApiPath -> API -> pills, tiles, rows, share link -> components`. In: API answers and address words. Out: plain objects and sentences. Never React, fetch or clock. At most 100 rows.

## SYSTEM DESIGN PRINCIPLE
Functional core / imperative shell; single source of truth for words; DRY (stockHref); least privilege in the share text; defaults left out of addresses.

## RULES
1. A bad filter becomes all. 2. The default is left out of the page address. 3. The share text has product, size and quantity only. 4. It is cut before it gets too long and says how many more. 5. No share link when the list is empty.

## DECISIONS / TRADEOFFS
A plain `wa.me` link: no app code, works on phone and computer, opens WhatsApp with the text ready so you can edit before sending. Counts are per OPTION (a size, a litre amount, a colour...), so they can differ from the Stock page (per product); the page says so. The wording is neutral because Rahisisha shops sell more than clothes. English only.

## HOW TO USE (worked example)
```js
const params = parseStockBuyParams(await searchParams);
const data = await serverGet(stockBuyApiPath(params));
const rows = stockBuyRows(data.items);
const share = stockBuyShare(data.items); // { text, count, more, href } or null
```

## REUSE IN FUTURE PROJECTS
1. Salon app: supplies to reorder, sent to a supplier. 2. Farm marketplace: seed to restock. Checklist: this file and its test; change labels and the API path. Rahisisha-specific: options (sizes, litres...) and WhatsApp as the channel.

## LINE BY LINE
`STOCK_BUY_FILTERS` the pill words (value goes in the address and to the API). `STOCK_BUY_COLUMNS` and `STOCK_BUY_GRID` the table, shared by the grey bar and every row. `SHARE_MAX_CHARS = 1500` the message limit. `parseStockBuyParams` makes the filter safe. `stockBuyHref` leaves the default out; `stockBuyApiPath` always sends it. `stockBuyPills` adds each count to its label ("Sold out 1"). `stockBuyTiles` the four numbers. `stockBuyRows` makes each row's texts, reads a product with no option words as "Single option", flags sold out for red and links to the Stock list. `stockBuyShare` writes "Restock list" then one line per item `- Name (Option): qty`, for example `- Cooking oil (5 litre): 8`, stops before the limit, adds "...and N more", and builds `https://wa.me/?text=` with the text encoded; it returns null for an empty list. `stockBuyEmpty` has two different empty boxes.

## WHEN SOMETHING GOES WRONG
A pill does nothing: filter words differ from the API. WhatsApp opens empty: the text was not encoded.

## IF YOU ONLY READ THIS PART
Safe filter, pills with counts, rows, and a money-free WhatsApp message.

## UPDATE (Week 31 Day 2, tiles as filters)
`stockBuyTiles(totals, params)` now takes the page params. Items to buy (All), Sold out and Running low are FILTER tiles: each has `href` and `active`, the chosen one is lit, and tapping the lit tile (other than All) links back to All. Units to buy is a READ-OUT (`href: null`, never active): it is the total of the Buy column, not a group of rows, so there is nothing to filter to. The pills and the tiles always agree because both use `stockBuyHref`.
