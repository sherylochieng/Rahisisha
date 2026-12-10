**FILE: apps/web/src/lib/stockReportView.js** (Week 31 Day 2, Stock report tab A)

RELATED FILES
- [stockReportView.js](../../../src/lib/stockReportView.js) : the code.
- [reports.stock.page.md](../app/reports.stock.page.md) : the page that uses every rule.
- [reports.page.md](../app/reports.page.md) : the hub (uses REPORTS_HUB).
- [StockReportToolbar.md](../components/owner/StockReportToolbar.md), [StockReportRow.md](../components/owner/StockReportRow.md) : the components.
- [salesView.md](salesView.md) : kes. [stockView.md](stockView.md) : stockHref.
- [stockReportView.test.md](../../tests/stockReportView.test.md) : the checks.
- API twin: apps/api/src/services/stockValueParams.js.

## WHY THIS FILE EXISTS
Every sentence and decision of the Money in stock tab is a plain function, so the page and components stay thin and each rule is testable without a browser.

## WHY IMPORTANT
It shows how much money sits on your shelf. "No cost yet" must never turn into KES 0.

## DANGER
- Sort words drifting from the API: a sort silently falls back to Most money (test 8).
- Formatting a missing cost as 0: a product looks free.
- Putting defaults in the address: links get long and tabs stop matching.

## WHAT IT SOLVES
"Floral dress, 18 in stock, KES 21,600 at cost, KES 46,800 when sold"; "No cost yet".

## SYSTEM DESIGN
Layer: lib (pure functional core). `reports/stock page -> stockReportApiPath -> API -> tiles and rows -> components`. In: API answers and address words. Out: plain objects and sentences. Never React, fetch or clock. A loop over 20 rows, whatever the number of shops.

## SYSTEM DESIGN PRINCIPLE
Functional core / imperative shell; single source of truth for words; DRY (kes, stockHref); defaults left out of addresses.

## RULES
1. Bad sort becomes Most money, bad page 1. 2. Default sort and page 1 are left out of the page address. 3. Null cost reads "No cost yet". 4. Some units uncosted shows "N items not counted". 5. The cost note appears only when units lack a cost. 6. A search or category that hides everything says "No matches".

## DECISIONS / TRADEOFFS
STOCK_REPORT_TABS lists tabs so What moved and What to buy need one line each later. English only.

## HOW TO USE (worked example)
```js
const params = parseStockReportParams(await searchParams);
const data = await serverGet(stockReportApiPath(params));
const tiles = stockReportTiles(data.totals);
const rows = stockReportRows(data.items);
```

## REUSE IN FUTURE PROJECTS
1. Salon app "supplies report": rename the words. 2. Farm marketplace "crops in store". Checklist: this file and its test; change labels and the API path. Rahisisha-specific: KES, sizes, the Stock link.

## LINE BY LINE
`STOCK_REPORT_SORTS`: value (Most money), units, name; the first is the default.
`parseStockReportParams`: first of a repeated word, trimmed; q cut to 60; sort from the list; page 1 to 1000.
`query` + `stockReportHref` + `stockReportApiPath`: the page address omits defaults; the API address always sends sort and page.
`stockReportTiles`: four tiles (cost, retail, units, not moved in 30 days) from the totals.
`stockCostNote`: the sentence and the Add costs link when `missingCostUnits > 0`.
`stockReportRows`: `hasCost` from `Number.isFinite(costValueCents)`; `costText` is "No cost yet" otherwise; `partialText` when some units are uncosted; `href` is the Stock list searched by name.
`stockReportEmpty`: "No matches" when a search hides real stock, else "No stock counted yet".

## WHEN SOMETHING GOES WRONG
A sort does nothing: a word is in one list and not the other. A row link opens an empty Stock list: the product was renamed.

## IF YOU ONLY READ THIS PART
Safe address words, honest "No cost yet", defaults left out, same words as the API.

## UPDATE (Week 31 Day 2, tab B)
`STOCK_REPORT_TABS` gained a second entry: `{ key: 'moved', label: 'What moved', href: '/reports/stock/moved' }`. The tab bar is now drawn by [StockReportTabs.md](../components/owner/StockReportTabs.md). The What moved rules live in [stockMovedView.md](stockMovedView.md). Nothing else changed.

## UPDATE (Week 31 Day 2, tab C)
`STOCK_REPORT_TABS` gained a third entry: `{ key: 'buy', label: 'What to buy', href: '/reports/stock/buy' }`. The rules of that tab live in [stockBuyView.md](stockBuyView.md). Nothing else changed.

## Week 31 Day 4 update (Reports and Payments search)

REPORTS_HUB gained three entries (payments, unpaid, sales) pointing at the new report pages.

**Line by line (new pieces only):**

- Each entry is `{ key, title, text, href }` like the stock one.

**Real life:** The hub draws one StatTile per entry.

**When something goes wrong:** A card does nothing -> its href is wrong; tests: apps/web/tests/reportsView.test.mjs checks the four hrefs.

**Nothing was removed:** every earlier section above is unchanged; only the lines named here were added or adjusted.

## UPDATE (Week 31 Day 4, Interest and visits)

REPORTS_HUB has a fifth card, Interest and visits, linking to apps/web/src/app/(authed)/reports/interest/page.js. Nothing was removed.
