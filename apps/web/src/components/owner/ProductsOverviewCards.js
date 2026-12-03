// =============================================================================
// FILE: apps/web/src/components/owner/ProductsOverviewCards.js   (Week 30 Day 5, Products page revamp, batch A)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/ProductsOverviewCards.md   its guide
//   apps/web/src/lib/productsOverview.js   overviewCards(): decides the words, numbers, lit card and address of each card
//   apps/web/src/app/(authed)/products/page.js   draws this component under the shop link bar
//   apps/web/src/components/owner/orders/OrdersOverviewCards.js   the Orders page twin; same look, so both pages feel alike
//   apps/web/src/components/owner/ProductsToolbar.js   the pills underneath; they share the same numbers and addresses
//   apps/api/src/services/productCounts.service.js   where every number comes from
//
// WHY THIS FILE EXISTS
//   Draws the four overview cards at the top of the Products page (All products, Running low, Sold out, Not counted).
//   Each card is a link: tapping it shows that list; tapping the lit card again shows everything.
//
// WHY IMPORTANT
//   It is the owner's one-glance answer to "do my products need me today?", in the same look as the Orders page.
//
// DANGER
//   1. It only DRAWS. Numbers, words and addresses come from lib/productsOverview.js. Never count here.
//   2. A null number is drawn as a dash, never as 0 (0 would claim "all good" before we know).
//   3. Cards are real links with aria-current on the lit one, so keyboard and screen readers work. Keep them links.
//
// WHAT IT SOLVES
//   Real life: Amina opens Products, sees an orange "1" on Running low and "2" on Not counted, taps the first, and the
//   list shows only the product that needs restocking.
//
// SYSTEM DESIGN
//   Layer: component, thin and presentational. It has no state and no hooks, so it renders on the server (no 'use client').
//   Flow:  GET /products/summary -> page.js -> <ProductsOverviewCards counts params /> -> overviewCards() -> four <Link>s
//   In:    counts (summary object or null), params (parsed address words). Out: a grid of four links.
//   Must never: fetch, filter in the browser, or build /products addresses by hand.
//   Scale: four links whatever the shop size.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell (this is the shell), DRY (the look matches OrdersOverviewCards), accessibility
//   (links with aria-current), progressive enhancement (works with no JavaScript, can be bookmarked).
//
// RULES
//   1. Four cards in a 2-column grid on a phone and 4 columns from a large screen (lg).
//   2. The lit card is peach with an orange border (same as the Orders cards).
//   3. Numbers are orange and big; the label and hint are small and grey.
//
// WHY IT IS USED
//   One component, drawn once, by the Products page. Without it the page would hold card markup inside its own JSX.
//
// PRACTICAL EXAMPLE
//   <ProductsOverviewCards counts={counts} params={params} />
//
// DECISIONS
//   - Links, not buttons with onClick: the Products page is a server page that re-reads the address, so a link is the
//     simplest correct thing (see productsOverview.js).
//   - Not pinned while scrolling: the cards are tall and would cover a phone screen. The search and pills below them
//     are the pinned part (see products/page.js).
//
// WHERE USED
//   apps/web/src/app/(authed)/products/page.js.
//
// TRADEOFFS
//   + Simple, fast, bookmarkable. - A tap reloads the server page, a little slower than a client-side filter.
//
// HOW TO USE
//   <ProductsOverviewCards counts={counts} params={params} />   // counts from serverGet('/products/summary')
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon booking app: "Today / Unconfirmed / No-shows" cards over the bookings list.
//   (b) A farm produce marketplace: "In season / Low / Sold out" cards over the produce list.
//   Copy this file and its lib function; change only the aria-label. First test: tests/productsOverview.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   - All four show dashes: the summary request failed; check the Network tab for GET /products/summary.
//   - A card opens the wrong list: its pill params in productsView.js PILLS.
//   - The layout breaks on a phone: the grid classes in the section below.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  show()                  a number, or a dash while we do not know it.
//   PIECE 2  ProductsOverviewCards   four links in a grid, one per card.

import Link from 'next/link';

import { overviewCards } from '../../lib/productsOverview';

// PIECE 1: null means "not known yet": draw a dash, never a 0 (same rule as OrdersOverviewCards).
const show = (value) => (value === null || value === undefined ? '–' : value);

// GOES WRONG: if the grid classes lose grid-cols-2 the four cards stack into one tall column on a phone; if aria-current is
//   removed a screen reader cannot tell which card is lit. Real life: Amina on her phone at the shop counter sees a 2 x 2 grid.
// PIECE 2: the grid of cards.
//   overviewCards() returns { key, label, value, hint, active, href } for each card.
//   aria-current="page" marks the lit card for screen readers (the same idea the pills use).
//   active:scale-[0.98] gives a small press feel on a phone, like the Orders cards.
export default function ProductsOverviewCards({ counts, params }) {
  const cards = overviewCards(counts, params);

  return (
    <section aria-label="Products at a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <Link
          key={card.key}
          href={card.href}
          aria-current={card.active ? 'page' : undefined}
          className={`rounded-2xl border p-3 text-left transition active:scale-[0.98] ${
            card.active ? 'border-brand-orange bg-orange-50' : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <p className="text-xs text-gray-500">{card.label}</p>
          <p className="mt-1 text-2xl font-bold text-brand-orange">{show(card.value)}</p>
          <p className="text-xs text-gray-500">{card.hint}</p>
        </Link>
      ))}
    </section>
  );
}
