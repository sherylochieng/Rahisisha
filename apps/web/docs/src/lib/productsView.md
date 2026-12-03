# productsView.js: the rulebook of the Products page

**FILE:** `apps/web/src/lib/productsView.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [productsView.md](productsView.md) (its guide) · [productsHref.js](../../../src/lib/productsHref.js) (builds the page addresses; imported here) · [shopParams.js](../../../src/lib/shopParams.js) (the address writer shopQuery and parseCategory; imported here) · [sizesTable.js](../../../src/lib/sizesTable.js) (same stock rules: LOW_STOCK_AT 3, used by quickStock.js) · [quickStock.js](../../../src/lib/quickStock.js) (the stock panel rules, same Products page) · [shareLinks.js](../../../src/lib/shareLinks.js) (the share links for rows, same Products page) · [productsView.test.mjs](../../../tests/productsView.test.mjs) (23 tests of this file) · [page.js](../../../src/app/%28authed%29/products/page.js) (will use it in step 2b) · [productFilters.js](../../../../api/src/services/productFilters.js) (the API side of the same words) · [productCounts.service.js](../../../../api/src/services/productCounts.service.js) (where the pill numbers come from)

## 1. WHY THIS FILE EXISTS
The owner's Products page now has filter pills with numbers, a search, a "Needs your attention" box and
rows with switches. This file holds every RULE behind that screen as plain functions: reading the
address, building the API query, working out the pills, the attention lines and the words in each row.
The components only draw what this file decides.

## 2. WHY IMPORTANT
If these rules were written inside the components they could not be tested without a browser, and the page
and the pills could drift apart. Here they are checked in milliseconds by tests/productsView.test.mjs.

## 3. DANGER
1. The filter words must match the API's lists (apps/api/src/services/productFilters.js). A word the API does
   not know is a 400 error page for the owner. The page ignores unknown words instead of sending them.
2. visibilityBody(false) must save 'draft', never 'archived' or a delete: switching off has to be easy to undo.
3. rowView must never call a product that was never counted "Sold out": buyers would stop seeing it.
4. Never build /products?... addresses by hand; always use productsHref/pillHref so the search and category are kept.

## 4. WHAT IT SOLVES
Real life: the owner taps "Low stock (3)". The address becomes /products?stock=low, the API is asked for
exactly that, the pill is lit, and the empty list (if any) says why it is empty.

## 5. SYSTEM DESIGN
Layer: lib (pure functions, no React, no network). Flow:
  Browser address -> page.js -> parseProductsParams -> listQuery -> serverGet /products -> rows
                                   -> pillsFor / attentionItems / rowView -> components draw them
In: Next.js searchParams, the API's summary counts and product rows. Out: plain objects and strings.
Must never: call the network, touch React or the clock. Depends on it: the Products page and its client
components (step 2b). If a shape changes here, those components change with it.
Scale: all work is on at most 20 rows (PAGE_SIZE), so 1 shop or 10,000 shops costs the same. Bad input
(a hand-typed address) is quietly ignored, never an error. Two requests at once: nothing is shared.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell: decisions live here (pure, tested), drawing and fetching live in the
components. Single source of truth: the pill list, the attention list and the row words are each written once.
DRY: addresses come from one writer (shopQuery). Defence in depth: unknown words are dropped here AND refused
by the API.

## 7. RULES
1. No React, no fetch, no Date.now in this file. 2. Imports end in .js so node --test can load it.
3. Pill keys, words and params change in PILLS only. 4. Counts that did not load are null (no number shown),
never 0.

## 8. WHY IT IS USED
The Products page and its toolbar, attention box and row components call it. Without it each component would
hold its own copy of the words and the rules.

## 9. PRACTICAL EXAMPLE
parseProductsParams({ show:'hidden', q:' blouse ' }) -> { show:'hidden', q:'blouse', others null }.
pillsFor({ all:12, hidden:3, ... }, params) -> seven buttons, the "Hidden" one lit, each with its number and link.
rowView({ status:'draft', stock_total:null }) -> { visible:false, visibleWord:'Hidden', stock:{ word:'Stock not counted' }, canShare:false ... }.

## 10. DECISIONS
- Hidden means draft or archived (one pill). The switch saves 'draft' when turned off, so it can be turned
  on again; "archived" stays a separate, older idea.
- One pill is lit at a time. Rejected: combining pills; the owner's questions are single ("what is low?").
- Search is cut to 60 letters here instead of showing the API's 400 page.
- The marketplace help sentence says "when the marketplace opens" because the marketplace pages do not exist
  yet (honest wording, no promise of a live feature).
- Sorting is NOT here: the API pages by id, so a sort would only reorder one page. Add it with the API later.

## 11. WHERE USED
apps/web/src/app/(authed)/products/page.js and the owner components built in step 2b (ProductsToolbar,
AttentionBox, ProductRow). Tests: tests/productsView.test.mjs.

## 12. TRADEOFFS
+ Everything testable and in one place. - The word lists are written twice (here and in the API); a test on each
side keeps them honest, and a shared package would be the next step if the lists grow.

## 13. HOW TO USE
  import { parseProductsParams, listQuery, pillsFor, attentionItems, rowView, emptyMessage } from '../lib/productsView.js';
  const params = parseProductsParams(await searchParams);            // safe values or null
  const { data, nextCursor } = await serverGetPage(`/products${listQuery(params)}`);
  const counts = await serverGet('/products/summary');
  const pills = pillsFor(counts, params);                            // draw as links, lit when .active
  const lines = attentionItems(counts);                              // draw the box only when lines.length > 0
  const view = rowView(data[0]);                                     // words and switches for one row
To add a pill: add one object to PILLS (and a test); the page, the counts and the links follow.

## 14. REUSE IN FUTURE PROJECTS
(a) A salon booking app: filter pills for services ("Online", "Hidden", "Needs a staff member") with counts: copy
PILLS, parseProductsParams (rename the words) and pillsFor. (b) A farm produce marketplace: "In season",
"Sold out", "Not priced yet" the same way. Copy checklist: this file, shopParams.js (the address writer),
productsHref.js, the test file; first test to run: node --test tests/productsView.test.mjs.
Snippet for another project: const pills = pillsFor(counts, parseProductsParams(searchParams)).
Rahisisha-specific: the stock words, "marketplace", and PAGE_SIZE. General: the pill/params/href pattern.

## 15. WHEN SOMETHING GOES WRONG
- A pill is never lit: the address has two filters mixed by hand (activePillKey returns null on purpose).
- The page shows an API error after tapping a pill: a word here is not in the API's list (compare SHOW_WORDS etc.
  with apps/api/src/services/productFilters.js).
- Next page forgets the search: the page built the address by hand instead of productsHref.
- A pill shows no number: the summary call failed (counts is null); check GET /products/summary.

## 16. LINE BY LINE
### parseProductsParams
```js
export function parseProductsParams(raw = {}) { ... }
```
`raw` is Next.js `searchParams`. For each of `show`, `marketplace`, `stock` it calls `oneOf(value, list)`: the word if it is a string in the list, else `null`. The search `q` must be a string; it is trimmed and cut to `MAX_SEARCH_LENGTH` (60); blank becomes `null`. `category` goes through the existing `parseCategory`. `cursor` must look like a UUID or it is `null`. Real life: `?show=banana` is quietly ignored.

### listQuery
`shopQuery({ ...params, limit: PAGE_SIZE })`: the same address writer the shop uses, plus a page size of 20. It writes only the parts that are set, in a fixed order.

### hasActiveFilters
True when a pill or a search is chosen. The category is not counted (it has its own button row). Used to choose the empty-list sentence.

### PILLS and activePillKey
`PILLS` is an array of `{ key, label, params, countKey }`. `params` is what choosing the pill sets (for example `{ stock: 'low' }`); `countKey` names which number of `GET /products/summary` is printed on it (note `out` uses `soldOut`, `none` uses `notCounted`). `activePillKey(params)` finds the pill whose three values (`show`, `marketplace`, `stock`) equal the address exactly; a hand-mixed address matches none and returns `null`, so no pill lies.

### pillHref and pillsFor
`pillHref(pill, params)` is `productsHref({ category, q, ...pill.params })`: keeps the category and the search, and drops the cursor (page 1 of the new filter). `pillsFor(counts, params)` returns `{ key, label, count, href, active }` for each pill; `countOf` turns a missing or non-integer count into `null` so the page shows no number rather than a wrong 0.

### attentionItems
Goes through `ATTENTION` (sold out, low, not counted, hidden: most urgent first). For each count above 0 it returns `{ key, text, button, href }`. The sentences use `plural(n, one, many)` so 1 reads "1 product is" and 3 reads "3 products are". The button opens the matching pill's address.

### rowView
Takes one list row. Stock: `stock_total` null means "Stock not counted" (tone `none`); `sold_out` is "Sold out" (`out`); `low` is "Low stock" (`low`) with the real total; anything else "In stock" (`ok`), adding " in N choices" when `sizes_count > 1`. Visible = `status === 'active'`; words are "Visible to buyers", "Hidden" (draft) or "Archived". `canShare` is `visible`, because a hidden product has no public page; `shareHelp` explains why when it is off. The marketplace help changes with the switch and with visibility.

### visibilityBody, marketplaceBody
What to send to `PATCH /products/:id`: `{ status: on ? 'active' : 'draft' }` and `{ listInMarketplace: Boolean(on) }`.

### emptyMessage
Search first ("No products match your search"), then a pill ("Nothing here right now"), then a category, else "No products yet".

## 17. IF YOU ONLY READ THIS PART
`productsView.js` is the rulebook of the Products page: it reads the address safely, asks the API for exactly what the owner chose, works out the pills and the attention lines from the API's numbers, and decides the words and the save bodies for each row. It has no React and no network, so tests/productsView.test.mjs proves it fast. If a pill, a count or a row sentence looks wrong, look here first, then at the API's productFilters.js.

## ADDED IN PRODUCTS PAGE STEP 2c (Week 30 Day 3): WHERE THE PAGE LANDS
`FILTERS_ANCHOR` is `'products-filters'`, the id of the block holding the pills and the search. `anchorHref(href)` returns the address with `#products-filters` on the end, so after a pill, aisle or attention-button click the page lands where the filters are still visible. Real life: `anchorHref('/products?stock=low')` gives `/products?stock=low#products-filters`. Next page and Back to first page do not use it (they land at the top), and the search uses `{ scroll: false }` instead. If a click lands at the very top again: the address is missing the anchor, or the `id` was removed from the block in `products/page.js`. Tests: `anchorHref` has two tests in [productsView.test.mjs](../../../tests/productsView.test.mjs).

