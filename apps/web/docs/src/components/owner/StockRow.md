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

## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The row is now a list row, not a card. Added RELATED FILES: [ProductThumb.md](../shared/ProductThumb.md), [CountStockPanel.md](CountStockPanel.md), [useCountStock.md](../../hooks/useCountStock.md), [stockView.md](../../lib/stockView.md) (`stockNumberText`, `lastAddedText`).
- **Columns:** photo tile with name and SKU, Category, Stock number, Status, Last added, buttons. `STOCK_GRID` is exported so the page's column header uses the same grid.
- **Whole row clickable:** `role="button"`, `tabIndex`, Enter and Space work; `aria-expanded` says if it is open. The buttons call `stopPropagation` so a tap on Update stock does not also toggle the row.
- **One panel at a time:** `show('update' | 'count' | 'history')` closes the others first; tapping the open one closes it.
- **Not counted rows** show Count stock (CountStockPanel) instead of Update stock.
- **Removed on purpose:** the name no longer links to the Products list (the whole row is the target now); `sizesSummary` and `productsHref` are no longer used here (they remain in their files).
- **When something goes wrong:** row will not open: a parent swallows clicks. Panel flashes shut: the click reached both the button and the row; check `stop`.


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The row is now a list row, not a card. Added RELATED FILES: [ProductThumb.md](../shared/ProductThumb.md), [CountStockPanel.md](CountStockPanel.md), [useCountStock.md](../../hooks/useCountStock.md), [stockView.md](../../lib/stockView.md) (`stockNumberText`, `lastAddedText`).
- **Look:** rows are NOT separate cards. They sit inside one table box (built in `page.js`), divided by thin lines, so the numbers read down the page at a glance. The status is a small coloured tag (Running low orange, In stock green, Sold out red, Not counted grey) and the main button says just **Update** (or **Count stock**).
- **Columns:** Item (photo tile and name), Category, SKU, Stock, Status, Last added, Actions. On a phone the SKU moves under the name and the columns stack. `STOCK_GRID` is exported so the page's column header uses the same grid.
- **Whole row clickable:** `role="button"`, `tabIndex`, Enter and Space work; `aria-expanded` says if it is open. The buttons call `stopPropagation` so a tap on Update stock does not also toggle the row.
- **One panel at a time:** `show('update' | 'count' | 'history')` closes the others first; tapping the open one closes it.
- **Not counted rows** show Count stock (CountStockPanel) instead of Update stock.
- **Removed on purpose:** the name no longer links to the Products list (the whole row is the target now); `sizesSummary` and `productsHref` are no longer used here (they remain in their files).
- **When something goes wrong:** row will not open: a parent swallows clicks. Panel flashes shut: the click reached both the button and the row; check `stop`.


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The row is now a list row, not a card with two buttons. Added RELATED FILES: [ProductThumb.md](../shared/ProductThumb.md), [CountStockPanel.md](CountStockPanel.md), [useCountStock.md](../../hooks/useCountStock.md), [stockView.md](../../lib/stockView.md) (`stockNumberText`, `lastAddedText`), [productsHref](../../lib/productsHref.md).
- **Look (the mockup you approved):** each product is its own rounded card with a small gap, like the Orders cards. Hover: navy border on light orange. Open: navy ring on light orange, and the panel under it has a blue top border on a light blue background so it is easy to see.
- **Columns:** Item (photo, name in full, SKU small under it), Category (in full), Stock, Status (coloured tag), Added, Actions. The three row buttons are the same size.
- **Two clicks inside a row:** the name opens the product on the Products page; the category (blue) filters the Stock list to it, through the `categoryHref` prop that page.js builds. Both call `stopPropagation` so they do not also open the row.
- **Whole row clickable:** `role="button"`, `tabIndex`, Enter and Space; `aria-expanded` says if it is open. The buttons call `stopPropagation` too.
- **One panel at a time:** `show('update' | 'count' | 'history')` closes the others first; tapping the open one closes it.
- **Not counted rows** show Count stock (CountStockPanel) instead of Update.
- **Removed on purpose:** `sizesSummary` is no longer used here (it remains in its file). The name used to link to the Products list too; it still does, now from the name only.
- **When something goes wrong:** row will not open: a parent swallows clicks. Panel flashes shut: the click reached both the button and the row; check `stop`. Category tap does nothing: `categoryHref` was not passed.


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The row is now a list row, not a card with two buttons. Added RELATED FILES: [ProductThumb.md](../shared/ProductThumb.md), [CountStockPanel.md](CountStockPanel.md), [useCountStock.md](../../hooks/useCountStock.md), [stockView.md](../../lib/stockView.md) (`stockNumberText`, `lastAddedText`), [productsHref](../../lib/productsHref.md).
- **Look (the mockup you approved):** each product is its own rounded card with a small gap, like the Orders cards. Hover: navy border on light orange. Open: navy ring on light orange, and the panel under it has a blue top border on a light blue background so it is easy to see.
- **Columns:** Item (photo, name in full, SKU small under it), Category (in full), Stock, Status (coloured tag), Added, Actions. The three row buttons are the same size.
- **Two clicks inside a row:** the name opens the product on the Products page; the category (blue) filters the Stock list to it, through the `categoryHref` prop that page.js builds. Both call `stopPropagation` so they do not also open the row.
- **Whole row clickable:** `role="button"`, `tabIndex`, Enter and Space; `aria-expanded` says if it is open. The buttons call `stopPropagation` too.
- **One panel at a time:** `show('update' | 'count' | 'history')` closes the others first; tapping the open one closes it.
- **Not counted rows** show Count stock (CountStockPanel) instead of Update.
- **Removed on purpose:** `sizesSummary` is no longer used here (it remains in its file). The name used to link to the Products list too; it still does, now from the name only.
- **When something goes wrong:** row will not open: a parent swallows clicks. Panel flashes shut: the click reached both the button and the row; check `stop`. Category tap does nothing: `categoryHref` was not passed.

