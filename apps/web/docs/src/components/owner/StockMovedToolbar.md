**FILE: apps/web/src/components/owner/StockMovedToolbar.js** (Week 31 Day 2, tab B search, category, sort)

RELATED FILES
- [StockMovedToolbar.js](../../../../src/components/owner/StockMovedToolbar.js) : the code.
- [stockMovedView.md](../../lib/stockMovedView.md) : STOCK_MOVED_SORTS and stockMovedHref.
- [StockReportToolbar.md](StockReportToolbar.md) : the tab A sibling.
- [reports.stock.moved.page.md](../../app/reports.stock.moved.page.md) : draws it.
- [stockMovedLayout.test.md](../../../tests/stockMovedLayout.test.md) : layout rules.

## WHY THIS FILE EXISTS
The row of search box, category and sort above "Products that moved". It only changes the address; the server page does the rest.

## WHY IMPORTANT
The address is the state, so Back, refresh and sharing work, and the period you picked is kept.

## DANGER
Every change must return to page 1 and keep the period (`...latest.current`). Use replace, not push, or Back fills with steps.

## WHAT IT SOLVES
On 7 days, search "dress": the table shows dresses for 7 days, on page 1.

## SYSTEM DESIGN
Layer: component (client). `you -> [toolbar] -> router.replace -> server page -> API`. Never fetches.

## SYSTEM DESIGN PRINCIPLE
URL as state; thin shell over shared parts (SearchBox, CategoryPicker, SortSelect).

## RULES
1. Each change returns to page 1. 2. A `latest` ref so a change never uses old words. 3. The text box follows the address (Back button, or a period pill).

## HOW TO USE
`<StockMovedToolbar params={params} categories={categories} />`

## REUSE IN FUTURE PROJECTS
Any list page: swap the href builder and sort choices.

## LINE BY LINE
`const latest = useRef(params); latest.current = params;` always the newest words. `go(change)` calls `router.replace(stockMovedHref({ ...latest.current, ...change, page: 1 }), { scroll: false })`. The `useEffect` on `params.q` refreshes the box text. Then SearchBox, CategoryPicker (only if there are categories) and SortSelect.

## WHEN SOMETHING GOES WRONG
A search resets the period: `...latest.current` was lost. A change keeps an old page: `page: 1` was lost.

## IF YOU ONLY READ THIS PART
Changes the address, back to page 1, period kept.
