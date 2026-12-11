'use client';
// 'use client' — needed because we ask the browser "which page am I on?"
// (usePathname). Server files cannot know that

// =============================================================================
// Sidebar.js — the menu on the left of the dashboard
// FILE: apps/web/src/components/owner/Sidebar.js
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
//
// WHY IT IS USED
//   The left menu of the owner area. It is called whenever the owner opens the screen or the request this file serves; without it the owner would see nothing or the old behaviour.
//
// WHERE USED
//   See RELATED FILES at the top of this file; the app wires it in through its normal import or route.
//
// EXPLAINED PIECE BY PIECE
//   Read the comment above each block of code in this file: each says what the piece does, why it exists and what could go wrong, in plain words.
//
// REUSE IN FUTURE PROJECTS
//   A salon booking app or a school fee tracker can copy this shape: keep the rule in one shared helper, keep this file thin, and rename the shop words. First test to run: the matching test file.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the screen or number looks wrong. Cause: usually the data this file reads or a shared helper it calls. Look at RELATED FILES, run the matching test, fix the shared helper, not a copy.
//
// UPDATE (Week 31 Day 4, Interest and visits)
//   NAV_ITEMS has a new line Interest and visits (/reports/interest). The active line is now chosen by activeHref (apps/web/src/lib/navGroups.js) so Reports and Interest and visits are never both lit. The old test pathname === href || startsWith(href + '/') is replaced by that helper on one line; its rule is kept inside activeHref.
//
// UPDATE (Week 31 Day 5, owner menu, Settings and page intros)
//   Every menu line now has an icon (NavIcon) and the headings are words only. New lines Costs (/costs), Setup (/setup), Guide (/guide); Settings is now ready (/settings). Lines are drawn with <NavIcon name={item.icon} /> instead of the old indent. Nothing was removed except the group-heading icon.
// =============================================================================

// Link: Next.js's link that changes page without a full reload
// (Week 31 Day 5, your logo) RELATED FILES FOR THE LOGO
//   apps/web/src/components/shared/BrandLogo.js  .. draws your logo here (guide: apps/web/docs/src/components/shared/BrandLogo.md)
//   apps/web/src/lib/brandLogo.js  .. the logo file names and real sizes
//   apps/web/tests/brandLogoWiring.test.mjs  .. checks this file uses the shared logo and the old R circle is gone
import Link from 'next/link';

// usePathname: tells us the current address path, for example "/dashboard"
import { usePathname } from 'next/navigation';
// (Week 31 Day 1) NavBadge: the small count next to Today. todayBadge is made in (authed)/layout.js with navBadge() from lib/todayView.js.
import NavBadge from './NavBadge';
// (Week 31 Day 2, Sidebar groups) the headings, the icons and the "Set up my shop" button.
import NavIcon from './NavIcon';
import { groupedNav, activeHref } from '../../lib/navGroups';
import BrandLogo from '../shared/BrandLogo';   // (Week 31 Day 5) your logo, drawn in one place

// The menu as a list. ready: true = the page exists, false = coming soon
// Week 29 Day 4: Inbox and Payments added (ready). `export` so MobileNav can
// reuse the SAME list instead of keeping a second copy.
export const NAV_ITEMS = [
  // (Week 30 Day 5) the home page is now called Overview (the address stays /dashboard); Sales is new, right under it.
  { label: 'Overview',  href: '/dashboard', ready: true, icon: 'dashboard' },
  // (Week 31 Day 1) Today: the "Needs you today" page (orders to pack, messages, low stock, missing costs). Shows a count badge.
  { label: 'Today',     href: '/today',     ready: true, icon: 'sun' },
  { label: 'Sales',     href: '/sales',     ready: true, icon: 'receipt' },
  { label: 'Customer messages', href: '/inbox', ready: true, icon: 'message' },   // (Week 31 Day 4) renamed from Inbox: it lists WhatsApp and USSD messages from customers
  { label: 'Payments',  href: '/payments',  ready: true, icon: 'cash' },
  { label: 'Products',  href: '/products',  ready: true, icon: 'box' },
  // (Week 30 Day 5, Batch C1) the Stock page: what you have, add received stock, see its history
  { label: 'Stock',     href: '/stock',     ready: true, icon: 'warehouse' },
  { label: 'Orders',    href: '/orders',    ready: true, icon: 'bag' },
  // (Week 31 Day 2) Customers: who has paid you, who is new, who comes back, who has gone quiet, with a WhatsApp button.
  { label: 'Customers', href: '/customers', ready: true, icon: 'users' },
  // (Week 31 Day 2) Reports: the hub for the Stock report (and later a Sales report).
  { label: 'Reports',   href: '/reports',   ready: true, icon: 'chart' },
  { label: 'Interest and visits', href: '/reports/interest', ready: true, icon: 'eye' },   // (Week 31 Day 4) lives under Reports, but gets its own menu line
  // (Week 30 Day 3, Batch 4b) the owner's business card
  { label: 'Shop profile', href: '/shop-profile', ready: true, icon: 'store' },
  // (Week 31 Day 3) How customers buy: the three switches (Order now, Ask on WhatsApp, Call shop) and the pay details.
  { label: 'How customers buy', href: '/setup/buying', ready: true, icon: 'cart' },
  // (Week 31 Day 5) three new pages in the menu: Costs (type what you paid for each product, so profit shows), Setup (the four steps to get your
  // shop ready and share it) and Guide (how to use Rahisisha). Each item now carries its own icon, used by the sidebar AND the phone More sheet.
  { label: 'Costs',     href: '/costs',     ready: true, icon: 'tag' },
  { label: 'Setup',     href: '/setup',     ready: true, icon: 'rocket' },
  { label: 'Guide',     href: '/guide',     ready: true, icon: 'book' },
  { label: 'Settings',  href: '/settings',  ready: true, icon: 'settings' },   // (Week 31 Day 5) the page exists now
];