---

## UPDATE (Week 30 Day 5, Batch C1c web): Update stock with three tabs

**New related files:** [useUpdateStock.js](../../../../src/hooks/useUpdateStock.js), [UpdateStockPanel.js](../../../../src/components/owner/UpdateStockPanel.js) (guides: [useUpdateStock.md](../../hooks/useUpdateStock.md), [UpdateStockPanel.md](./UpdateStockPanel.md)), [stockAdjust.js](../../../../src/lib/stockAdjust.js).

The counted row's orange button now reads **Update stock** and opens `UpdateStockPanel` (tabs Add, Reduce, Count) through `useUpdateStock`, instead of `useAddStock` and `AddStockPanel`. Those two files are kept (nothing deleted); this row just no longer uses them. In the code the hook's variable is now `update` (it was `add`). The Not counted row still shows **Count stock** with the first-count panel. Row buttons use the Orders size (88 x 32, 12px bold): `buttonClass('rowPrimary')` and `buttonClass('row')`. The blue hint under an open row now says "Tap Update stock to add, reduce or count, or History to see every change."

**When something goes wrong:** the button opens the old Add-only panel -> an old copy of StockRow; check it imports `useUpdateStock`.

---

## UPDATE (6 Dec, shared UI kit v1): the Orders look

**New related files:** [ListCard.js](../../../../src/components/shared/ListCard.js), [theme.js](../../../../src/lib/theme.js), [stockColumns.js](../../../../src/lib/stockColumns.js).

- The row is now a `ListCard`: white with a grey outline, and **light orange with an orange outline when open** (it was navy). That is the same card as an Orders order.
- The status word uses `THEME.statusTag` with `STATUS_TONES` (the old local `PILL` colour table was removed because `STATUS_TONES` holds the same four colours; nothing else was lost).
- Name and SKU use `THEME.cardName` and `THEME.cardMeta` (SKU is now 12px like the Orders meta line, it was 11px).
- The button whose panel is open turns **light orange with an orange outline** (`buttonClass('rowActive')`); closed, Update stock and Count stock are solid orange and History is white.
- `STOCK_GRID` moved to `lib/stockColumns.js` so the title bar and the rows share it. It is still re-exported from `StockRow.js`, so old imports keep working. The grid now starts at 640px (it was 768px).

## UPDATE (6 Dec, phone fix): phone layout

On a phone the photo and name box now has `w-full` (its own line) and the buttons box has `w-full` (their own line); `sm:w-auto` hands both back to the grid column from the sm breakpoint. Before, the name box shared a line with the category, number and tag and was squeezed so the name printed one letter per line. Nothing else changed. Guarded by [stockMobileLayout test](../../../tests/stockMobileLayout.test.md). If names look squeezed again, check these two class lists first.
