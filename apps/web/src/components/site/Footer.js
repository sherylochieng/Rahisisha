// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/components/site/Footer.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   The bottom of the public landing page: brand blurb, Product links, Account links and the small print.
//
// DANGER
//   If you add a page to the Navbar, add it here too, or visitors find it in one place and not the other.
//
// RULES
//   1. Server component: no state, no clicks. Do not add 'use client' for styling.
//   2. Public landing page only.
//
// WHERE USED
//   app/page.js (the landing page).
//
// HOW TO USE
//   import Footer from '../components/site/Footer';
// ═══════════════════════════════════════════════════════════
//
// UPDATE (Week 31 Day 5, Become a seller revamp)
//   The Product links come from the same SITE_NAV list as the top bar. The blurb no longer says grow with AI (not built yet). The old links Features, Services and About are noted in a comment.
// (Week 31 Day 5, your logo) RELATED FILES FOR THE LOGO
//   apps/web/src/components/shared/BrandLogo.js  .. draws your logo here (guide: apps/web/docs/src/components/shared/BrandLogo.md)
//   apps/web/src/lib/brandLogo.js  .. the logo file names and real sizes
//   apps/web/tests/brandLogoWiring.test.mjs  .. checks this file uses the shared logo and the old R circle is gone
import Link from 'next/link';
import { SITE_NAV } from '../../lib/sellContent';   // (Week 31 Day 5) the same menu links as the top bar
import BrandLogo from '../shared/BrandLogo';   // (Week 31 Day 5) your logo, drawn in one place
// No 'use client' needed — no interactivity, pure display
// This is a Server Component — renders on the server, faster

export default function Footer() {
  return (
    <footer className="bg-brand-navy text-white">

      {/* Main footer content */}
      <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-12">

        {/* Column 1 — Brand */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            {/* (Week 31 Day 5) Your bag on a small white tile (navy on navy would vanish). decorative: the name is written right beside it. */}
            <BrandLogo variant="tile" height={28} decorative />
            <span className="font-display font-bold">Rahisisha Biashara</span>
          </div>
          <p className="text-gray-400 text-sm leading-relaxed">
            Business management built for small businesses in Kenya.
            Your own business website, with orders, payments and profit tracked from your phone.
          </p>
        </div>

        {/* Column 2 — Product links */}
        <div>
          <h4 className="font-semibold text-sm mb-4 text-gray-300 uppercase tracking-wider">
            Product
          </h4>
          <ul className="space-y-3">
            {/* (Week 31 Day 5) from SITE_NAV; the old links were Features, Services and About. */}
            {SITE_NAV.map((l) => (<li key={l.href}><Link href={l.href} className="text-gray-400 hover:text-white text-sm transition-colors">{l.label}</Link></li>))}
          </ul>
        </div>

        {/* Column 3 — Account links */}
        <div>
          <h4 className="font-semibold text-sm mb-4 text-gray-300 uppercase tracking-wider">
            Account
          </h4>
          <ul className="space-y-3">
            <li>
              <Link href="/signup" className="text-gray-400 hover:text-white text-sm transition-colors">
                Create account
              </Link>
            </li>
            <li>
              <Link href="/login" className="text-gray-400 hover:text-white text-sm transition-colors">
                Log in
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10 px-6 py-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-4">
          <p className="text-gray-500 text-xs">
            2026 Rahisisha Biashara. Built in Kenya.
          </p>
          <p className="text-gray-500 text-xs">
            Simplifying business, one owner at a time.
          </p>
        </div>
      </div>
    </footer>
  );
}