// shopName comes from the layout (the layout already knows the shop)
// (Week 31 Day 1) todayBadge: the count text for the Today item (null = no badge). Default null, so older callers still work.
// (Week 31 Day 2) setupNav = { text, count, href } or null (the orange "Set up my shop 2 of 4" button; null once the shop is ready). Default null, so older callers still work.
export default function Sidebar({ shopName, todayBadge = null, setupNav = null }) {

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
          {/* (Week 31 Day 5) Your bag on a small white tile (navy on navy would vanish). decorative: the name is written right beside it. */}
          <BrandLogo variant="tile" height={28} decorative />
          <span className="font-display font-bold">Rahisisha</span>
        </div>
        {/* The shop that is logged in */}
        <p className="mt-3 text-sm text-white/60 truncate">{shopName}</p>
        {/* truncate — a long name is cut with "..." instead of breaking the layout */}
      </div>

      {/* The menu */}
      {/* (Week 31 Day 2, Sidebar groups) The menu, in groups. Each heading has an icon; the pages sit underneath. The flat NAV_ITEMS list
          is still the one list of pages (the phone menu uses it); groupedNav only decides which heading each page sits under. */}
      <nav aria-label="Main menu" className="flex-1 px-3 py-4">
        {/* The setup button: always there. Orange with a count while setup is open; quiet and saying Ready once it is done. Lit while you are on the setup pages. */}
        {setupNav && (
          <Link
            href={setupNav.href}
            className={`mb-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${
              pathname === '/setup' || pathname.startsWith('/setup/')
                ? 'border-brand-orange bg-brand-orange text-white'
                : setupNav.complete
                  ? 'border-white/20 text-white/80 hover:bg-white/10'
                  : 'border-brand-orange text-brand-orange hover:bg-white/10'
            }`}
          >
            <span className="flex items-center gap-2"><NavIcon name="rocket" />{setupNav.text}</span>
            <span className="text-xs">{setupNav.count}</span>
          </Link>
        )}

        {groupedNav(NAV_ITEMS).map((group) => (
          <div key={group.id} className="mb-2">
            {/* The heading: an icon and the group name in small orange capitals. */}
            <p className="flex items-center gap-2 px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-brand-orange">
              {/* (Week 31 Day 5) the heading is words only now: every item under it has its own icon */}
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                // (Week 31 Day 4) activeHref picks the ONE best match, so on /reports/interest only Interest and visits is lit, not Reports too.
                const isActive = item.href === activeHref(pathname, NAV_ITEMS);

                if (!item.ready) {
                  return (
                    <div
                      key={item.href}
                      className="flex items-center justify-between rounded-lg py-2 pl-3 pr-3 text-sm text-white/30 cursor-not-allowed"
                    >
                      <span className="flex items-center gap-2.5"><NavIcon name={item.icon} />{item.label}</span>
                      <span className="text-[10px] uppercase tracking-wide bg-white/10 rounded px-1.5 py-0.5">
                        soon
                      </span>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-lg py-2 pl-3 pr-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-brand-orange text-white'
                        // (Week 31 Day 5, hover) orange tint on hover and a deeper one while pressed. The old hover was 'hover:bg-white/10 hover:text-white'; put that back to undo.
                        : 'text-white/80 hover:bg-brand-orange/25 hover:text-white active:bg-brand-orange/40'
                    }`}
                  >
                    <NavIcon name={item.icon} />
                    <span>{item.label}</span>
                    {/* (Week 31 Day 1) the count badge, only on Today; it turns white when Today is the lit item */}
                    {item.href === '/today' && <NavBadge text={todayBadge} light={isActive} />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
// =============================================================================
// ADDED IN WEEK 31 DAY 2 (Sidebar groups)
// =============================================================================
// The menu now sits under six headings with icons (Your day, Sell to customers, Your products, Track your money, Grow your business, My shop), and an
// orange "Set up my shop 2 of 4" button on top until the shop is ready. NAV_ITEMS (the flat list of pages) is unchanged, so the phone menu and every
// existing check still work. New: prop setupNav (default null). See lib/navGroups.js, NavIcon.js and tests/navLayout.test.mjs.
// RELATED FILES (added): apps/web/src/lib/navGroups.js, apps/web/src/components/owner/NavIcon.js
// =============================================================================
