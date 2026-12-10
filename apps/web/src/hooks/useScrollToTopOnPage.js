// =============================================================================
// FILE: apps/web/src/hooks/useScrollToTopOnPage.js   (Week 31 Day 5, jump to the top after a page change)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useScrollToTopOnPage.md  .. the guide for this file
//   apps/web/src/lib/scrollOnNavigate.js  .. the rule
//   apps/web/src/components/shared/ScrollToTop.js  .. the component that uses this hook
//   apps/web/tests/scrollOnNavigate.test.mjs  .. tests the rule and the wiring
//
// WHY THIS FILE EXISTS
//   Watches for page changes and jumps to the top when the rule says so.
//
// WHY IMPORTANT
//   It is the part that actually fixes landing mid-page.
//
// DANGER
//   It must not scroll on Back or Forward, and it must not run on the very first load. Scrolling is guarded so it cannot crash.
//
// WHAT IT SOLVES
//   Real life: tapping Orders from a long Products page starts Orders at the top.
//
// SYSTEM DESIGN
//   Layer: hook (client).
//   Flow: usePathname changes -> [hook] -> shouldScrollToTop -> window.scrollTo(0, 0).
//   In: nothing. Out: nothing. A popstate listener remembers Back and Forward moves.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin shell over a pure rule.
//
// RULES
//   - Remember the last path in a ref.
//   - A popstate event marks the next change as a history move.
//   - Scroll instantly (no smooth animation) so the page does not slide.
//
// WHY IT IS USED
//   Placed once, through ScrollToTop in the layout.
//
// PRACTICAL EXAMPLE
//   useScrollToTopOnPage();
//
// DECISIONS
//   A hook plus an empty component, so the layout (a server file) can include it.
//
// WHERE USED
//   ScrollToTop.js.
//
// TRADEOFFS
//   Instant jump rather than smooth, which feels faster on cheap phones.
//
// HOW TO USE
//   Call useScrollToTopOnPage() in a client component rendered once in the layout.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: same hook in the staff layout.
//   2. School fee tracker: same.
//   Copy checklist: hook + lib + ScrollToTop. No extra packages. Rahisisha-specific: where it is placed. General: the whole idea.
//
// WHEN SOMETHING GOES WRONG
//   See the lib guide.
//
// EXPLAINED PIECE BY PIECE
//   A ref keeps the last path, a flag says Back or Forward, and an effect runs after each path change.
// =============================================================================
'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

import { shouldScrollToTop } from '../lib/scrollOnNavigate';

// useScrollToTopOnPage() -> nothing. Jumps to the top after a page change, when the rule says so.
export function useScrollToTopOnPage() {
  const pathname = usePathname();
  // The page we were on before this change (null on the first load).
  const last = useRef(null);
  // True when the change came from the Back or Forward button.
  const historyMove = useRef(false);

  // The browser fires popstate for Back and Forward, never for a normal link tap.
  useEffect(() => {
    const mark = () => { historyMove.current = true; };
    window.addEventListener('popstate', mark);
    return () => window.removeEventListener('popstate', mark);
  }, []);

  // After every page change, ask the rule.
  useEffect(() => {
    if (shouldScrollToTop(last.current, pathname, historyMove.current)) {
      try {
        // Instant, not smooth: no sliding, and it is quick on cheap phones.
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      } catch {
        // Very old browsers: nothing to do.
      }
    }
    historyMove.current = false;
    last.current = pathname;
  }, [pathname]);
}

export default useScrollToTopOnPage;
