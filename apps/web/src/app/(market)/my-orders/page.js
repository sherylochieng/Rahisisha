// =============================================================================
// FILE: apps/web/src/app/(market)/my-orders/page.js   (Week 30 Day 3, the shopper's orders page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/(market)/my-orders/page.md  (its guide)
//   apps/web/src/components/market/MyOrdersView.js  (the browser part: reads this phone's orders)
//   apps/web/src/components/market/BagTabs.js  (Baskets | My orders)
//   apps/web/src/app/(market)/baskets/page.js  (the neighbouring page)
//
// WHY THIS FILE EXISTS
//   A route at /my-orders. The shopper's orders live in the browser, so the page itself is a thin server shell: a title, the tabs,
//   and the client view. (/orders is the shop OWNER's page, so the shopper's one has its own name.)
//
// WHY IMPORTANT
//   It is where a shopper who left the payment screen finds a waiting or paid order again.
//
// DANGER
//   Do not index it (robots noindex): it is personal. Do not put order data in this server file: there is none, it is in the phone.
//
// WHAT IT SOLVES
//   "I paid and closed the page, where is my order?" -> here.
//
// SYSTEM DESIGN
//   Layer: route page (server component) -> client island MyOrdersView. Flow: Shopper phone -> /my-orders -> MyOrdersView -> hook.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin server shell, client island for browser storage; separation of concerns.
//
// RULES
//   noindex; shows BagTabs with orders active.
//
// DECISIONS
//   Own route rather than a modal: a URL can be bookmarked and the back button works.
//
// WHERE USED
//   Linked from BagTabs and from the paid and waiting messages.
//
// TRADEOFFS
//   Gain: simple. Cost: needs the browser to know the orders (no accounts yet).
//
// HOW TO USE
//   Open /my-orders. Nothing to import.
//
// REUSE IN FUTURE PROJECTS
//   Any guest "my bookings" page: keep this shell, swap the island. Copy: this file and the island.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: 404: folder name must be exactly my-orders inside (market). Symptom: empty list: storage is per browser.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   metadata names the tab and hides the page from search. The page draws a title, a line of help, the tabs, then the view.
// =============================================================================

import BagTabs from '../../../components/market/BagTabs';
import MyOrdersView from '../../../components/market/MyOrdersView';

export const metadata = { title: 'My orders', robots: { index: false } };

export default function MyOrdersPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-3.5">
      <h1 className="text-[15px] font-medium text-brand-navy">Your bag</h1>
      <p className="mt-0.5 mb-3 text-xs text-slate-500">Orders you started on this phone.</p>
      <BagTabs active="orders" />
      <MyOrdersView />
    </main>
  );
}
