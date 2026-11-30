// =============================================================================
// FILE: apps/web/src/app/(market)/baskets/page.js   (Week 30 Day 3, marketplace baskets)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/(market)/baskets/page.md  (its guide, line by line)
//   apps/web/src/components/market/BagTabs.js  (the Baskets | My orders tabs, added Week 30 Day 3)
//   apps/web/src/components/market/BasketsView.js  (the whole body; this page only frames it)
//   apps/web/src/components/market/BagButton.js  (the header bag that leads here)
//   apps/web/src/components/shop/OtherBasketsNote.js  (the "View baskets" link on shop pages that leads here)
//   apps/web/src/app/(market)/layout.js  (supplies the sticky header and bottom bar)
//
// WHY THIS FILE EXISTS
//   The address /baskets: "Your baskets". One place that lists what the shopper has waiting at every shop.
//
// WHY IMPORTANT
//   It turns a marketplace of many shops into one shopping trip: add at three shops, then pay each one from here.
//
// DANGER
//   Baskets exist only on the shopper's phone, so this page cannot be built on the server with data. It stays a thin server
//   page that frames a client component. If someone tried to read baskets here, the page would always look empty.
//
// WHAT IT SOLVES
//   Real life: Amina taps the bag in the header and sees every basket, with a Pay button per shop.
//
// SYSTEM DESIGN
//   Architecture: server page (frame, title) + client island (BasketsView). Layer: page.
//   Flow: /baskets -> this page -> BasketsView -> useAllBaskets -> phone storage. No API call.
//   Must never: call the API for baskets or take payment (checkout does). Scaling: static page, free to serve at any traffic.
//
// SYSTEM DESIGN PRINCIPLE
//   Local-first for drafts, server only for money. Thin page, logic in components, hooks and lib.
//
// RULES
//   Not indexed by search engines (it is personal and empty for a crawler). The page title is "Your baskets".
//
// DECISIONS
//   Alternative: a login-based basket in the database. Rejected for now: it blocks first-time shoppers; see lib/baskets.js.
//
// WHERE USED
//   Linked from BagButton (header) and OtherBasketsNote (shop pages).
//
// TRADEOFFS
//   Gain: free, instant, no account. Cost: per browser. Change when shoppers ask to continue on another device.
//
// HOW TO USE
//   Open /baskets (localhost:3001/baskets while developing).
//
// REUSE IN FUTURE PROJECTS
//   Salon booking app: /bookings. Farm produce market: /baskets with farms. Copy this page, BasketsView and the hook.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: "No baskets yet" with items added. Cause: other browser or private window; baskets are per browser.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   metadata: the tab title and "do not index". The page draws a heading and the BasketsView.
// =============================================================================
import BagTabs from '../../../components/market/BagTabs';
import BasketsView from '../../../components/market/BasketsView';

export const metadata = { title: 'Your baskets', robots: { index: false } };

export default function BasketsPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-3.5">
      <h1 className="text-[15px] font-medium text-brand-navy">Your baskets</h1>
      <p className="mt-0.5 mb-3 text-xs text-slate-500">Saved on this phone. Each shop is paid on its own.</p>
      {/* (Week 30 Day 3, My orders) Tabs: Baskets | My orders, so an order already started is one tap away. */}
      <BagTabs active="baskets" />
      <BasketsView />
    </main>
  );
}
