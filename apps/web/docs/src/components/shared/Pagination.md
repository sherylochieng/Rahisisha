**FILE: apps/web/src/components/shared/Pagination.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/components/shared/Pagination.js](../../../../src/components/shared/Pagination.js) (the code)
- [pagination.md](../../lib/pagination.md) (`pageWindow`, `showingText`)
- [stock.page.md](../../app/stock.page.md) (uses it)

## WHY THIS FILE EXISTS
The list shows 20 at a time. This is the Showing 21 to 40 of 45, Prev 1 2 3 Next bar.

## WHY IMPORTANT / DANGER
Without it only page 1 is reachable. A link that forgets the filter would drop your search.

## WHAT IT SOLVES
45 products, three pages, one tap to page 2.

## SYSTEM DESIGN
Every number is a real Link, so it works without JavaScript and the Back button works (URL is the state). The parent gives `hrefFor(page)`; this file knows nothing about filters.

## RULES
Numbers hidden when there is one page; Prev disabled on page 1, Next on the last; the current page is orange with `aria-current`.

## LINE BY LINE
```js
<p>{showingText(page, pageSize, total)}</p>
```
The words, from lib.
```js
{pageWindow(page, pages).map((entry, i) => entry === 'gap' ? <span>...</span> : <Link href={hrefFor(entry)}>...)}
```
Draws the numbers; `'gap'` becomes an ellipsis.
```js
page > 1 ? <Link href={hrefFor(page - 1)}>Prev</Link> : <span>Prev</span>
```
A disabled Prev is plain grey text, not a link.

## HOW TO USE
`<Pagination page={2} pages={3} pageSize={20} total={45} hrefFor={(p) => stockHref({ ...params, page: p })} />`

## REUSE IN FUTURE PROJECTS
Any list page: pass your own `hrefFor`.

## WHEN SOMETHING GOES WRONG
Filter lost when changing page: `hrefFor` did not carry the params. Wrong totals: the API's `total` is the filtered total.

## IF YOU ONLY READ THIS PART
Words plus links; the parent decides the addresses.

---

## UPDATE (6 Dec, shared UI kit v1): moved to shared

This file moved from `components/owner/` to `components/shared/` (with `git mv`, so its history is kept) because other pages will use it. Its code did not change. The Stock page and `StockToolbar` import it from the new place.

---

## UPDATE (Week 31 Day 1)
*Added.* New optional prop `noun` (default `products`), passed to `showingText`. Today passes `noun="jobs"`. Existing pages are unchanged.
