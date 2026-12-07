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
//
// (Week 31 Day 1, Overview in the shared look) CHANGED, nothing important removed: the card is now a thin wrapper over the shared
// <StatTile> (grey name, orange number, coloured tags) so it matches Stock and Products. The numbers, the words and the link to
// /products are the same. The "running low" and "sold out" pills now come from restockTags() in lib/overviewView.js (amber and red).
// BEFORE: a white box with a navy number (text-4xl) and the two pills written by hand here. AFTER: StatTile draws all of it.
// Tested in tests/overviewLayout.test.mjs and tests/overviewView.test.mjs.
// =============================================================================

// StatTile: the shared number tile (apps/web/src/components/shared/StatTile.js).
import StatTile from '../shared/StatTile';
// restockTags: the amber "running low" and red "sold out" tags (pure, tested).
import { restockTags } from '../../lib/overviewView';

// RestockCard: "Needs restocking". Everything fine -> the calm words "All stocked up"; otherwise the total and a tag for each kind.
// Real life: 2 low and 1 gone -> the number 3, tags "2 running low" (amber) and "1 sold out" (red); tap it to open the Products list.
export default function RestockCard({ low = 0, soldOut = 0 }) {
  // allGood: nothing low and nothing sold out, so the card shows the calm wording instead of a "0".
  const allGood = low === 0 && soldOut === 0;
  return (
    <StatTile
      label="Needs restocking"
      value={allGood ? 'All stocked up' : low + soldOut}
      hint={allGood ? 'Nothing you count is low or sold out.' : ''}
      tags={restockTags(low, soldOut)}
      href="/products"
    />
  );
}
