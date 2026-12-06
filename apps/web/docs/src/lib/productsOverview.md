# productsOverview.js: what the four overview cards say

**FILE:** `apps/web/src/lib/productsOverview.js`   **Added in:** Week 30 Day 5, Products page revamp, batch A
**RELATED FILES:** [productsOverview.js](../../../src/lib/productsOverview.js) (the code) · [productsView.js](../../../src/lib/productsView.js) (pillsFor and anchorHref, imported) · [productsView.md](productsView.md) (its guide) · [ProductsOverviewCards.js](../../../src/components/owner/ProductsOverviewCards.js) (draws the cards) · [ProductsOverviewCards.md](../components/owner/ProductsOverviewCards.md) · [page.js](../../../src/app/%28authed%29/products/page.js) (passes the counts) · [productsOverview.test.mjs](../../../tests/productsOverview.test.mjs) (tests) · [productsOverview.test.md](../../tests/productsOverview.test.md)

## 1. WHY THIS FILE EXISTS
The Products page opens with four overview cards: All products, Running low, Sold out, Not counted. This file decides what each card says, its number, its small hint, whether it is lit and where a tap goes. The component only draws it.

## 2. WHY IMPORTANT
The cards must never disagree with the pills under them. This file does not count anything: it asks `pillsFor()`, the same function that feeds the pills, so there is one truth.

## 3. DANGER
1. Never count products here. The only source is `GET /products/summary`, read through `pillsFor`.
2. A number that did not load is `null` and the component draws a dash. Drawing 0 would say "nothing is low" when the truth is "unknown".
3. Tapping the lit card must go back to All, so one tap undoes the filter.
4. Every address goes through `pillsFor` / `anchorHref`, so the search word and category survive a tap.

## 4. WHAT IT SOLVES
Real life: Amina sees an orange "1" on Running low, taps it, and the list shows only that product. She taps the lit card again and the full list returns.

## 5. SYSTEM DESIGN
Layer: lib (pure, no React, no network). Flow: `GET /products/summary -> page.js -> overviewCards(counts, params) -> ProductsOverviewCards`. In: counts (object or null) and params. Out: four plain objects `{ key, label, value, hint, active, href }`. Must never: fetch, read the browser address, know Tailwind classes. Scale: four cards whatever the shop size (the database counts all shops in one query each).

## 6. SYSTEM DESIGN PRINCIPLE
Single source of truth (cards and pills share `pillsFor`), functional core and imperative shell (this is the core), separation of concerns, DRY (filter words are not written twice).

## 7. RULES
1. Four cards in this order: All products, Running low, Sold out, Not counted.
2. A card is lit when its pill is lit. 3. A lit card links to All; an unlit card links to its own filter.
4. A real 0 gets the hint "none right now". 5. Search word and category are kept, the page number is dropped.

## 8. WHY IT IS USED
Called once per page draw. Without it the card words, lit rule and address rule would sit inside JSX where no test reaches.

## 9. PRACTICAL EXAMPLE
```js
overviewCards({ all: 6, visible: 4, low: 1, soldOut: 0, notCounted: 2 }, { show: null, marketplace: null, stock: null, q: null, category: null })
// All products 6 (hint "4 visible to buyers", lit), Running low 1 (href /products?stock=low#products-filters),
// Sold out 0 (hint "none right now"), Not counted 2
```

## 10. DECISIONS
- Reuse the pill keys (all, low, out, none): the API already knows those filter words.
- No "Stock value" card yet: it needs a cost price on each product, which arrives with the Stock page (batch C).
- Links, not buttons: the page is a server page; a link works with no extra JavaScript and can be bookmarked.

## 11. WHERE USED
`components/owner/ProductsOverviewCards.js`, drawn by `app/(authed)/products/page.js`.

## 12. TRADEOFFS
+ One truth for the numbers, tested in milliseconds. - A tap reloads the server page (same cost as a pill). If the list ever becomes client-side, swap `href` for an `onPick` callback like the Orders cards.

