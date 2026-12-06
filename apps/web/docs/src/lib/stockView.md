**FILE: apps/web/src/lib/stockView.js** (Week 30 Day 5, Batch C1: the Stock page)

## RELATED FILES
- [apps/web/src/lib/stockView.js](../../../src/lib/stockView.js) (the code this guide explains)
- [apps/web/tests/stockView.test.mjs](../../../tests/stockView.test.mjs) and its guide [stockView.test.md](../../tests/stockView.test.md) (11 tests)
- [apps/web/src/lib/quickStock.js](../../../src/lib/quickStock.js) (`cleanTyped`: digits only)
- [apps/web/src/lib/sizesTable.js](../../../src/lib/sizesTable.js) (`MAX_STOCK` = 100,000)
- [apps/web/src/lib/format.js](../../../src/lib/format.js) (`formatNairobiTime`)
- [apps/web/src/app/(authed)/stock/page.js](../../../src/app/%28authed%29/stock/page.js) (pills, search, addresses)
- [apps/web/src/components/owner/StockRow.js](../../../src/components/owner/StockRow.js) (words and sizes on a row)
- [useAddStock.md](../hooks/useAddStock.md) and [useStockHistory.md](../hooks/useStockHistory.md) (the hooks that call these rules)
- API: apps/api/src/services/stockList.service.js (the numbers) and stockMovements.service.js (the history)

## WHY THIS FILE EXISTS
All the small decisions of the Stock page in one pure file with no React: which pill is valid, what a pill link looks like, what words go with a stock label, whether "10" is a good quantity, what a history line says. Real life: the rule book pinned beside the stock book; the clerks (components) read it, they do not invent rules.

## WHY IMPORTANT
Pure functions are tested with plain `node --test`, no browser. If a rule is wrong here, every place that uses it is wrong the same way, which is also why it is easy to fix once.

## DANGER
- `checkAddQuantity` is only a convenience; the API checks again. Never remove the API check because this exists.
- `historyView` must keep the + or - sign. Without it a sale and an arrival look the same.
- `MAX_STOCK` must match the API's 100,000. If they differ, the form says yes and the server says no.

## WHAT IT SOLVES
Amina types `abc10`. `cleanTyped` keeps `10`, `checkAddQuantity` says ok, `afterAddText(2, 10)` says "Stock goes from 2 to 12." before she presses Save.

## SYSTEM DESIGN
Layer: lib (functional core). Flow: `page.js / StockRow / hooks -> stockView (pure) -> text and addresses`. In: raw address words, API lines, typed text. Out: plain objects and strings. Never: fetch, touch React, read the clock. 1 shop or 10,000 shops: no difference, it is arithmetic on one page of data.
Principles: functional core / imperative shell, single source of truth (pills defined once), DRY.

## RULES
- Pills: all, low, out. Anything else in the address becomes `all`; a search is trimmed and cut at 100 characters.
- `/stock` is the address of "all with no search"; other pills add `?filter=`, searches add `&q=`.
- Quantity: digits only, 1 to 100,000.
- Unknown stock label reads "In stock" (calm), an unknown history type reads "Stock changed".

## LINE BY LINE
```js
export const STOCK_PILLS = [{ value:'all',... },{ value:'low',... },{ value:'out',... }];
```
The three tabs. `value` goes in the address and to the API; `label` is read by the owner. Real life: the labels on three tabs of a stock book.
```js
export function parseStockParams(raw = {})
```
Takes `searchParams` (Next gives arrays when a word repeats, so the first is used). A filter not in the list becomes `all`; `q` must be a string, trimmed, 100 characters at most. Returns `{ filter, q }`. Real life: someone types `?filter=everything` and still sees the list.
```js
export function stockHref({ filter = 'all', q = '' } = {})
```
Builds the pill and search link with `URLSearchParams` (so spaces and symbols are encoded). `all` with no search gives `/stock`.
```js
export function pillText(pill, counts = {})
```
"Running low 3". `Number.isFinite` guards against missing counts so the page never shows NaN.
```js
export function stockWords(label)
```
`sold_out` -> out (red), `low` -> low (amber), anything else -> ok (green). Returns `{ text, tone }`; the row maps tone to a colour class.
```js
export function sizesSummary(variants = [])
```
"M 3, L 5" from the sizes that have a name. A product with one plain stock number gives `''`.
```js
export function variantChoices(variants = [])
```
The dropdown: "M (3)" or "Stock (4)" when there is no size name. Returns `[{ id, text, stock }]`.
```js
export function checkAddQuantity(text)
```
`cleanTyped` strips non-digits. Empty -> "Enter how many arrived"; 0 -> "Enter 1 or more"; over the limit -> the limit message; otherwise `{ ok: true, quantity }`.
```js
export function afterAddText(current, quantity)
```
"Stock goes from 2 to 12." or "That would pass 100,000 items." Non-numbers count as 0.
```js
const HISTORY_TITLES = {...}; export function historyView(item)
```
Maps the API's type word to plain words (import = Added by you, sale = Sold, adjustment = Stock corrected). Adds the sign (+10 or -1), tone up/down, detail (the note, or "Paid order" for a sale), size label and a Nairobi time. Missing values become empty strings.

