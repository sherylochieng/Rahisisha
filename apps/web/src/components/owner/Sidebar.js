'use client';
// 'use client' — needed because we ask the browser "which page am I on?"
// (usePathname). Server files cannot know that

// =============================================================================
// Sidebar.js — the menu on the left of the dashboard
// =============================================================================
//
// WHY THIS FILE EXISTS:
// - The owner needs to move between Dashboard, Products, Orders, Wallet and
//   Settings. This is that menu
//
// WHY IMPORTANT:
// - It is the frame of the whole dashboard. Every private page shows it
//
// DANGER (if this file does not exist):
// - Each page builds its own menu, and they drift apart
//
// WHAT IT SOLVES:
// - One menu, shared by every page, with the current page highlighted
// - Pages that are not built yet are shown greyed out, so nothing leads to a
//   broken page
//
// SYSTEM DESIGN PRINCIPLE: Data, not copy-paste
// - The menu is a LIST of items (NAV_ITEMS). Adding a page = adding one line
//   to the list, not new markup
//
// RULES:
// - Never link to a page that does not exist yet. Mark it ready: false
// - This file only DISPLAYS a menu. It does not decide who may see it. The
//   layout runs the login check before this ever shows
//
// DECISIONS:
// 1. Unbuilt pages (Products, Orders, Wallet, Settings) are visible but
//    disabled, tagged "soon". The assignment asks for these five items, and a
//    link that 404s would look broken
// 2. The shop name is passed IN (a prop). This file does not fetch anything
//
// PRACTICAL EXAMPLE:
//   <Sidebar shopName="skirt Shirt" />
//
// WHERE YOU WILL USE THIS IN FUTURE PROJECTS:
// - Every admin dashboard. The same list-driven menu works for any app
//
// TRADEOFFS:
// + Tiny, easy to extend
// - No mobile menu yet (the sidebar is hidden on small screens in the layout)
//
// HOW TO USE:
//   import Sidebar from '../../components/owner/Sidebar';
//
// UPDATE (Week 30 Day 5, products page revamp, batch A): the menu is now STICKY. Nothing was removed.
//   The <aside> changed from "min-h-screen" to "sticky top-0 h-screen self-start overflow-y-auto", so it stays in view while
//   you scroll a long page and scrolls inside itself if the menu is taller than the screen. The full-height navy colour is
//   now painted by the wrapper in app/(authed)/layout.js (bg-brand-navy). Phones are unchanged (MobileNav).
//   Real life: a sign bolted to the wall at eye level instead of a sign that walks away when you scroll.
// =============================================================================

// Link: Next.js's link that changes page without a full reload
import Link from 'next/link';

// usePathname: tells us the current address path, for example "/dashboard"
import { usePathname } from 'next/navigation';
// (Week 31 Day 1) NavBadge: the small count next to Today. todayBadge is made in (authed)/layout.js with navBadge() from lib/todayView.js.
import NavBadge from './NavBadge';

// The menu as a list. ready: true = the page exists, false = coming soon
// Week 29 Day 4: Inbox and Payments added (ready). `export` so MobileNav can
// reuse the SAME list instead of keeping a second copy.
export const NAV_ITEMS = [
  // (Week 30 Day 5) the home page is now called Overview (the address stays /dashboard); Sales is new, right under it.
  { label: 'Overview',  href: '/dashboard', ready: true  },
  // (Week 31 Day 1) Today: the "Needs you today" page (orders to pack, messages, low stock, missing costs). Shows a count badge.
  { label: 'Today',     href: '/today',     ready: true  },
  { label: 'Sales',     href: '/sales',     ready: true  },
  { label: 'Inbox',     href: '/inbox',     ready: true  },
  { label: 'Payments',  href: '/payments',  ready: true  },
  { label: 'Products',  href: '/products',  ready: true },
  // (Week 30 Day 5, Batch C1) the Stock page: what you have, add received stock, see its history
  { label: 'Stock',     href: '/stock',     ready: true },
  { label: 'Orders',    href: '/orders',    ready: true },
  // (Week 31 Day 2) Customers: who has paid you, who is new, who comes back, who has gone quiet, with a WhatsApp button.
  { label: 'Customers', href: '/customers', ready: true },
  { label: 'Wallet',    href: '/wallet',    ready: true },
  // (Week 31 Day 2) Reports: the hub for the Stock report (and later a Sales report).
  { label: 'Reports',   href: '/reports',   ready: true },
  // (Week 30 Day 3, Batch 4b) the owner's business card
  { label: 'Shop profile', href: '/shop-profile', ready: true },
  { label: 'Settings',  href: '/settings',  ready: false },
];

// shopName comes from the layout (the layout already knows the shop)
// (Week 31 Day 1) todayBadge: the count text for the Today item (null = no badge). Default null, so older callers still work.
export default function Sidebar({ shopName, todayBadge = null }) {

  // The current page's path, for example "/dashboard"
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 h-screen w-60 shrink-0 self-start overflow-y-auto bg-brand-navy text-white flex flex-col">
      {/* (Week 30 Day 5, batch A) STICKY: sticky top-0 + h-screen keeps the menu in view while the page scrolls, like a
          sign bolted to the wall. self-start stops the flex row from stretching it to the whole page height (a stretched
          bar can never stick). overflow-y-auto lets a long menu scroll INSIDE the bar on a short laptop screen.
          The full-height navy column is now painted by the wrapper in (authed)/layout.js, so the colour still runs
          to the bottom of a long page. This replaces min-h-screen, which only made the bar one screen tall. */}
      {/* bg-brand-navy — the dark brand colour from tailwind.config.js */}
      {/* shrink-0 — the sidebar never gets squeezed narrower */}
      {/* min-h-screen — as tall as the screen */}

      {/* Top: logo and shop name */}
      <div className="px-6 py-6 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-brand-orange flex items-center justify-center">
            <span className="text-white font-bold text-sm">R</span>
          </div>
          <span className="font-display font-bold">Rahisisha</span>
        </div>
        {/* The shop that is logged in */}
        <p className="mt-3 text-sm text-white/60 truncate">{shopName}</p>
        {/* truncate — a long name is cut with "..." instead of breaking the layout */}
      </div>

      {/* The menu */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {

          // Is this the page we are on? (also true for sub-pages like /orders/123)
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

          // NOT BUILT YET: a greyed-out box with a "soon" tag, no link
          if (!item.ready) {
            return (
              <div
                key={item.href}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-white/30 cursor-not-allowed"
              >
                <span>{item.label}</span>
                <span className="text-[10px] uppercase tracking-wide bg-white/10 rounded px-1.5 py-0.5">
                  soon
                </span>
              </div>
            );
          }

          // BUILT: a real link, highlighted when it is the current page
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-orange text-white'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.label}
              {/* (Week 31 Day 1) the count badge, only on Today; it turns white when Today is the lit item */}
              {item.href === '/today' && <NavBadge text={todayBadge} light={isActive} />}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}