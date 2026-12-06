# ProductsOverviewCards.js: the four cards at the top of Products

**FILE:** `apps/web/src/components/owner/ProductsOverviewCards.js`   **Added in:** Week 30 Day 5, Products page revamp, batch A
**RELATED FILES:** [ProductsOverviewCards.js](../../../../src/components/owner/ProductsOverviewCards.js) (the code) · [productsOverview.js](../../../../src/lib/productsOverview.js) (the rules) · [productsOverview.md](../../lib/productsOverview.md) · [page.js](../../../../src/app/%28authed%29/products/page.js) (draws it) · [OrdersOverviewCards.js](../../../../src/components/owner/orders/OrdersOverviewCards.js) (the Orders twin) · [ProductsToolbar.js](../../../../src/components/owner/ProductsToolbar.js) (the pills below)

## 1. WHY THIS FILE EXISTS
Draws four overview cards (All products, Running low, Sold out, Not counted). Each is a link: tap to show that list, tap the lit card to show everything.

## 2. WHY IMPORTANT
It is the owner's one-glance answer to "do my products need me today?", in the same look as the Orders page.

## 3. DANGER
1. It only DRAWS. Numbers, words and addresses come from `lib/productsOverview.js`. Never count here.
2. A null number is a dash, never 0.
3. Cards are real links with `aria-current` on the lit one. Keep them links.

## 4. WHAT IT SOLVES
Real life: Amina sees an orange "1" on Running low and "2" on Not counted, taps the first, and sees only the product that needs restocking.

## 5. SYSTEM DESIGN
Layer: component, presentational, no state, no hooks, so it renders on the server. Flow: `GET /products/summary -> page.js -> <ProductsOverviewCards counts params /> -> overviewCards() -> four <Link>s`. In: counts, params. Out: a grid. Must never: fetch, filter in the browser, build addresses by hand. Scale: four links.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core and imperative shell (this is the shell), DRY (same look as `OrdersOverviewCards`), accessibility, progressive enhancement (works without JavaScript, bookmarkable).

## 7. RULES
1. 2 columns on a phone, 4 from a large screen. 2. Lit card = peach with an orange border. 3. Orange big numbers, small grey label and hint.

## 8. WHY IT IS USED
Drawn once by the Products page. Without it the page would hold card markup inside its own JSX.

## 9. PRACTICAL EXAMPLE
```jsx
<ProductsOverviewCards counts={counts} params={params} />
```

## 10. DECISIONS
- Links not buttons: a server page that re-reads the address is simplest with links.
- Not pinned while scrolling: the cards are tall and would cover a phone screen. The search and pills are the pinned part.

## 11. WHERE USED
`app/(authed)/products/page.js`, only when the shop has at least one product.

## 12. TRADEOFFS
+ Simple, fast, bookmarkable. - A tap reloads the server page.

## 13. HOW TO USE
```jsx
const counts = await serverGet('/products/summary');
<ProductsOverviewCards counts={counts} params={parseProductsParams(await searchParams)} />
```

## 14. REUSE IN FUTURE PROJECTS
(a) **Salon app:** cards "Today / Unconfirmed / No-shows" over a bookings list. (b) **Farm marketplace:** "In season / Low / Sold out" over produce. Copy the file and its lib function; change the `aria-label`. First test: `tests/productsOverview.test.mjs`.

## 15. WHEN SOMETHING GOES WRONG
- **All four show dashes:** the summary request failed (Network tab).
- **A card opens the wrong list:** its pill params in `productsView.js` `PILLS`.
- **Layout breaks on a phone:** the grid classes in the `<section>`.

## 16. LINE BY LINE
```jsx
const show = (value) => (value === null || value === undefined ? '–' : value);
```
A number, or a dash while unknown (the same rule as the Orders cards).
```jsx
const cards = overviewCards(counts, params);
```
Ask the rulebook for four cards.
```jsx
<section aria-label="Products at a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
```
One labelled region; 2 columns on phones, 4 from `lg`.
```jsx
<Link key={card.key} href={card.href} aria-current={card.active ? 'page' : undefined} className={... card.active ? 'border-brand-orange bg-orange-50' : 'border-gray-200 bg-white hover:border-gray-300'}>
```
Each card is a link to its list. `aria-current` tells screen readers which is lit. The lit card is peach with an orange border.
```jsx
<p className="text-xs text-gray-500">{card.label}</p>
<p className="mt-1 text-2xl font-bold text-brand-orange">{show(card.value)}</p>
<p className="text-xs text-gray-500">{card.hint}</p>
```
Label, big orange number, small hint.

## 17. IF YOU ONLY READ THIS PART
Four links in a grid. All the thinking is in `lib/productsOverview.js`; this file only draws.

## UPDATE (6 Dec, Products page on the shared UI kit): uses StatTile

Each tile is the shared [StatTile](../shared/StatTile.md): orange 24px number, light orange with an orange outline when it is the active filter. The hint line under the number was dropped to match the Stock page tiles. Counts, links and the rule that the lit tile links back to All are unchanged.

## UPDATE (6 Dec, Products page on the shared UI kit): tile choice

The four tiles are All products, Visible to buyers, Hidden and On the marketplace, so the Products page stays about the catalogue and the Stock page about quantities.
