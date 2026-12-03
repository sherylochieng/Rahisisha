# SlowSellers.js: the "Selling slowly" list

**FILE:** `apps/web/src/components/owner/SlowSellers.js`   **Added in:** Week 30 Day 5

**RELATED FILES**
- [SlowSellers.js](../../../../src/components/owner/SlowSellers.js) (the code)
- [salesView.js](../../../../src/lib/salesView.js) (`slowSellersView` makes the rows) and guide [salesView.md](../../lib/salesView.md)
- [sales/page.js](../../../../src/app/%28authed%29/sales/page.js) (shows it, `id="selling-slowly"`) and guide [sales.page.md](../../app/sales.page.md)
- [BestSellers.js](../../../../src/components/owner/BestSellers.js) (its twin) and guide [BestSellers.md](BestSellers.md)
- API: `readSlowSellers` in `apps/api/src/services/salesStats.service.js`
- Tests: [salesView.test.mjs](../../../../tests/salesView.test.mjs) (test 12)

## 1. WHY THIS FILE EXISTS
Best sellers tell Amina what to restock. Selling slowly tells her what to look at: a product that sold nothing this month may need a lower price, a better photo, or to be archived. Each row opens the Products list searched for that product.

## 2. WHY IMPORTANT
It turns "I think some things are not selling" into a named list with one tap to fix each.

## 3. DANGER
- Every row is a link to the Products list searched for the product's name (`productsHref({ q: name })`). `slowSellersView` builds it and test 12 pins it.
- The component never sorts: if the API order changes, the list changes.
- A brand new shop only has the three starter "Sample:" products, which the API leaves out, so the list is empty and the calm sentence shows.

## 4. WHAT IT SOLVES
"Which of my products is gathering dust?" in one glance, then one tap to see it in your Products list, where its Edit button, stock and status are.

## 5. SYSTEM DESIGN
Layer: component (thin shell).
```
API (slowSellers) -> sales/page.js -> slowSellersView (rows) -> SlowSellers (YOU ARE HERE) -> links to /products?q=<name>
```
In: `rows [{ id, name, href, soldText, isZero }]`, optional `emptyText`. Out: a list of links. Never: sort, count, fetch.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core (the row rules in `salesView.js`) and a thin shell here; DRY (same look as Best sellers).

## 7. RULES
Nothing sold is red, others grey. A long name is cut with "...". An empty list shows "No products to rank yet." The whole row is the link, with a faint grey hover.

## 8. PRACTICAL EXAMPLE
Last 30 days: "Denim jacket, 0 sold" (red), "Leather belt, 0 sold", "Socks, 1 sold". Amina taps Denim jacket and sees it in her Products list, ready to edit.

## 9. DECISIONS
- Rows link to the Products list searched for the name (not straight into the edit form): the owner sees the product among the others, with its stock and status, and chooses Edit herself. Two products with the same name both show.
- The What to do button "See the list" jumps to this card (`#selling-slowly`) instead of the plain Products list, because this list shows WHICH products are slow.

## 10. WHERE USED
`sales/page.js` only.

## 11. TRADEOFFS
+ Simple and testable. - Shows only five; a shop with many products sees the five worst, which is the point.

## 12. HOW TO USE
```jsx
<SlowSellers rows={slowSellersView(sales.slowSellers)} />
```

## 13. REUSE IN FUTURE PROJECTS
- Salon booking app: "Services nobody booked", links to the service page.
- Farm marketplace: "Produce not selling", links to the listing.
Change the words and the `href` in `slowSellersView`; keep this component. Brand classes (`brand-navy`) are Rahisisha specific.

## 14. WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look |
| --- | --- | --- |
| Always empty | older API without `slowSellers`, or only the starter samples | API answer, `readSlowSellers` |
| Row shows the wrong product | wrong name in the link | `slowSellersView`, test 12 |
| Not red for 0 sold | `isZero` missing | `slowSellersView` |

## 15. LINE BY LINE
```jsx
if (rows.length === 0) return <p ...>{emptyText}</p>;
```
A calm sentence instead of an empty box.
```jsx
<Link href={row.href} className="flex items-center gap-3 rounded-lg px-1.5 py-2 text-sm transition hover:bg-gray-50">
```
The whole row is the link; `hover:bg-gray-50` is the faint grey so it does not look stuck.
```jsx
<span className={`... ${row.isZero ? 'text-red-700' : 'text-gray-500'}`}>{row.soldText}</span>
```
"0 sold" in red, others grey. The arrow `&rsaquo;` is decoration (`aria-hidden`).

## 16. IF YOU ONLY READ THIS PART
Draws the API's slowest products as links. The API decides who and in what order; `slowSellersView` decides the words and the link.
