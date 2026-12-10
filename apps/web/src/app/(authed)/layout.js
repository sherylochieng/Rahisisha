// =============================================================================
// (authed)/layout.js — the room every private page lives in
// =============================================================================
//
// WHY THIS FILE EXISTS:
// - Every page inside the (authed) folder is private. This layout runs the
//   login check once and draws the frame (sidebar + header) around them
//
// WHY IMPORTANT:
// - It is the front door of the whole dashboard. Without it, private pages
//   would be public or each page would need its own check
//
// DANGER (if this file does not exist):
// - /dashboard would show to logged-out visitors, with no menu
//
// WHAT IT SOLVES:
// - Logged out -> redirected to /login (done by requireSession)
// - Logged in  -> sidebar + header + the page
//
// SYSTEM DESIGN PRINCIPLE: Protect the folder, not each page
// - One layout guards a whole group of pages. New private pages only need to be
//   placed in this folder
//
// RULES:
// - Always call requireSession() first, before drawing anything
// - This is a Server Component (no 'use client'): it runs on the server, so
//   the cookie is read safely and private data never reaches a logged-out browser
// - Pages must STILL load their data through the API. The layout is not the only
//   lock (see the caution below)
//
// CAUTION:
// - Next.js does not re-run a layout on every click between its pages. The API
//   checking the cookie on every data request is the second lock
//
// PRACTICAL EXAMPLES:
// - /dashboard (logged in)  -> sidebar, "Welcome, jane kamau", the page
// - /dashboard (logged out) -> redirected to /login
//
// WHERE YOU WILL USE THIS IN FUTURE PROJECTS:
// - Every app with a private area: an (authed) or (app) route group with a
//   layout that checks the session
//
// TRADEOFFS:
// + One place for the frame and the check
// - One extra API call per full page load (/me)
//
// HOW TO USE:
// - Put private pages in apps/web/src/app/(authed)/<page>/page.js
//
// UPDATE (Week 30 Day 5, products page revamp, batch A): the wrapper round the Sidebar got "bg-brand-navy".
//   The Sidebar is sticky now (one screen tall, stays in view), so this wrapper, which is as tall as the whole page, paints
//   the navy behind it. Nothing else changed.
//
// UPDATE (Week 31 Day 5, owner menu, Settings and page intros)
//   The phone top menu (MobileNav) is replaced by MobileBottomBar (apps/web/src/components/owner/MobileBottomBar.js); the old line is kept as a comment. PageIntro (apps/web/src/components/owner/PageIntro.js) renders once at the top of main, a spacer keeps content above the bar, and the back-to-top button sits higher on phones. Nothing else was removed.
//
// UPDATE (Week 31 Day 5, start every page at the top)
//   Renders <ScrollToTop /> (apps/web/src/components/shared/ScrollToTop.js) once at the top of main, so tapping from page to page always starts at the top; Back and Forward keep your place. Nothing was removed.
// =============================================================================

// requireSession: the bouncer. Returns { user, tenant } or redirects to /login
import { requireSession } from '../../lib/session';

// Sidebar: the menu on the left
import Sidebar from '../../components/owner/Sidebar';

// Week 29 Day 4: the phone-sized menu (the Sidebar is hidden below md)
// import MobileNav from '../../components/owner/MobileNav';   // (Week 31 Day 5) the old top chip row: replaced by the bottom bar below. The file is kept, just not drawn.
import MobileBottomBar from '../../components/owner/MobileBottomBar';   // (Week 31 Day 5) the phone bottom bar and its More sheet
import PageIntro from '../../components/owner/PageIntro';   // (Week 31 Day 5) the small "What is this page?" card at the top of each page

// (Week 30 Day 3, Products page step 2c) the Top button that appears after scrolling down
import BackToTopButton from '../../components/shared/BackToTopButton';
import ScrollToTop from '../../components/shared/ScrollToTop';   // (Week 31 Day 5) every page change starts at the top
// (Week 31 Day 1) the count on the Today menu item: one small API call per page, caught so a failure only hides the badge.
import { serverGet } from '../../lib/serverApi';
import { TODAY_API_PATH, navBadge } from '../../lib/todayView';
// (Week 31 Day 2, Setup checklist) the thin "Finish setting up your shop" line. A failed request only hides the line.
import SetupLine from '../../components/owner/SetupLine';
import { SETUP_API_PATH, setupLineView, setupNavView } from '../../lib/setupView';

