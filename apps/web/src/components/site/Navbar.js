// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/components/site/Navbar.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   The top bar of the public landing page: logo, Features / Services / About links, Log in and "Get started free". On a phone it folds into a hamburger menu.
//
// DANGER
//   It is a client file because the hamburger needs state (open / closed). Keep it the only interactive part of the landing page.
//
// RULES
//   1. Only for the public landing page. Owners use components/owner/Sidebar, admins use components/admin/AdminShell.
//   2. Links to sections use /#features style so they also work from other pages.
//
// WHERE USED
//   app/page.js (the landing page).
//
// HOW TO USE
//   import Navbar from '../components/site/Navbar';
// ═══════════════════════════════════════════════════════════
'use client';
// 'use client' — needed because we use useState for the mobile menu toggle
// If we didn't have the mobile menu, this could be a Server Component
//
// UPDATE (Week 31 Day 5, Become a seller revamp)
//   The top links now come from SITE_NAV (apps/web/src/lib/sellContent.js): Features, How it works, Plans, FAQ, Contact. The old links Features, Services and About are noted in a comment. The phone menu is taller so all links fit. Nothing else was removed.
//
// UPDATE (Week 31 Day 5, calmer story, no hover shadows, white and grey)
//   The Start button no longer gets a shadow on hover (it still lifts and darkens).
//
// UPDATE (Week 31 Day 5, one set of words)
//   The buttons now read Sign in and Start free (desktop and phone menu), the same words as the hero, the strips and the phone bottom bar. Links and styling are unchanged.

// (Week 31 Day 5, your logo) RELATED FILES FOR THE LOGO
//   apps/web/src/components/shared/BrandLogo.js  .. draws your logo here (guide: apps/web/docs/src/components/shared/BrandLogo.md)
//   apps/web/src/lib/brandLogo.js  .. the logo file names and real sizes
//   apps/web/tests/brandLogoWiring.test.mjs  .. checks this file uses the shared logo and the old R circle is gone
import { useState } from 'react';
import Link from 'next/link';
import { SITE_NAV } from '../../lib/sellContent';   // (Week 31 Day 5) one list of menu links, shared with the footer
import BrandLogo from '../shared/BrandLogo';   // (Week 31 Day 5) your logo, drawn in one place

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  // menuOpen — tracks whether the mobile hamburger menu is open or closed
  // false = closed (default), true = open

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-100 backdrop-blur-sm">
      {/* sticky top-0 — stays at the top of the screen as user scrolls */}
      {/* z-50 — sits above all other content */}
      {/* backdrop-blur-sm — subtle glass effect if background shows through */}

      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          {/* (Week 31 Day 5) Your logo (bag and name) replaces the orange R circle and the written name. group-hover:scale-105 keeps the small hover pop. */}
          <BrandLogo variant="lockup" height={38} priority className="transition-transform group-hover:scale-105" />
          {/* font-display — uses Plus Jakarta Sans from our theme */}
        </Link>

        {/* Desktop nav links — hidden on mobile */}
        {/* (Week 31 Day 5) the links now come from SITE_NAV (apps/web/src/lib/sellContent.js). The old hard-coded links were Features (#features), Services (#services) and About (#about). */}
        <div className="hidden md:flex items-center gap-8">
          {SITE_NAV.map((l) => (<Link key={l.href} href={l.href} className="text-sm text-gray-500 hover:text-brand-navy transition-colors font-medium">{l.label}</Link>))}
        </div>

        {/* Desktop CTA buttons — hidden on mobile */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/login"
            className="text-sm text-gray-600 hover:text-brand-navy font-medium transition-colors px-4 py-2"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="text-sm bg-brand-orange hover:bg-brand-orange-dark text-white font-semibold rounded-lg px-5 py-2.5 transition-all hover:-translate-y-0.5"
          >
            {/* hover:-translate-y-0.5 — button lifts slightly on hover */}
            {/* hover:shadow-lg — shadow appears on hover for depth */}
            Start free
          </Link>
        </div>

        {/* Mobile hamburger button — visible only on mobile */}
        <button
          className="md:hidden flex flex-col gap-1.5 p-2"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
          // aria-label — accessibility: screen readers announce this button correctly
        >
          <span className={`block w-5 h-0.5 bg-brand-navy transition-all duration-300 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`block w-5 h-0.5 bg-brand-navy transition-all duration-300 ${menuOpen ? 'opacity-0' : ''}`} />
          <span className={`block w-5 h-0.5 bg-brand-navy transition-all duration-300 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
          {/* Three spans form the hamburger icon */}
          {/* When menuOpen=true they animate into an X */}
        </button>
      </div>

      {/* Mobile menu — slides down when hamburger is clicked */}
      <div className={`md:hidden transition-all duration-300 overflow-hidden ${menuOpen ? 'max-h-[28rem] opacity-100' : 'max-h-0 opacity-0'}`}>
        {/* max-h animation — smooth slide open/close without JS height calculations */}
        <div className="px-6 pb-6 flex flex-col gap-4 border-t border-gray-100 pt-4">
          {SITE_NAV.map((l) => (<Link key={l.href} href={l.href} className="text-sm text-gray-600 hover:text-brand-navy font-medium" onClick={() => setMenuOpen(false)}>{l.label}</Link>))}
          <Link href="/login" className="text-sm text-gray-600 hover:text-brand-navy font-medium" onClick={() => setMenuOpen(false)}>
            Sign in
          </Link>
          <Link
            href="/signup"
            className="text-sm bg-brand-orange text-white font-semibold rounded-lg px-5 py-2.5 text-center transition-colors hover:bg-brand-orange-dark"
            onClick={() => setMenuOpen(false)}
          >
            Start free
          </Link>
        </div>
      </div>
    </nav>
  );
}
