// =============================================================================
// FILE: apps/web/src/components/market/BagTabs.js   (Week 30 Day 3, the two tabs under the bag icon)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/market/BagTabs.md  (its guide)
//   apps/web/src/app/(market)/baskets/page.js  (shows the tabs above the baskets)
//   apps/web/src/app/(market)/my-orders/page.js  (shows the tabs above the orders)
//   apps/web/src/components/market/BagButton.js  (the bag icon that leads here)
//
// WHY THIS FILE EXISTS
//   The bag icon opens "Baskets" (not yet paid). Orders already started or paid live on "My orders". Two small tabs let the
//   shopper hop between them without hunting. One component so both pages share it (DRY).
//
// WHY IMPORTANT
//   If a shopper cannot find My orders, a paid order is as good as lost to them.
//
// DANGER
//   Wrong links here strand the shopper. Keep the two paths in step with the page folders.
//
// WHAT IT SOLVES
//   Amina paid and went back to the bag: she sees "Baskets | My orders" and taps My orders to add her delivery details.
//
// SYSTEM DESIGN
//   Layer: component (server-safe, no state). Flow: page -> BagTabs(active) -> two links. Must never fetch or read storage.
//
// SYSTEM DESIGN PRINCIPLE
//   DRY and separation of concerns: navigation in one place, data in the hooks.
//
// RULES
//   The active tab is not a link target change, it is marked with aria-current="page".
//
// DECISIONS
//   Tabs as plain links (not client state) so each page keeps its own URL and the back button works.
//
// WHERE USED
//   baskets/page.js and my-orders/page.js.
//
// TRADEOFFS
//   Gain: simple and shareable URLs. Cost: a page load per tab (small).
//
// HOW TO USE
//   <BagTabs active="orders" />   // active is 'baskets' or 'orders'
//
// REUSE IN FUTURE PROJECTS
//   Any two-view account area (a salon's "Upcoming | Past bookings"): rename the tabs and paths. Copy the file, keep aria-current.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: both tabs look the same. Cause: active prop missing or misspelled. Symptom: 404 on tap: the page folder name changed.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   TABS lists the two tabs. The component draws them; the active one is navy with an orange underline, the other is grey.
// =============================================================================

import Link from 'next/link';

// The two tabs: the key matches the `active` prop, the path matches the page folder.
const TABS = [
  { key: 'baskets', href: '/baskets', label: 'Baskets' },
  { key: 'orders', href: '/my-orders', label: 'My orders' },
];

export default function BagTabs({ active }) {
  return (
    // (Week 30 Day 4) was two small underlined text links that were easy to miss. Now two big rounded buttons: the open one filled orange, the other white with an orange outline (same size and shape as the tabs on a shop page).
    <nav aria-label="Your bag" className="mb-4 grid max-w-lg grid-cols-2 gap-2">
      {TABS.map((t) => {
        const isActive = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={isActive ? 'page' : undefined}
            className={`flex h-11 items-center justify-center rounded-xl border-2 border-brand-orange text-base font-bold transition active:scale-95 ${isActive ? 'bg-brand-orange text-white' : 'bg-white text-orange-700 hover:bg-orange-50'}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
