**FILE: apps/web/src/components/owner/StockRow.js** (Week 30 Day 5, Batch C1)

## RELATED FILES
- [apps/web/src/components/owner/StockRow.js](../../../../src/components/owner/StockRow.js) (the code)
- [apps/web/src/app/(authed)/stock/page.js](../../../../src/app/%28authed%29/stock/page.js) and [guide](../../app/stock.page.md) (draws one per product)
- [useAddStock.md](../../hooks/useAddStock.md) and [useStockHistory.md](../../hooks/useStockHistory.md) (the behaviour)
- [AddStockPanel.md](AddStockPanel.md) and [StockHistory.md](StockHistory.md) (the two panels)
- [stockView.md](../../lib/stockView.md) (`stockWords`, `sizesSummary`)
- [apps/web/src/lib/productsHref.js](../../../../src/lib/productsHref.js) (name link to the Products list)
- [apps/web/src/components/owner/buttonStyles.js](../../../../src/components/owner/buttonStyles.js)

## WHY THIS FILE EXISTS
One product's row on the Stock page: name, sizes, total with words, and two buttons (Add stock, History) that open a panel under the row. It is a client component because buttons open panels and call the API.

## WHY IMPORTANT / DANGER
After Add stock the page must refresh (`router.refresh()`), or the old number stays. Only one panel opens at a time so two forms never fight. If the toggle guards are removed both panels open together.

## WHAT IT SOLVES
"Handbag, M 1, L 1, total 2, Running low". Tap Add stock, type 10, the row now reads 12, In stock.

## SYSTEM DESIGN
Layer: component (client). `page.js (server) -> StockRow -> hooks -> API`; `router.refresh()` re-runs the server page. In: `item { productId, name, total, stockLabel, variants }`. Out: a row and its panels. Never: fetch the list. 200 rows: each row holds its own small state; nothing loads until a button is pressed.
Principles: separation of concerns (server reads, client acts), DRY (shared hooks and buttonClass).

## LINE BY LINE
- `'use client'`: needed for state and buttons.
- `const router = useRouter();` gives `refresh`.
- `stockWords(item.stockLabel)` and `sizesSummary(item.variants)`: the words under the name and beside the total.
- `useAddStock({ variants, onAdded: () => router.refresh() })`: the form behaviour; refresh after save.
- `useStockHistory({ productId })`: the history behaviour.
- `openAdd` / `openHistory`: close the other panel first, then toggle this one.
- `<Link href={productsHref({ q: item.name })}>`: the name opens that product in the Products list.
- `TONE` map: ok green, low amber, out red for the total and its words.
- Buttons carry `aria-expanded` so screen readers know a panel is open.

## HOW TO USE
`{items.map((item) => <StockRow key={item.productId} item={item} />)}` inside a `<ul>`.

## REUSE IN FUTURE PROJECTS
1. CRM customer row with "Message" and "History" buttons: swap the hooks and panels.
2. Salon "Services" list with "Add slots": same structure.
Copy: this file, two hooks, two panels, buttonStyles.

## WHEN SOMETHING GOES WRONG
- Number unchanged after save: `router.refresh` not called.
- Both panels open: toggle guards removed.
- Buttons overflow on a phone: the `flex-wrap` classes changed.

## IF YOU ONLY READ THIS PART
A row with two buttons; the hooks do the work, refresh after save.
