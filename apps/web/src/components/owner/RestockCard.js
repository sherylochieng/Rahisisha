// =============================================================================
// FILE: apps/web/src/components/owner/RestockCard.js   (Week 30 Day 3, Batch 4c-3b)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   The Dashboard's third number card, "Needs restocking": how many of the owner's on-sale
//   products are running low, and how many are gone. It links to the Products list so she can
//   see which ones.
//
// WHY IMPORTANT
//   The dashboard is the first thing an owner sees each morning. A sold-out dress that is still
//   being advertised costs her a sale AND a disappointed customer. This card tells her at a
//   glance, without opening the list.
//
// DANGER
//   1. Show NOTHING alarming when everything is fine: "All stocked up" in a calm style. A red
//      "0" teaches the owner to ignore the card.
//   2. The numbers count only products whose stock she counts (sizes or a stock number). A
//      product she never counted is not "sold out". The API already guarantees this
//      (countStockAttention); this card must not try to re-derive it.
//   3. Server Component: no state, no JavaScript sent to the phone.
//
// WHAT IT SOLVES
//   <RestockCard low={3} soldOut={1} />
//     -> "Needs restocking: 3 running low, 1 sold out"  (with a link to /products)
//   <RestockCard low={0} soldOut={0} />
//     -> "Needs restocking: All stocked up"
//
// SYSTEM DESIGN PRINCIPLE
//   One small piece per dashboard card, so the page file stays a list of cards. The numbers come
//   from the API (stockAttention), never calculated in the browser.
//
// RULES
//   1. low and soldOut are whole numbers (0 when missing).
//   2. Amber for low, red for sold out, words always included.
//   3. The whole card is a link to the Products page.
//
// PRACTICAL EXAMPLE
//   Monday morning: "2 running low, 1 sold out". She taps the card, sees the three products.
//
// DECISIONS
//   - Link to /products (not a filtered list) because the list has no stock filter yet; each row
//     already shows its own badge, so the three are easy to spot.
//   - Same white card style as the other two dashboard numbers.
//
// WHERE USED
//   app/(authed)/dashboard/page.js
//
// TRADEOFFS
//   + Tiny and clear.
//   - No filter on the list yet. A "show only low stock" filter could be added later.
//
// HOW TO USE
//   <RestockCard low={stockAttention.low} soldOut={stockAttention.soldOut} />
//
// =============================================================================

import Link from 'next/link';

export default function RestockCard({ low = 0, soldOut = 0 }) {
  const allGood = low === 0 && soldOut === 0;

  return (
    <Link
      href="/products"
      className="block rounded-2xl border border-gray-100 bg-white p-6 transition hover:border-brand-orange"
    >
      <p className="text-sm text-gray-500">Needs restocking</p>

      {allGood ? (
        <>
          <p className="mt-2 font-display text-2xl font-bold text-brand-navy">All stocked up</p>
          <p className="mt-1 text-xs text-gray-500">Nothing you count is low or sold out.</p>
        </>
      ) : (
        <>
          <p className="mt-2 font-display text-4xl font-bold text-brand-navy">{low + soldOut}</p>
          <p className="mt-1 flex flex-wrap gap-2 text-xs font-semibold">
            {low > 0 && (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">{low} running low</span>
            )}
            {soldOut > 0 && (
              <span className="rounded-full bg-red-100 px-2.5 py-1 text-red-800">{soldOut} sold out</span>
            )}
          </p>
        </>
      )}
    </Link>
  );
}
