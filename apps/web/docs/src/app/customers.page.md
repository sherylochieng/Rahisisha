**FILE: apps/web/src/app/(authed)/customers/page.js** (Week 31 Day 2, Customers page)

RELATED FILES
- [page.js](../../../src/app/(authed)/customers/page.js) : the code.
- [customers.loading.md](customers.loading.md) : the grey boxes.
- [customers.id.page.md](customers.id.page.md) : where a row leads.
- [customersView.md](../lib/customersView.md) : every rule.
- [CustomersToolbar.md](../components/owner/CustomersToolbar.md), [CustomerRow.md](../components/owner/CustomerRow.md) : the pieces.
- [customers.controller.md](../../../../api/docs/src/controllers/customers.controller.md) : the API it reads.
- [customersLayout.test.md](../../tests/customersLayout.test.md) : the layout checks.

## WHY THIS FILE EXISTS
"Who buys from me, who is new, who comes back, who has gone quiet?" Four tiles, search, sort and a table.

## WHY IMPORTANT
It turns orders into people you can message, which is how a small shop gets repeat sales.

## DANGER
serverGet is loud on purpose: a failing API must show an error page, never a calm empty list. Keep it a server component. Phone numbers are private to the shop.

## WHAT IT SOLVES
"Mercy Atieno: gone quiet, last order 74 days ago" is two taps from a ready WhatsApp message.

## SYSTEM DESIGN
Layer: page (server). `phone -> [page] -> serverGet /v1/customers -> tiles + toolbar + rows + pagination`. Principles: server-first, thin page over pure rules, URL as state.

## RULES
Four tiles are filters. Tiles ignore the search. Only people with a paid order are listed. 20 per page. A row opens the customer page.

## HOW TO USE
Open Customers in the menu. Tap a tile to filter, type to search, pick a sort, tap a row.

## REUSE IN FUTURE PROJECTS
Any client list with segments (salon clients, farm buyers): copy the page, the lib and the API pair; change labels and the segments.

## LINE BY LINE
`parseCustomersParams(await searchParams)` makes safe words. `serverGet(customersApiPath(params))` reads the API. `customersTiles`, `customersRows` shape it. The tiles section draws four `StatTile`s with `href`, so they show an arrow and light when chosen. `CustomersToolbar` is the search and sort. Empty list: `EmptyState` with `customersEmpty`. Otherwise `ColumnHeaderBar`, the rows, then `Pagination` whose `hrefFor` keeps your filter, search and sort.

## WHEN SOMETHING GOES WRONG
Error page: API off or signed out. A customer is missing: they never paid. Pagination shows nothing: only one page.

## IF YOU ONLY READ THIS PART
Server page: safe words in, API call, tiles, search/sort, table, pages.

## UPDATE (Week 31 Day 2, WhatsApp message builder)
The page asks [ownerShop](../lib/ownerShop.md) for the shop name and link and passes them to `customersRows`, so every row has a WhatsApp button with its own message. The table has a sixth column for the button. Test 10 in customersLayout.test.mjs checks the page uses the session-based helper.
