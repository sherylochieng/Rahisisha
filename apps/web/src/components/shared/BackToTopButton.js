// =============================================================================
// FILE: apps/web/src/components/shared/BackToTopButton.js   (Week 30 Day 3, Products page, step 2c)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shared/BackToTopButton.md  (its guide)
//   apps/web/src/hooks/useScrolledPast.js  (tells it when to appear)
//   apps/web/src/app/(authed)/layout.js  (places it)
//
// WHY THIS FILE EXISTS
//   A small navy button at the bottom right that glides the page back to the top. It shows only after you have scrolled down a long way.
//
// WHY IMPORTANT
//   With many products the list is long. Without this you scroll back with your thumb every time.
//
// DANGER
//   1. It must not cover content on a short page: draw nothing until the visitor is far down.
//   2. Respect people who asked their phone for less motion (prefers-reduced-motion): jump instead of gliding.
//   3. z-40 keeps it above the cards but below dialogs.
//
// WHAT IT SOLVES
//   Real life: you restocked the 30th product; one tap on Top and you are at the shop link and the filters again.
//
// SYSTEM DESIGN
//   Layer: shared component. Flow: (authed)/layout.js -> BackToTopButton -> useScrolledPast + window.scrollTo. In: after (pixels). Out: a fixed button or nothing. Must never: change the address or fetch data.
//
// SYSTEM DESIGN PRINCIPLE
//   DRY: one button for every owner page, placed once in the layout. Accessibility: a real button with a label.
//
// RULES
//   1. Navy, same family as the Update stock button. 2. Bottom right, 20 px from the edges. 3. Label "Back to top" for screen readers.
//
// WHY IT IS USED
//   Placed once in app/(authed)/layout.js.
//
// PRACTICAL EXAMPLE
//   <BackToTopButton />   or   <BackToTopButton after={300} />
//
// DECISIONS
//   - Put in the layout, not the Products page, so Orders and the marketplace pages get it free.
//   - Text "Top" with an arrow: clear without being large.
//
// WHERE USED
//   app/(authed)/layout.js.
//
// TRADEOFFS
//   + One line gives every page a way up. - Fixed buttons can cover the last line on a tiny phone (it only appears after scrolling).
//
// HOW TO USE
//     import BackToTopButton from '../../components/shared/BackToTopButton';
//     <BackToTopButton />
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon app staff schedule. (b) A school fees list. Copy the button and the hook, change the colours.
//
// WHEN SOMETHING GOES WRONG
//   - No button on a long page: see useScrolledPast guide (the window may not be the scrolling element).
//   - Button jumps instead of gliding: the phone has reduce-motion switched on (intended).
//   - Button hides behind something: raise its z-index.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   show (hook)   = FAR DOWN YET?
//   goTop         = GLIDE TO THE TOP (or jump, if reduced motion).
//   fixed button  = ALWAYS AT THE BOTTOM RIGHT OF THE SCREEN.
// =============================================================================


'use client';

import { useScrolledPast } from '../../hooks/useScrolledPast';

// BackToTopButton: a small round-cornered button at the bottom right that glides the page back to the top.
// It appears only after the visitor has scrolled down a long way, so a short page never shows it.
//   after  how many pixels of scrolling before it appears (default 600)
export default function BackToTopButton({ after = 600, bottomClass = 'bottom-5' }) {
  const show = useScrolledPast(after);

  // Not far enough down yet: draw nothing.
  if (!show) return null;

  // Go to the top. Smooth gliding, unless the visitor asked their phone for less motion.
  function goTop() {
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  }

  return (
    <button
      type="button"
      onClick={goTop}
      aria-label="Back to top"
      className={`fixed ${bottomClass} right-5 z-40 inline-flex h-10 items-center gap-1.5 rounded-lg border border-brand-navy bg-brand-navy px-3 text-sm font-semibold text-white shadow-lg hover:bg-brand-navy-light`}
    >
      {/* A small up arrow. aria-hidden because the button already has a label. */}
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
      Top
    </button>
  );
}
