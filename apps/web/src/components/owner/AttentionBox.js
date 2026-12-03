// =============================================================================
// FILE: apps/web/src/components/owner/AttentionBox.js   (Week 30 Day 3, Products page, step 2b)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/AttentionBox.md  (its guide)
//   apps/web/src/lib/productsView.js  (attentionItems)
//   apps/web/src/components/owner/buttonStyles.js  (small button)
//   apps/web/src/app/(authed)/products/page.js  (draws it)
//   apps/web/apps/api/src/services/productCounts.service.js  (the numbers)
//   apps/web/src/components/owner/ProductAttentionStrip.js  (Week 30 Day 5: the same problems shown on the exact product card)
//   apps/web/src/components/owner/ProductsOverviewCards.js  (Week 30 Day 5: the four big numbers above this box)
//
// WHY THIS FILE EXISTS
//   Tells you at a glance what needs a decision today: products sold out, low in stock, never counted, or hidden, each with a button that opens that list.
//
// WHY IMPORTANT
//   A sold-out product loses sales silently. This box puts the problem in front of you before you scroll.
//
// DANGER
//   1. It must draw nothing when all is well, or the page nags.
//   2. The lines come from attentionItems (lib/productsView.js); never write the sentences here.
//
// WHAT IT SOLVES
//   Real life: "2 products are sold out. Buyers see Sold out." with a button that opens exactly those two.
//
// SYSTEM DESIGN
//   Layer: component (server-safe, no hooks). Flow: page.js -> GET /products/summary -> AttentionBox -> attentionItems. In: counts. Out: a box or nothing.
//   Must never: fetch data. Scale: at most 4 lines.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, thin shell: the lib decides the text, the component draws it.
//
// RULES
//   1. Order: sold out, low, not counted, hidden. 2. Buttons are plain links to the filtered list.
//
// WHY IT IS USED
//   Top of /products.
//
// PRACTICAL EXAMPLE
//   <AttentionBox counts={counts} />
//
// DECISIONS
//   - Links, not buttons with state: the filter is in the address, so it also works on refresh and can be shared.
//
// WHERE USED
//   app/(authed)/products/page.js.
//
// TRADEOFFS
//   + No client code. - Counts are as fresh as the page load (refreshed after each save).
//
// HOW TO USE
//     <AttentionBox counts={{ soldOut: 2, low: 1, notCounted: 0, hidden: 0 }} />
//
// REUSE IN FUTURE PROJECTS
//   (a) A pharmacy: "3 medicines expire this month". (b) A school: "5 fees overdue". Copy the file and write your own attentionItems rules.
//
// WHEN SOMETHING GOES WRONG
//   - Box never appears: counts is missing or all zero (check GET /products/summary).
//   - Wrong sentence: edit ATTENTION in lib/productsView.js, not here.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   attentionItems(counts) = THE LINES TO SHOW.
//   Link button           = OPEN THAT LIST.
// =============================================================================


import Link from 'next/link';

import { attentionItems, anchorHref } from '../../lib/productsView';
import { buttonClass } from './buttonStyles';

// AttentionBox: "Needs your attention". One line per thing the owner should look at
// (sold out, low stock, never counted, hidden), each with a button that opens that list.
//   counts  the numbers from GET /products/summary
// Draws nothing when everything is fine, so a healthy shop stays calm.
export default function AttentionBox({ counts }) {
  // attentionItems decides WHICH lines exist and what they say (lib/productsView.js).
  const items = attentionItems(counts);
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Needs your attention"
      className="flex flex-col gap-2 rounded-2xl border border-orange-200 bg-brand-cream px-5 py-4"
    >
      <h2 className="font-display text-base font-bold text-brand-navy">Needs your attention</h2>
      {items.map((item) => (
        <div key={item.key} className="flex flex-wrap items-center gap-3">
          <span className="min-w-[240px] flex-1 text-sm text-gray-700">{item.text}</span>
          {/* A normal link: the page reloads on the right filter. anchorHref makes it land where the pills and
              the search are visible, instead of at the very top. */}
          <Link href={anchorHref(item.href)} className={buttonClass('small')}>
            {item.button}
          </Link>
        </div>
      ))}
    </section>
  );
}
