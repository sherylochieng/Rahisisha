**FILE: apps/web/src/components/owner/StockReportToolbar.js** (Week 31 Day 2, Stock report tab A)

RELATED FILES
- [StockReportToolbar.js](../../../../src/components/owner/StockReportToolbar.js) : the code.
- [stockReportView.md](../../lib/stockReportView.md) : STOCK_REPORT_SORTS and stockReportHref.
- [SalesToolbar.md](SalesToolbar.md) : the sibling it copies.
- [reports.stock.page.md](../../app/reports.stock.page.md) : draws it.
- [stockReportLayout.test.md](../../../tests/stockReportLayout.test.md) : layout rules.

## WHY THIS FILE EXISTS
The row of search box, category and sort above the table. It only changes the address; the server page does the rest.

## WHY IMPORTANT / DANGER
The address is the state, so Back, refresh and sharing a link work. Every change must return to page 1. `router.replace` (not push) keeps Back clean.

## WHAT IT SOLVES
Type "dress", press Enter: the table shows dresses only, on page 1.

## SYSTEM DESIGN
Layer: component (client). `you -> [toolbar] -> router.replace(address) -> server page -> API`. Never fetches. On a phone the search box gets its own line. Principle: URL as state; thin shell over shared parts (DRY).

## RULES
1. Each change goes to page 1. 2. A `latest` ref so a change never uses old words. 3. The text box follows the address.

## HOW TO USE
`<StockReportToolbar params={params} categories={categories} />`

## REUSE IN FUTURE PROJECTS
Any list page: swap the href builder and the sort choices.

## LINE BY LINE
`const [text, setText] = useState(params.q);` what is typed now. `latest.current = params;` newest words. `go(change)` writes the new address with `page: 1`. The `useEffect` on `params.q` refreshes the box after Back. The JSX arranges SearchBox, CategoryPicker (only if categories exist) and SortSelect.

## WHEN SOMETHING GOES WRONG
Old page number kept: `go` lost `page: 1`. Old word after Back: the effect is missing.

## IF YOU ONLY READ THIS PART
Search, category and sort write the address and go back to page 1.
