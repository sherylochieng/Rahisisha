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
