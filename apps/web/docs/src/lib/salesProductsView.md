# **apps/web/src/lib/salesProductsView.js**: the words and rules of the new Sales page

*(Week 31 Day 1, Sales page option B)*

**RELATED FILES**
- [apps/web/src/lib/salesProductsView.js](../../../src/lib/salesProductsView.js): the code this guide explains.
- [salesView.md](salesView.md): the period tabs (now with All time), `kes`, `bestSellerHref`. [profitView.js](../../../src/lib/profitView.js): `signedKes`, `percentText`.
- [sales.page.md](../app/sales.page.md): the page that uses it. [SalesToolbar.md](../components/owner/SalesToolbar.md) and [SalesProductRow.md](../components/owner/SalesProductRow.md): the components.
- API: `apps/api/src/services/salesProductsParams.js` (the allowed sort words) and `salesProducts.service.js` (the rows).
- Test: [salesProductsView.test.md](../../tests/salesProductsView.test.md).

## WHY THIS FILE EXISTS
Every rule of the new Sales page that is not drawing: safe address words, the sort choices, how a table row reads ("KES 21,600", "No cost yet", "35%"), what the Profit tile says and what an empty table says.

## WHY IMPORTANT
Money words. A wrong word is a wrong number on the owner's screen. Pure rules in one tested file keep the page a thin shell.

## DANGER
A sort word the API does not know silently falls back to "Most sales" (web test 12 keeps both lists equal). A product with no cost price must read "No cost yet", never "KES 0", which would tell the owner she made no profit.

## WHAT IT SOLVES
`/sales?period=30d&sort=profit&q=dress&page=2` becomes safe options, the API path, readable rows and a Profit tile.

## SYSTEM DESIGN
Layer: lib (pure; no network, no React). Flow: `Owner phone -> sales/page.js -> [salesProductsView] -> serverGet(API path) -> API -> Postgres (RLS)`. In: address words and API answers. Out: options, paths, view objects. Never: fetches, reads the clock or counts money (the API counts; this file only words it). A change in the API answer shape is absorbed here, in one place.

## SYSTEM DESIGN PRINCIPLE
Functional core / imperative shell, single source of truth for words, DRY (reuses `kes`, `signedKes`, `percentText`).

## RULES
1. Period must be a tab, else 7d. 2. Sort must be one of four words, else Most sales. 3. `q` cut to 60. 4. Page a whole number 1 to 1000, else 1. 5. Defaults are left out of addresses. 6. `null` profit reads "No cost yet".

## LINE BY LINE
```js
export const SALES_SORT_CHOICES = [{ value: 'sales', label: 'Most sales' }, ... 'sold', 'profit', 'name'];
```
What the sort box offers; the first is the default and is left out of addresses.
```js
export const SALES_TABLE_GRID = 'sm:grid sm:grid-cols-[minmax(0,1fr)_4rem_7.5rem_7.5rem_4.5rem] ...';
```
One grid class shared by the grey bar and every row, so the five columns line up. Phones do not use the grid.
```js
export function parseSalesPageParams(raw) { ... }
```
Each word is checked against its rule (tab list, sort list, 60 characters, page limits). Repeated words use the first. Never throws.
```js
function queryString(params, withPeriod) { ... }  export function salesPageHref(params) { ... }  export function salesProductsApiPath(params) { ... }
```
`salesPageHref` builds the page address and leaves defaults out (`/sales` for 7 days, `/sales?period=30d&q=dress` otherwise). `salesProductsApiPath` always sends the period so a default is never assumed in two places. `salesTabHref(period, q)` keeps the search word and restarts sort, category and page.
```js
export function salesProductRows(items) { ... }
```
Per product: `soldText`, `salesText` (`kes`), `profitText` (`signedKes`, or "No cost yet" when `profitCents` is null), `marginText`, `isLoss`, `partialText` ("1 unit without cost" when some units had no cost) and `href` to the Products list searched for the name.
```js
export function salesProfitTile(profit) { ... }
```
Profit and "N% margin" (green for profit, red for a loss). No costs yet: a dash and "Add cost prices to see profit". No answer: a dash and a quiet line.
```js
export function missingCostNote(profit) { ... }  export function barsTitle(period) { ... }  export function salesTableEmpty(params, hasAnySales) { ... }
```
The orange line under the table (with an "Add costs" link to Today's missing-costs tile); "Sales each day, last 30 days" for All time; "No matches" when a search or category hides real sales, otherwise "No sales yet".

## HOW TO USE
```js
const params = parseSalesPageParams(await searchParams);
const answer = await serverGet(salesProductsApiPath(params));
const rows = salesProductRows(answer.items);
```

## REUSE IN FUTURE PROJECTS
- Salon app "Services sold": rename the sort words (revenue, bookings, name), keep parse/href/rows. - School fee app "Fees by class": same table words.
- Checklist: this file, its test, the API params file, the row component. First test: `node --test tests/salesProductsView.test.mjs`. Specific to Rahisisha: KES and "No cost yet". General: the pattern.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where | Fix |
|---|---|---|---|
| Wrong sort lit | word not in `SALES_SORT_CHOICES` | the address | use a listed word |
| KES 0 for an uncosted product | API sent 0, not null | API shape test 2 | fix the API |
| Page numbers lose the search | `salesPageHref` not given `q` | the page | pass `params` |

## IF YOU ONLY READ THIS PART
Safe address words in, readable rows and tiles out. No cost price reads "No cost yet", never zero.

## UPDATE (Week 31 Day 2, Add costs)
`missingCostNote` now points its "Add costs" link at `/costs` (the new quick list, see [costsView.md](costsView.md)) instead of `/today?filter=cost`. Nothing else changed. If the note opens the wrong page, check the `href` in `missingCostNote` and test 11 in salesProductsView.test.mjs.
