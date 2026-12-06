**FILE: apps/web/src/components/owner/StockToolbar.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/components/owner/StockToolbar.js](../../../../src/components/owner/StockToolbar.js) (the code)
- [SearchBox.md](../shared/SearchBox.md), [CategoryPicker.md](../shared/CategoryPicker.md), [SortSelect.md](../shared/SortSelect.md) (the three controls)
- [stockView.md](../../lib/stockView.md) (`stockHref`, `STOCK_SORTS`)
- [stock.page.md](../../app/stock.page.md) (renders it)

## WHY THIS FILE EXISTS
Search, category and sort all change the page address. One file does that for all three.

## WHY IMPORTANT / DANGER
The address is the single source of truth, so refresh, Back and shared links keep your view. Forgetting to go back to page 1 would leave you on a page that no longer exists.

## WHAT IT SOLVES
Type oil, tap Search or press Enter, the list narrows; tap x, everything returns.

## SYSTEM DESIGN
`controls -> StockToolbar -> router.replace(stockHref(...)) -> server page re-reads the API`. The search runs only when you tap Search or press Enter, so typing sends no request per letter.

## RULES
Any change resets page to 1; `replace` (not push) so Back does not step through letters; `scroll:false` keeps your place.

## LINE BY LINE
```js
const latest = useRef(params); latest.current = params;
```
Always the newest params, so a delayed search never uses an old filter.
```js
function go(change) { router.replace(stockHref({ ...latest.current, ...change, page: 1 }), { scroll: false }); }
```
Build the new address with the change, back to page 1.
```js
useEffect(() => { if (clean !== latest.current.q) go({ q: clean }); }, [debounced]);
```
Search once you stop typing, but not when the box already matches the address.
```js
useEffect(() => { setText(params.q); }, [params.q]);
```
If the address changes from outside (Back button), the box follows.

## HOW TO USE
`<StockToolbar params={{ filter, q, category, sort }} categories={categories} />`

## REUSE IN FUTURE PROJECTS
The Products page toolbar is this with its own href builder and sort choices.

## WHEN SOMETHING GOES WRONG
List does not change: look at the address bar. If it changed, the page is not re-reading the API; if not, `go` was not called.

## IF YOU ONLY READ THIS PART
Three controls, one address change, always page 1.

---

## UPDATE (6 Dec, shared UI kit v1): imports

SearchBox, CategoryPicker and SortSelect now live in `components/shared/` ([SearchBox](../shared/SearchBox.md), [CategoryPicker](../shared/CategoryPicker.md), [SortSelect](../shared/SortSelect.md)). The toolbar only changed its three import lines; its behaviour is the same.

## UPDATE (6 Dec, phone fix): phone layout

The search box sits inside a wrapper with `w-full` so it gets a whole line on a phone (it used to hide under the category picker); `sm:w-auto sm:flex-1` keeps the desktop row. The category picker and the sort box then share the next line, half each. Guarded by [stockMobileLayout test](../../../tests/stockMobileLayout.test.md).
