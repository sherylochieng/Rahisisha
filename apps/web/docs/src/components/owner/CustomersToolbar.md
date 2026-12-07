**FILE: apps/web/src/components/owner/CustomersToolbar.js** (Week 31 Day 2, Customers page: search and sort)

RELATED FILES
- [CustomersToolbar.js](../../../../src/components/owner/CustomersToolbar.js) : the code.
- [customersView.md](../../lib/customersView.md) : customersHref and the sort choices.
- [customers.page.md](../../app/customers.page.md) : draws it.
- [customersLayout.test.md](../../../tests/customersLayout.test.md) : test 5 checks page 1 on every change.

## WHY THIS FILE EXISTS
Typing a name and choosing a sort need a browser. This is the one small client piece of the page.

## WHY IMPORTANT
The choice lives in the address, so refresh, a shared link and the back button keep your search.

## DANGER
Every change must return to page 1, or a new search can land on a page that does not exist. Use the ref, not stale params.

## WHAT IT SOLVES
You type "wanj", press Search, and only Wanjiru is listed.

## SYSTEM DESIGN
Layer: component (client). `owner types -> [toolbar] -> router.replace(customersHref) -> server page re-reads the address`. It never fetches or filters itself. Principles: URL as state, thin shell, DRY (shared SearchBox and SortSelect).

## RULES
1. A change keeps the filter and the other choice. 2. A change goes to page 1. 3. Clearing empties q.

## HOW TO USE
`<CustomersToolbar params={params} />` with params from `parseCustomersParams`.

## REUSE IN FUTURE PROJECTS
Any list with search and one sort: swap the sort list and the href function. Copy this file, the two shared controls and run the layout test.

## LINE BY LINE
`useState(params.q)` holds what is typed. `useRef(params)` keeps the latest words. `go(change)` merges the change, sets `page: 1` and calls `router.replace(..., { scroll: false })`. The effect copies the address search back into the box when it changes elsewhere (a tile, back button). `SearchBox` runs `go({ q })` on Search or Clear; `SortSelect` runs `go({ sort })`.

## WHEN SOMETHING GOES WRONG
Box resets while typing: the effect must depend only on `params.q`. Search lands on an empty page: the reset to page 1 is missing.

## IF YOU ONLY READ THIS PART
Search and sort write to the address, always from page 1.
