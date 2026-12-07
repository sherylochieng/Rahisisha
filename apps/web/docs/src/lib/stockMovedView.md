**FILE: apps/web/src/lib/stockMovedView.js** (Week 31 Day 2, Stock report tab B "What moved")

RELATED FILES
- [stockMovedView.js](../../../src/lib/stockMovedView.js) : the code.
- [reports.stock.moved.page.md](../app/reports.stock.moved.page.md) : the page that uses every rule.
- [StockMovedToolbar.md](../components/owner/StockMovedToolbar.md), [StockMovedRow.md](../components/owner/StockMovedRow.md) : the toolbar and the row.
- [stockReportView.md](stockReportView.md) : the tab list (STOCK_REPORT_TABS).
- [stockAdjust.md](stockAdjust.md) : reasonLabel. [stockView.md](stockView.md) : stockHref.
- [stockMovedView.test.md](../../tests/stockMovedView.test.md) : the checks.
- API twins: apps/api/src/services/stockMovedParams.js and stockMoved.service.js.

## WHY THIS FILE EXISTS
Every sentence and decision of the What moved tab is a plain function, so the page and components stay thin and each rule is testable without a browser.

## WHY IMPORTANT
It answers "where did my stock go?". Losses are told plainly, and a count that went down never shows a plus.

## DANGER
- Period or sort words drifting from the API: a pill silently shows 30 days (test 7).
- Defaults in the page address: links get long and the tabs stop matching.
- Dropping the sign from Count changes: a missing item looks like an extra one.

## WHAT IT SOLVES
"Floral dress: added 24, sold 31, lost 1, count 0"; "Where the 6 went: Damaged 4, Lost 2".

## SYSTEM DESIGN
Layer: lib (pure functional core). `moved page -> stockMovedApiPath -> API -> tiles, reasons, rows -> components`. In: API answers and address words. Out: plain objects and sentences. Never React, fetch or clock. A loop over 20 rows whatever the number of shops.

## SYSTEM DESIGN PRINCIPLE
Functional core / imperative shell; single source of truth for words (reasonLabel, stockHref); DRY; defaults left out of addresses.

## RULES
1. Bad period or sort becomes 30 days and Most moved; bad page becomes 1. 2. Default period, sort and page stay out of the page address. 3. Count changes carries a sign. 4. Lost is a plain positive number. 5. Tiles and reasons are the whole shop. 6. "No matches" for a search that hides everything; "Nothing moved" for a quiet period.

## DECISIONS / TRADEOFFS
Plain counts, no money (this tab is about items). Reasons reuse `reasonLabel` so the wording equals the Stock page. Sizes are merged per product; the Stock history shows each size. English only.

## HOW TO USE (worked example)
```js
const params = parseStockMovedParams(await searchParams);
const data = await serverGet(stockMovedApiPath(params));
const tiles = stockMovedTiles(data.totals);
const rows = stockMovedRows(data.items);
```

## REUSE IN FUTURE PROJECTS
1. Salon app "supplies in and used". 2. Farm marketplace "crops in, sold and spoiled". Checklist: this file and its test; change the labels, reasons and API path. Rahisisha-specific: stock book words, the Stock page link.

## LINE BY LINE
```js
export const STOCK_MOVED_PERIODS = [{ value: '7d', label: '7 days' }, ...];
```
The pills. `value` goes in the address and to the API; `label` is what you read. Real life: tapping "This month" writes `?period=month`.
```js
export function parseStockMovedParams(raw = {}) { ... }
```
Turns address words into safe ones. `first` and `text` take the first of a repeated word and trim; an unknown period or sort falls back; a page must be a whole number 1 to 1000.
```js
function query(params, withDefaults) { ... }
```
Builds `?a=b`. The page address leaves defaults out (short links); the API address always sends them.
```js
stockMovedHref(params)  /  stockMovedApiPath(params)
```
`{ period:'7d', page:2 }` gives `/reports/stock/moved?period=7d&page=2`; the API one always starts `/reports/stock/moved?period=...`.
```js
stockMovedPills(params)
```
One pill per period, each keeping your search, sort and category but returning to page 1.
```js
signed(n)
```
3 gives `+3`, -2 gives `-2`, 0 gives `0`.
```js
stockMovedTiles(totals)
```
The four tiles: Added, Sold, Lost or damaged, Count changes (signed), each with a hint.
```js
stockMovedReasons(reasons, lostTotal)
```
The "Where the N went" card: a title, a calm sentence when nothing was lost, and one row per reason with a bar width relative to the biggest (at least 4% so a small one is still visible). An unknown reason word reads "Other".
```js
stockMovedRows(items)
```
Each row: texts for the four numbers, `zero` flags so zeros are grey, `lostWarn` and `countDown` so losses and a lower count are red, and a link to the Stock list searched by name.
```js
stockMovedEmpty(params, hasAnyMovement)
```
Two different empty boxes.

## WHEN SOMETHING GOES WRONG
A pill does nothing: a period is in one list and not the other (test 7). A row opens an empty Stock list: the product was renamed.

## IF YOU ONLY READ THIS PART
Pure words for the What moved tab: safe address, four tiles, a reasons card, rows with signs.
