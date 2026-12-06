// =============================================================================
// FILE: apps/web/src/lib/productsOverview.js   (Week 30 Day 5, Products page revamp, batch A)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/productsOverview.md   its guide
//   apps/web/src/lib/productsView.js   imported here: pillsFor (the numbers, the lit pill and the addresses) and anchorHref (lands the owner on the filters)
//   apps/web/src/lib/productsHref.js   used indirectly through pillsFor, so the search word and the category are kept
//   apps/web/src/components/owner/ProductsOverviewCards.js   the only component that draws what this file decides
//   apps/web/src/app/(authed)/products/page.js   hands this file the API counts and the address words
//   apps/web/tests/productsOverview.test.mjs   the tests of this file
//   apps/api/src/services/productCounts.service.js   where every number comes from (GET /v1/products/summary)
//
// WHY THIS FILE EXISTS
//   The Products page now opens with four overview cards: All products, Running low, Sold out and Not counted.
//   This file decides what each card says (its words, its number, its small hint line), whether it is lit, and
//   where tapping it goes. The component only draws the result.
//
// WHY IMPORTANT
//   The cards must never disagree with the filter pills underneath them. If the "Running low" card said 3 and the
//   "Low stock" pill said 2, the owner would stop trusting both. So this file does NOT count anything itself: it
//   asks pillsFor() in productsView.js, the same function that feeds the pills.
//
// DANGER
//   1. Never count products here. The only source of a number is GET /products/summary, read through pillsFor.
//   2. A number that did not load is null and is drawn as a dash. Drawing 0 would tell the owner "nothing is low"
//      while the truth is "we do not know yet".
//   3. Tapping the lit card must go back to All, not stay on the same list, so one tap undoes the filter.
//   4. Every address must go through pillsFor/anchorHref so the search word and the category survive a tap.
//
// WHAT IT SOLVES
//   Real life: Amina opens Products and sees "Running low 1" in orange. She taps it, the list shows only that
//   product, and the card lights up. She taps the card again and the full list comes back.
//
// SYSTEM DESIGN
//   Layer: lib (pure functions, no React, no network, no clock).
//   Flow:  GET /products/summary -> page.js -> overviewCards(counts, params) -> ProductsOverviewCards draws them
//   In:    counts (the summary object, or null) and params (the parsed address words from parseProductsParams).
//   Out:   an array of four plain objects { key, label, value, hint, active, href }.
//   Must never: fetch, read the browser address, or know about Tailwind classes.
//   Depends on it: ProductsOverviewCards and its test. A change to the shape changes both.
//   Scale: four cards whatever the shop size; the database does the counting in one query for all shops.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth (the pills and the cards share pillsFor), functional core and imperative shell (this is
//   the pure core), separation of concerns (words here, looks in the component), DRY (no second copy of the filter words).
//
// RULES
//   1. Four cards, always in this order: All products, Running low, Sold out, Not counted.
//   2. A card is lit when its matching pill is lit.
//   3. A lit card links back to All; an unlit card links to its own filter.
//   4. A zero (not a null) gets the hint "none right now", which is good news in plain words.
//   5. The search word and the category are kept when a card is tapped, the page number is dropped.
//
// WHY IT IS USED
//   Called once per page draw by products/page.js. Without it the page would need the card words, the lit rule
//   and the address rule written inside JSX, where no test can reach them.
//
// PRACTICAL EXAMPLE
//   overviewCards({ all: 6, visible: 4, low: 1, soldOut: 0, notCounted: 2 }, { show: null, marketplace: null, stock: null, q: null, category: null })
//   gives four cards: All products 6 (hint "4 visible to buyers", lit), Running low 1 (links to ?stock=low#products-filters),
//   Sold out 0 (hint "none right now") and Not counted 2.
//
// DECISIONS
//   - Cards reuse the pill keys (all, low, out, none) instead of inventing new filter words: the API already knows them.
//   - No "Stock value" card yet: it needs a cost price on each product, which arrives with the Stock page (batch C).
//   - Links, not buttons: the page is drawn on the server, a link works without extra JavaScript, can be bookmarked,
//     and the back button behaves.
//
// WHERE USED
//   apps/web/src/components/owner/ProductsOverviewCards.js (via products/page.js).
//
// TRADEOFFS
//   + One truth for the numbers. + Tested in milliseconds without a browser.
//   - A tap reloads the server page (about the same cost as tapping a pill). If the page ever becomes a client-side
//     list, swap the href for an onPick callback like the Orders cards.
//
// HOW TO USE
//   import { overviewCards } from '../../lib/productsOverview.js';
//   const cards = overviewCards(counts, params);   // counts from serverGet('/products/summary'), params from parseProductsParams
//   cards.map((c) => <Link key={c.key} href={c.href}>{c.label} {c.value ?? '–'}</Link>)
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon booking app: cards "Today's bookings", "Unconfirmed", "No-shows", built from the same pattern: one
//       summary endpoint, one lib function that turns it into cards, one thin component.
//   (b) A school fee tracker: "All pupils", "Owing", "Overdue", "No phone number".
//   Copy this file, rename OVERVIEW_KEYS and WORDS, and point it at your own pills function. Copy checklist: this
//   file, its component, its test; first test to run: node --test tests/productsOverview.test.mjs.
//   Specific to Rahisisha: the stock words (low, out, none). General: the whole shape.
//
// WHEN SOMETHING GOES WRONG
//   - A card shows a dash: the summary request failed (open the Network tab, GET /products/summary).
//   - A card number differs from its pill: someone started counting in a component; put it back in pillsFor.
//   - Tapping a lit card does nothing: check that active comes from pillsFor and the href uses the All pill.
//   - The page jumps to the top after a tap: the href lost its #products-filters ending (anchorHref).
// =============================================================================
//
// UPDATE (6 Dec, Products page on the shared UI kit): the four tiles are now about the CATALOGUE, so Products stops copying the
//   Stock page: All products, Visible to buyers, Hidden, On the marketplace (OVERVIEW_KEYS). RULES 1 and the PRACTICAL EXAMPLE above
//   describe the older stock cards (Running low, Sold out, Not counted); those three filters now live in the pill row under the search
//   (STOCK_PILL_KEYS), so one tap still reaches them. Every other rule (null is a dash, the lit card links back to All, the search and
//   category are kept, one source of numbers through pillsFor) is unchanged. WORDS keeps its old entries; they are simply not drawn here.
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  OVERVIEW_KEYS   which four pills become cards, in order (the four shelves worth glancing at).
//   PIECE 2  WORDS           what each card says (the label on the shelf).
//   PIECE 3  hintFor         the small line under the number.
//   PIECE 4  overviewCards   puts it together: number, lit or not, where a tap goes.