## 13. HOW TO USE
```js
import { overviewCards } from '../../lib/productsOverview.js';
const cards = overviewCards(counts, params);
cards.map((c) => <Link key={c.key} href={c.href}>{c.label} {c.value ?? '–'}</Link>)
```

## 14. REUSE IN FUTURE PROJECTS
(a) **Salon booking app:** cards "Today's bookings", "Unconfirmed", "No-shows". Keep the shape: one summary endpoint, one lib function, one thin component. Rename `OVERVIEW_KEYS` and `WORDS`.
(b) **School fee tracker:** "All pupils", "Owing", "Overdue", "No phone number".
Copy checklist: this file, its component, its test. First test: `node --test tests/productsOverview.test.mjs`. Specific to Rahisisha: the stock words (low, out, none). General: the whole shape.

## 15. WHEN SOMETHING GOES WRONG
- **A card shows a dash:** the summary request failed. Network tab, `GET /products/summary`.
- **A card number differs from its pill:** someone started counting in a component. Put it back in `pillsFor`.
- **Tapping a lit card does nothing:** check `active` comes from `pillsFor` and the href uses the All pill.
- **Page jumps to the top after a tap:** the href lost `#products-filters` (`anchorHref`).

## 16. LINE BY LINE
```js
import { pillsFor, anchorHref } from './productsView.js';
```
Two helpers from the Products rulebook: `pillsFor` gives each pill its number, address and lit state; `anchorHref` adds `#products-filters` so the page lands with the filters in view.
```js
export const OVERVIEW_KEYS = ['all', 'low', 'out', 'none'];
```
Which four pills become cards, in screen order. They are the same keys as in `PILLS`, so a filter word is never written twice.
```js
const WORDS = { all: { label: 'All products', hint: 'every product' }, low: {...}, out: {...}, none: {...} };
```
The label and the usual small hint for each card.
```js
function hintFor(key, value, visible) {
  if (key === 'all') return Number.isInteger(visible) ? `${visible} visible to buyers` : WORDS.all.hint;
  if (value === 0) return 'none right now';
  return WORDS[key].hint;
}
```
The All card says how many buyers can see. Other cards turn a real 0 into good news in words. A `null` keeps the usual hint, because "none right now" would be a guess.
```js
const pills = pillsFor(counts, params);
const byKey = Object.fromEntries(pills.map((pill) => [pill.key, pill]));
const visible = byKey.visible ? byKey.visible.count : null;
```
Ask the pills once, index them by key, and read the visible count for the All card's hint.
```js
return OVERVIEW_KEYS.map((key) => {
  const pill = byKey[key];
  return { key, label: WORDS[key].label, value: pill.count, hint: hintFor(key, pill.count, visible),
           active: pill.active, href: anchorHref(pill.active ? byKey.all.href : pill.href) };
});
```
For each card: the number and lit state come straight from its pill. The address is the pill's own, except a lit card points to the All pill (tap again clears). `anchorHref` finishes the address.

## 17. IF YOU ONLY READ THIS PART
Four cards, built from the same function as the pills. Tap a card to filter, tap the lit card to clear. A missing number is a dash, a real zero says "none right now".

## UPDATE (6 Dec, Products page on the shared UI kit): catalogue tiles, stock pills

The four tiles are now All products, Visible to buyers, Hidden and On the marketplace (`OVERVIEW_KEYS`), so Products no longer copies the Stock page tiles. Running low, Sold out and Not counted moved to the pill row under the search (`STOCK_PILL_KEYS`, used by [ProductsToolbar](../components/owner/ProductsToolbar.md)). Older sections above that describe the stock cards are superseded by this note. The numbers still come only from `pillsFor` (the same summary), the lit tile still links back to All, null still shows a dash. `WORDS` gained three entries (visible, hidden, marketplace). **When something goes wrong:** a tile number differs from its pill means someone counted in a component; a Low stock pill missing means STOCK_PILL_KEYS lost a key.
