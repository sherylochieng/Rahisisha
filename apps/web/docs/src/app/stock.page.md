**FILE: apps/web/src/app/(authed)/stock/page.js** (Week 30 Day 5, Batch C1)

## RELATED FILES
- [apps/web/src/app/(authed)/stock/page.js](../../../src/app/%28authed%29/stock/page.js) (the code)
- [stock.loading.md](stock.loading.md) (the grey boxes while it waits)
- [StockRow.md](../components/owner/StockRow.md) (one per product)
- [stockView.md](../lib/stockView.md) (pills, addresses, search)
- [apps/web/src/lib/serverApi.js](../../../src/lib/serverApi.js) (`serverGet`)
- [Sidebar.md](../components/owner/Sidebar.md) (the Stock menu item)
- API: GET /v1/stock (stock.controller.js, stockList.service.js)

## WHY THIS FILE EXISTS
The owner's Stock page: what she has, what is running low, what is sold out, with Add stock and History on each product.

## WHY IMPORTANT / DANGER
It draws what the API says and counts nothing, so it cannot disagree with Products or Overview. If the API fails, `serverGet` throws and the error page shows (never fake zeros).

## WHAT IT SOLVES
"What do I need to restock?" in one place, with the fix one tap away.

## SYSTEM DESIGN
Layer: page (Server Component). `Browser -> /stock?filter=low -> page.js -> parseStockParams -> serverGet('/stock?...') -> API -> Postgres RLS -> StockRow (client)`. In: the address. Out: HTML. Never: touch the database or trust the filter without parseStockParams. 10,000 shops: each sees only their own rows (RLS); lists cut at 200 products. Principles: separation of concerns, defence in depth, DRY.

## LINE BY LINE
- `parseStockParams(await searchParams)`: searchParams is a Promise in this Next.js; odd words become safe ones.
- `URLSearchParams` builds `filter=...&q=...` for the API.
- `const { counts, items } = await serverGet(...)`.
- Pills: `<Link>`s from `STOCK_PILLS`; the lit one is orange and has `aria-current`.
- Search: a plain GET `<form action="/stock">` with a hidden filter field, so it needs no JavaScript and keeps the pill.
- List: `items.map` to `StockRow`.
- Empty states: no products at all (link to Products), nothing matches the search, nothing low, nothing sold out.

## HOW TO USE
Open `/stock`; tap a pill; type in Search and press Enter; tap Add stock on a row.

## REUSE IN FUTURE PROJECTS
1. Pharmacy "Inventory": change the endpoint and words.
2. Farm "Produce in store": same pills and search.
Copy: page, loading, stockView, StockRow and its panels, hooks.

## WHEN SOMETHING GOES WRONG
- All pills 0: no products with sizes or stock numbers.
- Error page: API down.
- A pill does nothing: stockHref and STOCK_PILLS disagree.

## IF YOU ONLY READ THIS PART
Server page: parse address, ask API, draw pills, search and rows.

## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The page is now the full list. Added RELATED FILES: [StockToolbar.md](../components/owner/StockToolbar.md), [RecentChanges.md](../components/owner/RecentChanges.md), [Pagination.md](../components/owner/Pagination.md), [StockRow.md](../components/owner/StockRow.md).
- Reads `filter, q, category, sort, page` with `parseStockParams`, then asks the API for `/stock?...` and `/stock/recent?limit=3` at the same time (`Promise.all`).
- Layout top to bottom: header with **+ Add product** (to /products/new); four summary cards (In stock, Running low, Sold out, Not counted; orange when above zero); **Recent changes**; pills (All, Running low, Sold out, Not counted); toolbar (search with x, category picker, sort); column names (wide screens); the rows; page links.
- Pills and cards keep the search, category and sort and go back to page 1 (`stockHref` leaves page out).
- Empty states: no products at all, nothing matches (with a Clear link), nothing running low, nothing sold out, everything counted.
- **When something goes wrong:** blank page: one of the two API calls failed (open /v1/stock and /v1/stock/recent in the network tab). Wrong In stock number: `inStockCount` in stockView.js.


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The page is now the full list. Added RELATED FILES: [StockToolbar.md](../components/owner/StockToolbar.md), [RecentChanges.md](../components/owner/RecentChanges.md), [Pagination.md](../components/owner/Pagination.md), [StockRow.md](../components/owner/StockRow.md).
- Reads `filter, q, category, sort, page` with `parseStockParams`, then asks the API for `/stock?...` and `/stock/recent?limit=3` at the same time (`Promise.all`).
- Layout top to bottom: header with **+ Add product** (to /products/new); four summary cards (In stock, Running low, Sold out, Not counted; orange when above zero); **Recent changes**; pills (All, Running low, Sold out, Not counted); toolbar (search with x, category picker, sort); one table box holding the column names (wide screens, with its own SKU column) and the rows divided by thin lines; page links.
- Pills and cards keep the search, category and sort and go back to page 1 (`stockHref` leaves page out).
- Empty states: no products at all, nothing matches (with a Clear link), nothing running low, nothing sold out, everything counted.
- **When something goes wrong:** blank page: one of the two API calls failed (open /v1/stock and /v1/stock/recent in the network tab). Wrong In stock number: `inStockCount` in stockView.js.


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The page is now the full list. Added RELATED FILES: [StockToolbar.md](../components/owner/StockToolbar.md), [RecentChanges.md](../components/owner/RecentChanges.md), [Pagination.md](../components/owner/Pagination.md), [StockRow.md](../components/owner/StockRow.md).
- Reads `filter, q, category, sort, page` with `parseStockParams`, then asks the API for `/stock?...` and `/stock/recent?limit=20` at the same time (`Promise.all`).
- Top to bottom: header with **+ Add product** (to /products/new); four summary cards (In stock, Running low, Sold out, Not counted; orange when above zero); **Recent changes** (one bar with a count); pills; the toolbar (search with an orange Search button, category picker, sort); the column names on one line (wide screens); one card per product with a small gap; page links.
- Each card gets `categoryHref` (the same list filtered to that category, other settings kept).
- Pills and cards keep the search, category and sort and go back to page 1 (`stockHref` leaves page out).
- Empty states: no products at all, nothing matches (with a Clear link), nothing running low, nothing sold out, everything counted.
- **When something goes wrong:** blank page: one of the two API calls failed (check /v1/stock and /v1/stock/recent in the network tab). Wrong In stock number: `inStockCount`. Wrong "today" count: `recentSummary` (Nairobi day).


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The page is now the full list. Added RELATED FILES: [StockToolbar.md](../components/owner/StockToolbar.md), [RecentChanges.md](../components/owner/RecentChanges.md), [Pagination.md](../components/owner/Pagination.md), [StockRow.md](../components/owner/StockRow.md).
- Reads `filter, q, category, sort, page` with `parseStockParams`, then asks the API for `/stock?...` and `/stock/recent?limit=20` at the same time (`Promise.all`).
- Top to bottom: header with **+ Add product** (to /products/new); four summary cards (In stock, Running low, Sold out, Not counted; orange when above zero); **Recent changes** (one bar with a count); pills; the toolbar (search with an orange Search button, category picker, sort); the column names on one line (wide screens); one card per product with a small gap; page links.
- Each card gets `categoryHref` (the same list filtered to that category, other settings kept).
- Pills and cards keep the search, category and sort and go back to page 1 (`stockHref` leaves page out).
- Empty states: no products at all, nothing matches (with a Clear link), nothing running low, nothing sold out, everything counted.
- **When something goes wrong:** blank page: one of the two API calls failed (check /v1/stock and /v1/stock/recent in the network tab). Wrong In stock number: `inStockCount`. Wrong "today" count: `recentSummary` (Nairobi day).

