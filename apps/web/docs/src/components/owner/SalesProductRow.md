# **apps/web/src/components/owner/SalesProductRow.js**: one row of the "What sold" table

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/web/src/components/owner/SalesProductRow.js](../../../../src/components/owner/SalesProductRow.js): the code this guide explains.
- [salesProductsView.md](../../lib/salesProductsView.md): builds the row object and the shared grid. [TodayRow.md](TodayRow.md): the same "one tappable row" idea.
- [sales.page.md](../../app/sales.page.md): draws one per product. Test: [salesLayout.test.md](../../../tests/salesLayout.test.md) (test 4).

## WHY THIS FILE EXISTS / WHY IMPORTANT
One product's line: name, units, money in, profit, margin. It is where the owner reads her money, so "No cost yet" must look different from a real profit.

## DANGER
It only draws what `salesProductRows` gives it. The whole row is ONE link: a link inside a link breaks taps on phones.

## WHAT IT SOLVES
Tap "Floral dress" and you land on the Products list searched for that name.

## SYSTEM DESIGN
Presentational (server-safe, no state, no fetch). Flow: `page -> salesProductRows -> [SalesProductRow] -> HTML`. In: `row`. Out: one link. Never formats money itself. DRY: the same `SALES_TABLE_GRID` as the grey title bar.

## SYSTEM DESIGN PRINCIPLE
Thin shell over a pure lib; one grid class shared with the header so columns line up.

## RULES
Phone: the name with one grey line (sold, sales, profit and margin). From `sm` up: five columns. A loss is red; "No cost yet" is grey; a partly costed product adds a small "N units without cost".

## LINE BY LINE
```js
function profitClass(row) { if (!row.hasProfit) return 'text-gray-400'; return row.isLoss ? 'font-semibold text-red-600' : 'font-semibold text-brand-navy'; }
```
Grey for no cost, red for a loss, navy bold for a profit.
```js
<Link href={row.href} className={`block rounded-lg px-2 py-3 transition hover:bg-gray-50 ${SALES_TABLE_GRID}`}>
```
The one link; on `sm` and up it becomes the five-column grid.
The first column holds the name and, on phones only (`sm:hidden`), the grey line. The other four cells are `hidden sm:block` and right-aligned so numbers line up under their titles; the profit cell also shows `partialText`.

## HOW TO USE
`rows.map((row) => <li key={row.key}><SalesProductRow row={row} /></li>)`

## REUSE IN FUTURE PROJECTS
Salon app "Services sold": Service | Bookings | Revenue | Profit | Margin. Farm marketplace: Crop | Kilos | Revenue | Profit | Margin. Checklist: this file, the lib's row builder and grid. First test: `node --test tests/salesLayout.test.mjs`.

## WHEN SOMETHING GOES WRONG
Columns misaligned with the grey bar -> the row and the bar use different grid classes. A link inside a link -> someone added a button in the row (layout test 4).

## IF YOU ONLY READ THIS PART
One link per row, five aligned columns, "No cost yet" in grey.
