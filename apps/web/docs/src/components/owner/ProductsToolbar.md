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
