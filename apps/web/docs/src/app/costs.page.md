**FILE: apps/web/src/app/(authed)/costs/page.js** (Week 31 Day 2, Add costs quick list)

RELATED FILES
- [page.js](../../../src/app/(authed)/costs/page.js) : the code.
- [costs.loading.md](costs.loading.md) : the grey boxes.
- [AddCostsForm.md](../components/owner/AddCostsForm.md) : the form.
- [costsView.md](../lib/costsView.md) : address words, API path, rows.
- [sales.page.md](sales.page.md), [today.page.md](today.page.md) : the pages that link here.
- API: apps/api/src/controllers/costs.controller.js (GET /v1/costs).

## WHY THIS FILE EXISTS
One place to type the cost of every product sold without one, so Sales profit shows.

## WHY IMPORTANT
Profit is the number owners care about most; this is the shortest road from "profit unknown" to a real profit.

## DANGER
`serverGet` is loud on purpose: a failing API must show an error page, never a calm "all done" list. Keep the page a server component.

## WHAT IT SOLVES
41 products sold without a cost: open `/costs`, type costs for the biggest sellers, tap Save costs.

## SYSTEM DESIGN
Layer: page (server). `Owner phone -> [costs page] -> serverGet /v1/costs -> costRows -> AddCostsForm -> POST /v1/costs`. In `?page`; out the page. One small request per visit.

## SYSTEM DESIGN PRINCIPLE
Server-first rendering; thin page over pure rules; one source of truth for the address.

## RULES
Bad `?page` becomes 1; an empty list shows a calm box; page numbers only when more than one page.

## HOW TO USE
Link with `href="/costs"` (the Sales note and the Today footnote do).

## REUSE IN FUTURE PROJECTS
Any "fix the gaps" page: server list plus one client form; change the API path and the words.

## LINE BY LINE
`parseCostsPageParams(await searchParams)` makes the page word safe. `serverGet(costsApiPath(params))` asks the API. `costRows(data?.items)` shapes the rows. The `SectionCard` holds the `EmptyState` or `AddCostsForm key={list.page}` plus the "save before the next page" sentence and `Pagination` (noun "products", `hrefFor` = `costsHref`).

## WHEN SOMETHING GOES WRONG
Error page: API off or signed out. Always empty though Sales says costs are missing: check GET /v1/costs in the network tab.

## IF YOU ONLY READ THIS PART
A server list of products with no cost and one form to fill them.
