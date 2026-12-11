// =============================================================================
// FILE: apps/web/src/components/market/MarketHeader.js   (Week 30 Day 3, marketplace pages, batch 1)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/market/MarketHeader.md  (its guide)
//   apps/web/src/components/market/SearchBar.js  (the compact search it reveals)
//   apps/web/src/components/market/BagButton.js  (the bag with the number of items across all shops, added Week 30 Day 3)
//   apps/web/src/hooks/useScrolledPast.js  (tells it when you have scrolled)
//   apps/web/src/app/(market)/layout.js  (renders it on every marketplace page)
//   apps/web/tests/marketHeaderPhone.test.mjs  (checks the phone and computer layouts, Week 31 Day 5)
//   apps/web/src/components/shared/BrandLogo.js  (draws your logo here, Week 31 Day 5)
//   apps/web/tests/brandLogoWiring.test.mjs  (checks this header uses it)
//
// UPDATE (Week 31 Day 5, roomier phone header)
//   On a phone the first row held four things (brand, bag, Login, Become a seller) and felt crowded. Now row 1 holds only the brand and the orange Become a seller button, and the second row holds the two links, the bag and Login spread with equal gaps from edge to edge (justify-between). On a computer nothing changes: brand and links on the left, bag, Login and Become a seller on the right. The bag and Login are written once (bagAndLogin) and drawn in both places, so a change is made in one spot. Nothing was removed from the header: every link, the bag and the compact search are all still here.
//
// WHY THIS FILE EXISTS
//   The marketplace top bar: brand, written links Explore products and Explore shops, Login,
//   Become a seller. It stays on top, and after you scroll down it also shows a compact search
//   and the categories.
//
// WHY IMPORTANT
//   It is the navigation of the whole marketplace. Search and categories must be one tap away
//   however far down the shopper has scrolled.
//
// DANGER
//   Without it a shopper on a long page has to scroll all the way back up to search. If it were
//   not sticky, Login and Become a seller would be out of reach.
//
// WHAT IT SOLVES
//   Real life: you scroll through 40 dresses, want shoes instead, and the search and category
//   chips are right there at the top.
//
// SYSTEM DESIGN
//   Layer: component (client: needs to know about scrolling). Shopper scrolls ->
//   useScrolledPast(260) -> true -> compact search + chips appear. Must never: fetch data (the
//   categories arrive as props from the server layout). Scaling: pure rendering of one page of
//   data, so 1 shop or 10,000 shops costs the same here.
//
// SYSTEM DESIGN PRINCIPLE
//   Reuse the existing hook (no new scroll code). Server fetches, client only toggles
//   visibility.
//
// RULES
//   sticky top-0 with a z-index above cards. The compact part uses the same SearchBar as the
//   page. No bag icon yet (the baskets page comes in batch 2).
//
// HOW TO USE
//   <MarketHeader categories={categories} /> once, in the marketplace layout.
//
// REUSE IN FUTURE PROJECTS
//   Any catalogue site: pass your own links and categories; keep the scroll-reveal idea. Copy
//   the file and useScrolledPast.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the search bar never appears while scrolling. Cause: the page scrolls inside a div
//   (not the window), so useScrolledPast never fires. Keep marketplace pages scrolling on the
//   window.
// =============================================================================
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useScrolledPast } from '../../hooks/useScrolledPast';
import BagButton from './BagButton';
import SearchBar from './SearchBar';
import { categoryIcon } from '../../lib/marketplaceView';
import BrandLogo from '../shared/BrandLogo';   // (Week 31 Day 5) your logo, drawn in one place

// NavLink: a written link. The page you are on gets an orange underline.
function NavLink({ href, here, children }) {
  return (
    <Link href={href} className={`whitespace-nowrap border-b-2 py-1 text-[13px] text-brand-navy hover:text-orange-600 ${here ? 'border-brand-orange font-medium' : 'border-transparent'}`}>
      {children}
    </Link>
  );
}

// MarketHeader({ categories })
export default function MarketHeader({ categories = [] }) {
  const pathname = usePathname();
  // True once you have scrolled 260px: then the compact search and chips slide in.
  const scrolled = useScrolledPast(260);

  // (Week 31 Day 5) The bag and Login, written once and drawn in two places: on row 1 for a computer (hidden on a phone) and on row 2 for a phone (hidden on a computer). One definition means they can never drift apart.
  const bagAndLogin = (
    <>
      {/* (baskets) The bag: items waiting across all shops. Opens "Your baskets". */}
      <BagButton />
      <Link href="/login" className="text-[13px] text-brand-navy hover:text-orange-600">Login</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_1px_0_#E2E8F0]">
      {/* ROW 1: brand on the left, Login + Become a seller on the right. (Week 31 Day 5: on a phone only the brand and Become a seller stay here; the bag and Login move to row 2.) */}
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pb-1.5 pt-2.5 md:py-2.5">
        <div className="flex items-center gap-6">
          {/* (Week 31 Day 5) Your logo (bag and name, no tagline) replaces the text brand. aria-label keeps the link readable for screen readers; priority loads it at once. */}
          <Link href="/" aria-label="Rahisisha Biashara home" className="flex items-center"><BrandLogo variant="lockup" height={30} priority /></Link>
          {/* On a computer the two links sit next to the brand. */}
          <nav aria-label="Marketplace" className="hidden items-center gap-5 md:flex">
            <NavLink href="/explore" here={pathname === '/explore'}>Explore products</NavLink>
            <NavLink href="/shops" here={pathname === '/shops'}>Explore shops</NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          {/* (Week 31 Day 5) On a computer the bag and Login sit here, left of the orange button. On a phone they move to row 2. */}
          <div className="hidden items-center gap-3 md:flex">{bagAndLogin}</div>
          <Link href="/sell" className="rounded-lg bg-brand-orange px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-orange-dark md:px-3.5 md:text-[13px]">Become a seller</Link>
        </div>
      </div>

      {/* ROW 2 (phones only, Week 31 Day 5): the two written links, the bag and Login, spread evenly. */}
      {/* justify-between spreads the four items (two links, bag, Login) with equal gaps from the left edge to the right edge. The nav uses "contents" so the two links and the bag and Login are all direct children of this one row. */}
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 pb-1.5 md:hidden">
        <nav aria-label="Marketplace" className="contents">
          <NavLink href="/explore" here={pathname === '/explore'}>Explore products</NavLink>
          <NavLink href="/shops" here={pathname === '/shops'}>Explore shops</NavLink>
        </nav>
        {bagAndLogin}
      </div>

      {/* COMPACT ROW: only after scrolling. Search + category chips. */}
      {scrolled && (
        <div className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-2">
            <SearchBar categories={categories} size="sm" />
            <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
              {categories.map((c) => (
                <Link key={c.slug} href={`/explore?category=${encodeURIComponent(c.slug)}`} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs text-brand-navy hover:border-brand-orange">
                  <i className={`ti ti-${categoryIcon(c.slug)}`} aria-hidden="true" />{c.name}
                </Link>
              ))}
              <Link href="/explore" className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs text-brand-navy hover:border-brand-orange">
                <i className="ti ti-layout-grid" aria-hidden="true" />See all
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