// children = whichever page the visitor asked for (for example the dashboard)
export default async function AuthedLayout({ children }) {

  // STEP 1: the bouncer. If the visitor is not logged in, this line redirects
  // and the code below never runs
  const { user, tenant } = await requireSession();
  // (Week 31 Day 1) If this request fails the menu simply shows no badge; the page the owner asked for still opens.
  const todayBadge = navBadge((await serverGet(TODAY_API_PATH).catch(() => null))?.counts);

  // (Week 31 Day 2) null when the setup is complete or the request fails: the line is simply not drawn.
  const setupData = await serverGet(SETUP_API_PATH).catch(() => null);
  const setupLine = setupLineView(setupData);
  // (Week 31 Day 2, Sidebar groups) the same data feeds the small "Set up my shop" button in both menus.
  const setupNav = setupNavView(setupData);

  // STEP 2: draw the room
  return (
    <div className="flex min-h-screen bg-gray-50">

      {/* LEFT: the sidebar. Hidden on small screens (no mobile menu yet) */}
      {/* Week 29 Day 4: phones now get MobileNav instead (see the RIGHT column) */}
      {/* (Week 30 Day 3, Batch 4a-3) md:flex, not md:block. This wrapper is stretched to
          the full height of the page by the row above; as a flex box it passes that
          height on to the Sidebar, so the blue runs all the way down, even on a long
          page. With md:block the Sidebar stopped after one screen height and looked
          like it was floating. Real life: a shelf that is as tall as the whole wall. */}
      {/* (Week 30 Day 5, batch A) bg-brand-navy lives HERE now. The Sidebar inside is sticky (it stays in view while you
          scroll), so it is only one screen tall; this wrapper is as tall as the whole page and paints the navy behind it.
          Real life: the wall is painted navy top to bottom, and the menu sign stays at eye level as you walk past. */}
      <div className="hidden md:flex bg-brand-navy">
        <Sidebar shopName={tenant.name} todayBadge={todayBadge} setupNav={setupNav} />
      </div>

      {/* RIGHT: header on top, the page below */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* min-w-0 — lets long content shrink instead of pushing the layout wide */}

        {/* Phones only: the menu bar (Sidebar is hidden on small screens) */}
        {/* (Week 31 Day 5) the old top chip row is replaced by the bottom bar (drawn at the end of this layout)
        <MobileNav todayBadge={todayBadge} setupNav={setupNav} /> */}

        {/* Header: who is logged in */}
        <header className="bg-white border-b border-gray-100 px-4 sm:px-8 py-4 flex items-center justify-between gap-2">
          <p className="text-sm text-gray-500">
            Welcome, <span className="font-semibold text-brand-navy">{user.name}</span>
          </p>
          <p className="text-sm text-gray-400">{tenant.name}</p>
        </header>

        {/* (Week 31 Day 2) the thin setup reminder; it hides itself on Overview and the setup pages */}
        <SetupLine line={setupLine} />

        {/* The page the visitor asked for */}
        <main className="flex-1 p-4 sm:p-8">
          {/* (Week 31 Day 5) invisible: makes every page change start at the top (apps/web/src/hooks/useScrollToTopOnPage.js) */}
          <ScrollToTop />
          {/* (Week 31 Day 5) the intro card: what this page is and how it helps. It finds its own text from the page address. */}
          <PageIntro />
          {children}
        </main>
        {/* (Week 31 Day 5) a spacer as tall as the phone bottom bar, so the last card is never hidden behind it. Phones only. */}
        <div className="h-20 md:hidden" aria-hidden="true" />
      </div>

      {/* (2c) A small Top button, fixed at the bottom right. It shows only after scrolling far down, so every
          owner page with a long list gets a way back up. */}
      {/* (Week 31 Day 5) bottomClass lifts the button above the phone bottom bar; on desktop it keeps its old place. */}
      <BackToTopButton bottomClass="bottom-20 md:bottom-5" />
      {/* (Week 31 Day 5) the phone bottom bar (hidden on desktop by its own md:hidden) */}
      <MobileBottomBar todayBadge={todayBadge} setupNav={setupNav} />
    </div>
  );
}
// =============================================================================
// ADDED IN PRODUCTS PAGE STEP 2c (Week 30 Day 3)
// =============================================================================
// <BackToTopButton /> : one line, placed once here so EVERY owner page gets a way back to the top. Nothing removed.
// RELATED FILES (added): apps/web/src/components/shared/BackToTopButton.js, apps/web/src/hooks/useScrolledPast.js
// =============================================================================
// =============================================================================
// ADDED IN WEEK 31 DAY 2 (Setup checklist): <SetupLine /> under the header, fed by GET /setup (caught, so a failure only hides it). Nothing removed.
// RELATED FILES (added): apps/web/src/components/owner/SetupLine.js, apps/web/src/lib/setupView.js
// =============================================================================
