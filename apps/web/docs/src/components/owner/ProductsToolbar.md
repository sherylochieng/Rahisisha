# ProductsToolbar.js: filter pills and search box

**FILE:** `apps/web/src/components/owner/ProductsToolbar.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [ProductsToolbar.md](ProductsToolbar.md) (its guide) · [useDebouncedValue.js](../../../../src/hooks/useDebouncedValue.js) (waits for a pause) · [productsHref.js](../../../../src/lib/productsHref.js) (builds the address) · [productsView.js](../../../../src/lib/productsView.js) (pillsFor, MAX_SEARCH_LENGTH) · [page.js](../../../../src/app/%28authed%29/products/page.js) (draws it)

## 1. WHY THIS FILE EXISTS
Draws the filter pills with their numbers (All, Visible to buyers, Hidden, On the marketplace, Low stock, Sold out, Not counted) and the search box.

## 2. WHY IMPORTANT
A shop with 200 products is unusable without filters. The pills and search are how an owner finds the three products that need attention.

## 3. DANGER
1. Searching must not ask the server after every letter (debounce).
2. A new search must go back to page one (the old bookmark may not exist in the new result).
3. The effect must not loop: it does nothing when the typed word equals the address.

## 4. WHAT IT SOLVES
Real life: you type "blue" and after a short pause the list shows only blue products; the address becomes /products?q=blue.

## 5. SYSTEM DESIGN
Layer: client component. Flow: typing -> useDebouncedValue -> router.replace(productsHref) -> server page refetches. In: pills, params. Out: links and an input.
Must never: filter in the browser (the API filters). Scale: the server returns 20 rows per page whatever the shop size.

## 6. SYSTEM DESIGN PRINCIPLE
State in the URL (shareable, back button works); debounce; single source of truth for addresses (productsHref).

## 7. RULES
1. Pills are real links. 2. Search waits 350 ms. 3. Search is limited to MAX_SEARCH_LENGTH.

## 8. WHY IT IS USED
Under the attention box on /products.

## 9. PRACTICAL EXAMPLE
<ProductsToolbar pills={pillsFor(counts, params)} params={params} />

## 10. DECISIONS
- router.replace (not push): each pause in typing would otherwise add a history step.
- Links for pills: no JavaScript needed to filter.
- scroll: false on the search, and a #products-filters anchor on pills and attention buttons: typing never moves the page, and filter clicks land where the filters are visible.

## 11. WHERE USED
app/(authed)/products/page.js.

## 12. TRADEOFFS
+ Bookmarkable. - Each search is a server request (fast, 20 rows).

## 13. HOW TO USE
  <ProductsToolbar pills={pills} params={params} />

## 14. REUSE IN FUTURE PROJECTS
(a) An orders page: pills New / Paid / Delivered with counts. (b) A school: pills by class. Copy the file; change hrefs and the debounce hook import.

## 15. WHEN SOMETHING GOES WRONG
- Typing flickers or loops: the effect's equality check was removed.
- Pills show no numbers: counts is missing from the summary call.
- Search ignored: the word is longer than MAX_SEARCH_LENGTH or lib/productsView parse rejected it.

## 16. LINE BY LINE
```jsx
const [text, setText] = useState(params.q || '');
const calm = useDebouncedValue(text, 350);
```
`text` follows every keystroke; `calm` updates 350 ms after the last one.
```jsx
useEffect(() => {
  const wanted = calm.trim();
  if (wanted === (params.q || '')) return;
  router.replace(productsHref({ ...params, cursor: null, q: wanted === '' ? null : wanted }), { scroll: false });
}, [calm, params, router]);
```
When the paused text differs from the address, go to the same list with the new word and without a cursor. The early `return` prevents a loop. `{ scroll: false }` keeps the page where it is, so you keep seeing the search box and the results while typing (before, every search jumped to the top).
```jsx
{pills.map((pill) => <Link href={pill.href} aria-current={pill.active ? 'page' : undefined} ...>{pill.label} <span>{pill.count ?? ''}</span></Link>)}
```
One link per pill (its address goes through `anchorHref`, so the page lands where the pills and search are visible); the active one is orange and marked with `aria-current` for screen readers; the count is shown beside the label.
```jsx
<input id="products-search" type="search" value={text} maxLength={MAX_SEARCH_LENGTH} onChange=... />
```
A labelled search box (the label is `sr-only`, visible to screen readers only) limited to 60 letters.

## 17. IF YOU ONLY READ THIS PART
Pills are links with numbers; the search waits for a pause, then reloads the list for that word from page one.

## UPDATE (Week 30 Day 5, products page revamp, batch A)
**What changed (nothing removed):**
1. **Explore-style search.** The box is now the same design as the Explore shops page ([SearchBar.js](../../../../src/components/market/SearchBar.js)): a navy outline, a peach "All categories" dropdown on the left, the words in the middle, an orange magnifier on the right. It sits above the pills.
2. **Category dropdown.** New optional prop `categories` (`[{ slug, name }]`, the same list the category pills use). Choosing one calls `pickCategory`, which goes to the same address the category pills use. The dropdown and the pills always agree because both set `?category=`. No categories: the dropdown is not drawn.
3. **Search now.** Enter or the magnifier calls `searchNow`, which goes to the new address at once. Typing still waits 350 ms. Both use the same equality check, so pressing Enter on an unchanged word does nothing.
4. **One-line pills.** The pills row is `flex gap-2 overflow-x-auto whitespace-nowrap` (was `flex-wrap`), each pill `shrink-0`, so the pinned bar stays short on a phone.
**Line by line (new parts):**
```jsx
function searchNow(event) { event.preventDefault(); const wanted = text.trim(); if (wanted === (params.q || '')) return; router.replace(productsHref({ ...params, cursor: null, q: wanted === '' ? null : wanted }), { scroll: false }); }
```
Stop the form reloading the page, tidy the word, do nothing if it is already searched, otherwise go to the new address from page one without moving the scroll.
```jsx
function pickCategory(event) { const value = event.target.value; router.replace(productsHref({ ...params, cursor: null, category: value === '' ? null : value }), { scroll: false }); }
```
The dropdown value is the category word (or `''` for All); the page number is dropped; the search and pill choices are kept.
```jsx
<select defaultValue={params.category || ''} key={params.category || 'all'} onChange={pickCategory}>
```
`key` + `defaultValue` make the dropdown follow the address when a pill or the Back button changes the category.
**If something looks wrong:** dropdown shows the old category after clicking a pill = the `key` was removed; Enter reloads the whole page = `onSubmit={searchNow}` or `preventDefault` is missing; the orange button looks square = the form lost `overflow-hidden`.
**Reuse:** any list page with a category and a word search (an orders page, a salon services page). Copy the form and the two functions.


---

## UPDATE (Week 30 Day 5): nothing changed here for the sort box

The toolbar (search and pills) is unchanged. The order box lives in [ProductsSortSelect.js](../../../../src/components/owner/ProductsSortSelect.js), at the far right of the category row, guide [ProductsSortSelect.md](ProductsSortSelect.md). The toolbar's own links keep the chosen order because they spread `params`, which now contains `sort`.

## UPDATE (6 Dec, Products page on the shared UI kit): shared controls

The toolbar now uses the shared [SearchBox](../shared/SearchBox.md), [CategoryPicker](../shared/CategoryPicker.md), [SortSelect](../shared/SortSelect.md) and [FilterPills](../shared/FilterPills.md), the same four as the Stock page. The Newest / Oldest box moved here from the page. The aisle pills that used to sit under the toolbar are replaced by the category picker (same choices, searchable). Search still waits 350ms after typing, and every choice still goes into the address, so links and the Back button keep working. On a phone the search box gets its own line and Category and Order share the next one.

## UPDATE (6 Dec, Products page on the shared UI kit): pills are the stock states

The pill row now shows only All, Low stock, Sold out and Not counted (`STOCK_PILL_KEYS` from [productsOverview](../../lib/productsOverview.md)). Visible, Hidden and On the marketplace are the tiles above the list, so they are not repeated as pills.