import { pillsFor, anchorHref } from './productsView.js';

// GOES WRONG: if a key here is not in PILLS, byKey[key] is undefined and overviewCards crashes the page. The test
//   'there are four cards in a fixed order' catches it. Real life: someone renames the 'none' pill and the Products page goes blank.
// PIECE 1: the pill keys that get a card. They are the same keys as in PILLS (productsView.js), so the filter
// words are never written twice. Order = the order on screen.
// (6 Dec) now the catalogue tiles: everything, what buyers can see, what is hidden, what is on the marketplace.
export const OVERVIEW_KEYS = ['all', 'visible', 'hidden', 'marketplace'];

// (6 Dec) STOCK_PILL_KEYS: the pills that stay in the row under the search (the stock states moved here from the tiles).
// ProductsToolbar keeps only these. Real life: "Low stock 3" is one tap away without taking a big tile.
export const STOCK_PILL_KEYS = ['all', 'low', 'out', 'none'];

// GOES WRONG: a typo here shows on screen to every owner (the test 'there are four cards' checks the labels).
//   Real life: 'Runing low' on the card an owner reads every morning.
// PIECE 2: the words on each card. `hint` is the small grey line shown under the number.
const WORDS = {
  all: { label: 'All products', hint: 'every product' },
  low: { label: 'Running low', hint: 'restock soon' },
  out: { label: 'Sold out', hint: 'buyers see Sold out' },
  none: { label: 'Not counted', hint: 'no stock count yet' },
  // (6 Dec) the three catalogue tiles. Same pill keys as PILLS, so the numbers still come from pillsFor.
  visible: { label: 'Visible to buyers', hint: 'on your shop link' },
  hidden: { label: 'Hidden', hint: 'only you can see these' },
  marketplace: { label: 'On the marketplace', hint: 'listed for all buyers' },
};

// GOES WRONG: treating null like 0 would tell the owner 'none right now' when the summary simply failed to load.
//   The test 'when the summary did not load the numbers are null, not zero' guards this.
// PIECE 3: hintFor(key, value, visible)
//   All card: "4 visible to buyers" when we know the visible number, else "every product".
//   Other cards: when the number is a real 0, say "none right now" (good news); otherwise the usual hint.
//   A null number (summary failed) keeps the usual hint, because "none right now" would be a guess.
function hintFor(key, value, visible) {
  if (key === 'all') {
    return Number.isInteger(visible) ? `${visible} visible to buyers` : WORDS.all.hint;
  }
  if (value === 0) return 'none right now';
  return WORDS[key].hint;
}

// PIECE 4: overviewCards(counts, params)
//   counts = the object from GET /products/summary (or null if it failed). params = parseProductsParams(...).
//   Returns [{ key, label, value, hint, active, href }].
//   - value  : the number, or null (the component draws a dash).
//   - active : this card's pill is the one lit right now.
//   - href   : where a tap goes. Lit card -> the All pill (tap again clears). Unlit card -> its own filter.
//              anchorHref() adds #products-filters so the page lands with the filters in view.
//   Real life: counts.low = 1 and nothing chosen -> the Running low card links to /products?stock=low#products-filters.
export function overviewCards(counts, params) {
  const pills = pillsFor(counts, params);
  const byKey = Object.fromEntries(pills.map((pill) => [pill.key, pill]));
  const visible = byKey.visible ? byKey.visible.count : null;

  return OVERVIEW_KEYS.map((key) => {
    const pill = byKey[key];
    return {
      key,
      label: WORDS[key].label,
      value: pill.count,
      hint: hintFor(key, pill.count, visible),
      active: pill.active,
      href: anchorHref(pill.active ? byKey.all.href : pill.href),
    };
  });
}
