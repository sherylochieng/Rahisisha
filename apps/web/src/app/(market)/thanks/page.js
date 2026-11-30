// =============================================================================
// FILE: apps/web/src/app/(market)/thanks/page.js   (Week 30 Day 3, marketplace paid orders and delivery)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/(market)/thanks/page.md  (its guide, line by line)
//   apps/web/src/components/market/ThanksView.js  (the whole body; this page only frames it)
//   apps/web/src/components/shop/NextToPay.js  (the card on the payment screen that leads here)
//   apps/web/src/app/(market)/layout.js  (supplies the sticky header and bottom bar)
//
// WHY THIS FILE EXISTS
//   The address /thanks: "Everything is paid". The end of a shopping trip: receipts for every shop and one delivery form.
//
// WHY IMPORTANT
//   It is what makes buying from several shops feel like one purchase, and the place where every seller gets the delivery details.
//
// DANGER
//   The receipts exist only on the shopper's phone, so this page cannot be built with data on the server; it stays a thin server
//   page that frames a client component. (The address is /thanks, not /orders/thanks, because /orders already belongs to the shop
//   owner's pages and two route groups must not share an address.)
//
// WHAT IT SOLVES
//   Real life: after the last payment, Amina taps "Add delivery details" and lands here.
//
// SYSTEM DESIGN
//   Architecture: server page (frame, title) + client island (ThanksView). Layer: page.
//   Flow: /thanks -> this page -> ThanksView -> phone storage -> existing delivery-note API (one call per shop).
//   Must never: take payment. Scaling: a static page, free to serve at any traffic.
//
// SYSTEM DESIGN PRINCIPLE
//   Local-first for the shopper's own list, the server only for what must be stored (the delivery note). Thin page.
//
// RULES
//   Not indexed by search engines (personal). The page title is "Everything is paid".
//
// DECISIONS
//   Alternative: /orders/thanks. Rejected, see DANGER.
//
// WHERE USED
//   Linked from NextToPay (payment screen).
//
// TRADEOFFS
//   Gain: free and instant, no account. Cost: per browser and 72 hours of receipts.
//
// HOW TO USE
//   Open /thanks (localhost:3001/thanks while developing).
//
// REUSE IN FUTURE PROJECTS
//   Salon booking app: /booked. Farm produce market: /thanks with farms. Copy this page, ThanksView and the hooks.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: "No recent payments" right after paying. Cause: another browser or private window.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   metadata: tab title and "do not index". The page draws a heading and the ThanksView.
// =============================================================================
import ThanksView from '../../../components/market/ThanksView';

export const metadata = { title: 'Everything is paid', robots: { index: false } };

export default function ThanksPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-3.5">
      <h1 className="text-[15px] font-medium text-brand-navy">Your receipts</h1>
      <p className="mt-0.5 mb-3 text-xs text-slate-500">Saved on this phone for 3 days.</p>
      <ThanksView />
    </main>
  );
}