## UPDATED (Week 30 Day 3, marketplace photo rule)
`rowView` now writes the marketplace help sentence from four situations, most basic first: switch off ("It needs a photo, and your shop must be switched on in Shop profile"), hidden product ("Switch on Visible to buyers too"), no photo ("Add a photo. Products without a photo are not shown on the marketplace"), and all fine ("It shows on the marketplace when your shop is switched on in Shop profile"). Why: the marketplace API is live. A product needs its own switch, Visible to buyers, a photo (`image_url`) and the shop switch in Shop profile; before this, the page only said "when the marketplace opens", which hid why a product was not showing. `rowView` reads `product.image_url` from the products list; if it is missing it is treated as no photo. The old sentence "when the marketplace opens" above is kept as history. Tests: 20, 20b, 20c in `tests/productsView.test.mjs`.

## RELATED FILES (added Week 30 Day 5, batch A)
Two new lib files build on this one and are tested against it: [productsOverview.md](productsOverview.md) (the four overview cards; uses `pillsFor` and `anchorHref` from here, so cards and pills never disagree) and [productAttention.md](productAttention.md) (the warning strip on each card; reads the object `rowView` returns). No code in this file changed.


---

## UPDATE (Week 30 Day 5): newest and oldest order

Added to [productsView.js](../../../src/lib/productsView.js), nothing removed:
- `SORT_CHOICES` (Newest first, Oldest first), `sortValue(params)` (what the box shows) and `sortFromWord(word)` (newest becomes `null`, oldest stays `'oldest'`).
- `parseProductsParams` now also returns `sort` (`null` or `'oldest'`); other words and repeated words are ignored, never errors.
- `pillHref` keeps `sort`, so tapping a pill does not throw away the chosen order. `listQuery` already passes `sort` on to the API.

When something goes wrong: the order resets when a pill is tapped = a link builder forgot `sort` (see `pillHref` and `keep` in the Products page). Tests: [productsView.test.md](../../tests/productsView.test.md). The box itself: [ProductsSortSelect.md](../components/owner/ProductsSortSelect.md).
