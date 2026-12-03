**FILE: apps/web/src/components/owner/ProductsSortSelect.js**

RELATED FILES
- [ProductsSortSelect.js](../../../../src/components/owner/ProductsSortSelect.js) the component
- [page.js](../../../../src/app/%28authed%29/products/page.js) places it at the far right of the category row, guide [products.page.md](../../app/products.page.md)
- [productsView.js](../../../../src/lib/productsView.js) `SORT_CHOICES`, `sortValue`, `sortFromWord`, guide [productsView.md](../../lib/productsView.md)
- [productsHref.js](../../../../src/lib/productsHref.js) builds the address, guide [productsHref.md](../../lib/productsHref.md)
- [ProductsToolbar.js](../../../../src/components/owner/ProductsToolbar.js) search and pills
- [productFilters.js](../../../../../api/src/services/productFilters.js) the API side (`SORT_WORDS`, `SORT_SQL`)

## WHY THIS FILE EXISTS
The owner needs to put the newest or oldest products on top. The box sits with the category buttons, at the far right, soft orange with navy words and a navy arrow, so it is easy to find without shouting.

## WHY IMPORTANT / DANGER
If it forgot the other choices, the list would jump back to All each time the order changed. It keeps them by spreading `params` into `productsHref`.

## WHAT IT SOLVES
Amina adds a dress and opens Products: it is on top. She picks Oldest first to see her first products; her Low stock pill stays selected.

## SYSTEM DESIGN
Layer: component (thin shell). Flow: `page.js -> ProductsSortSelect -> router.replace(productsHref) -> page.js reads ?sort= -> API /v1/products?sort=`. In: `params` (already cleaned by `parseProductsParams`). Out: an address change only. It never calls the API itself. Works the same for 1 shop or 10,000 shops. Principles: separation of concerns, single source of truth (the address bar), DRY.

## RULES
Newest is the default and is not written in the address. A new order starts from page one (cursor dropped). `scroll: false` stops the page jumping.

## HOW TO USE
`<ProductsSortSelect params={params} />`

## REUSE IN FUTURE PROJECTS
1. Salon app: Newest / Oldest bookings. Change `SORT_CHOICES` labels and the address builder.
2. Farm marketplace: newest produce first. Copy the file, `SORT_CHOICES` and `sortFromWord`.
Copy checklist: the component, the three helpers in `productsView.js`, the `sort` argument in `productsHref`, and the matching API words. First test to run: `node --test tests/productsView.test.mjs`.

## LINE BY LINE
```js
const ARROW = "url(\"data:image/svg+xml,...stroke='%230F172A'...\")";
```
A tiny SVG picture of a down arrow in navy (`%230F172A` is `#0F172A`). A normal select arrow cannot be coloured, so we hide it and draw our own.
```js
function pick(event) { router.replace(productsHref({ ...params, cursor: null, sort: sortFromWord(event.target.value) }), { scroll: false }); }
```
`...params` keeps pill, search and category. `cursor: null` starts at page one. `sortFromWord` turns "newest" into `null` (not written) and "oldest" into `'oldest'`. `scroll: false` keeps the page still.
```jsx
<select id="products-sort" value={sortValue(params)} onChange={pick} className="... appearance-none rounded-full border border-orange-300 bg-orange-100 ... text-brand-navy" style={{ backgroundImage: ARROW, backgroundPosition: 'right 14px center' }}>
```
`value` makes the box follow the address (also on Back). `appearance-none` hides the browser arrow. Soft orange background and border, navy text, `pr-9` leaves room for the arrow. The `label` with `sr-only` is for screen readers.

## WHEN SOMETHING GOES WRONG
- The choice does not stick: `productsHref` lost `sort`.
- Two arrows: `appearance-none` is missing.
- Box says Newest but the address says oldest: `sortValue` is not reading `params.sort`.

## IF YOU ONLY READ THIS PART
A small orange box at the far right of the category row. Pick a value, the address changes, the page reloads in that order, everything else stays.