## HOW TO USE
```js
import { parseStockParams, stockHref } from '../../../lib/stockView';
const { filter, q } = parseStockParams(await searchParams);   // in a server page
<Link href={stockHref({ filter: 'low', q })}>Running low</Link>
const check = checkAddQuantity('10');  // { ok: true, quantity: 10 }
```

## REUSE IN FUTURE PROJECTS
1. Pharmacy "Inventory": rename pills to All / Low / Expired, change `HISTORY_TITLES` ("Delivery", "Dispensed"), keep the rest.
2. Farm marketplace "Harvest in": same `checkAddQuantity` and `afterAddText`; change the words.
Specific to Rahisisha: the labels, Nairobi time, 100,000. General: everything else. Copy checklist: this file, `quickStock.js` (cleanTyped), `format.js` (time), the test file; first test to run: `node --test tests/stockView.test.mjs`.

## WHEN SOMETHING GOES WRONG
- A pill does nothing: `stockHref` and `STOCK_PILLS` disagree; run test 2.
- "Enter 1 or more" for a good number: `cleanTyped` changed; run test 7.
- History line without a sign: `historyView` lost its prefix; run test 9.
- Wrong time of day: `formatNairobiTime`; run test 10.

## IF YOU ONLY READ THIS PART
This file holds the rules, not the screens. Change a rule here once and the page, rows and hooks all follow. Test: `node --test tests/stockView.test.mjs`.

## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
New and changed pieces (nothing removed):
- `STOCK_PILLS` now has a fourth pill, Not counted (value `uncounted`, count key `notCounted`). `STOCK_SORTS` and `DEFAULT_SORT = 'lowest'` list the five sorts.
- `parseStockParams(raw)` now returns `{ filter, q, category, sort, page }` and ignores bad values (a wrong sort becomes lowest, a page below 1 becomes 1). `stockHref({...})` builds the address and leaves out anything that is the default, so the plain page stays `/stock`.
- `stockWords('not_counted')` gives `{ text: 'Not counted', tone: 'none' }` (grey, never red).
- `inStockCount(counts)` = all minus sold out and not counted (running low still counts as in stock). `stockNumberText(total)` shows `-` when not counted. `lastAddedText(iso)` gives `Never` or a day like `3 Dec` (Nairobi). `initialOf(name)` is the letter for a photo-less tile. `recentView(item)` is `historyView` plus the product name.
- `checkCountQuantity(text)`: blank is refused (Enter how many you have), 0 to 100,000 is accepted; used by `useCountStock`.
- Tests: 18 now (see [stockView.test.md](../../tests/stockView.test.md)).


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
New and changed pieces (nothing removed):
- `STOCK_PILLS` now has a fourth pill, Not counted (value `uncounted`, count key `notCounted`). `STOCK_SORTS` and `DEFAULT_SORT = 'lowest'` list the five sorts.
- `parseStockParams(raw)` now returns `{ filter, q, category, sort, page }` and ignores bad values (a wrong sort becomes lowest, a page below 1 becomes 1). `stockHref({...})` builds the address and leaves out anything that is the default, so the plain page stays `/stock`.
- `stockWords('not_counted')` gives `{ text: 'Not counted', tone: 'none' }` (grey, never red).
- `inStockCount(counts)` = all minus sold out and not counted (running low still counts as in stock). `stockNumberText(total)` shows `-` when not counted. `lastAddedText(iso)` gives `Never` or a day like `3 Dec` (Nairobi). `initialOf(name)` is the letter for a photo-less tile. `recentView(item)` is `historyView` plus the product name.
- `checkCountQuantity(text)`: blank is refused (Enter how many you have), 0 to 100,000 is accepted; used by `useCountStock`.
- Tests: 18 now (see [stockView.test.md](../../tests/stockView.test.md)).


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
New and changed pieces (nothing removed):
- `STOCK_PILLS` now has a fourth pill, Not counted (value `uncounted`, count key `notCounted`). `STOCK_SORTS` and `DEFAULT_SORT = 'lowest'` list the five sorts.
- `parseStockParams(raw)` now returns `{ filter, q, category, sort, page }` and ignores bad values (a wrong sort becomes lowest, a page below 1 becomes 1). `stockHref({...})` builds the address and leaves out anything that is the default, so the plain page stays `/stock`.
- `stockWords('not_counted')` gives `{ text: 'Not counted', tone: 'none' }` (grey, never red).
- `inStockCount(counts)` = all minus sold out and not counted (running low still counts as in stock). `stockNumberText(total)` shows `-` when not counted. `lastAddedText(iso)` gives `Never` or a day like `3 Dec` (Nairobi). `initialOf(name)` is the letter for a photo-less tile. `recentView(item)` is `historyView` plus the product name.
- `checkCountQuantity(text)`: blank is refused (Enter how many you have), 0 to 100,000 is accepted; used by `useCountStock`.
- Tests: 19 now (see [stockView.test.md](../../tests/stockView.test.md)).
- `recentSummary(items, now, limit)` gives the closed Recent changes bar its words: `todayCount`, `countText` (`4 today`, `None today`, `20+ today`) and `lastText` (`+6 JEZI, 19:11`). Today means the Nairobi calendar day.


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
New and changed pieces (nothing removed):
- `STOCK_PILLS` now has a fourth pill, Not counted (value `uncounted`, count key `notCounted`). `STOCK_SORTS` and `DEFAULT_SORT = 'lowest'` list the five sorts.
- `parseStockParams(raw)` now returns `{ filter, q, category, sort, page }` and ignores bad values (a wrong sort becomes lowest, a page below 1 becomes 1). `stockHref({...})` builds the address and leaves out anything that is the default, so the plain page stays `/stock`.
- `stockWords('not_counted')` gives `{ text: 'Not counted', tone: 'none' }` (grey, never red).
- `inStockCount(counts)` = all minus sold out and not counted (running low still counts as in stock). `stockNumberText(total)` shows `-` when not counted. `lastAddedText(iso)` gives `Never` or a day like `3 Dec` (Nairobi). `initialOf(name)` is the letter for a photo-less tile. `recentView(item)` is `historyView` plus the product name.
- `checkCountQuantity(text)`: blank is refused (Enter how many you have), 0 to 100,000 is accepted; used by `useCountStock`.
- Tests: 19 now (see [stockView.test.md](../../tests/stockView.test.md)).
- `recentSummary(items, now, limit)` gives the closed Recent changes bar its words: `todayCount`, `countText` (`4 today`, `None today`, `20+ today`) and `lastText` (`+6 JEZI, 19:11`). Today means the Nairobi calendar day.

---

## UPDATE (Week 30 Day 5, Batch C1c web): the tag on every history line

**New related files:** [stockAdjust.js](../../../src/lib/stockAdjust.js) (guide: [stockAdjust.md](./stockAdjust.md)), [stockAdjust.test.mjs](../../../tests/stockAdjust.test.mjs).

`historyView(item)` now also returns `tag`, made by `movementTag(item)` from `stockAdjust.js`. Example: a Reduce line gives `{ text: 'Reduced: Damaged', tone: 'red' }`. `recentView` inherits it because it spreads `historyView`. One change of behaviour: the old note "First stock count" is no longer shown as `detail`, because the First count tag already says it. Nothing else was removed. A line with another note still shows that note.

**When something goes wrong:** a line shows no tag -> the API item lacks `type`/`reason` (is migration 042 on that database?). A note is missing -> only "First stock count" is hidden on purpose; any other note should show.
