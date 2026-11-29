// =============================================================================
// FILE: apps/web/src/hooks/useScrolledPast.js   (Week 30 Day 3, Products page, step 2c)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useScrolledPast.md  (its guide)
//   apps/web/src/components/shared/BackToTopButton.js  (uses it)
//   apps/web/src/app/(authed)/layout.js  (places the button on every owner page)
//
// WHY THIS FILE EXISTS
//   A long list needs a way back to the top. This hook answers one question: has the page been scrolled down more than a given distance? The Back to top button uses it to appear only when it is useful.
//
// WHY IMPORTANT
//   Without it the button would show on every page, even short ones, or would need its own scroll code that other screens would copy.
//
// DANGER
//   1. window does not exist on the server: the first value must be false and the check must run only in the browser (inside the effect), or the server and browser draw different pages.
//   2. The listener must be removed when the component goes away, or it keeps running on a page that is gone.
//   3. It must be passive so it never slows scrolling on a cheap phone.
//
// WHAT IT SOLVES
//   Real life: you scroll through 40 products; after about two screens the Top button appears.
//
// SYSTEM DESIGN
//   Layer: hook (browser state). Flow: scroll event -> useScrolledPast -> BackToTopButton. In: a distance in pixels. Out: true or false. Must never: scroll the page itself (the component does). Scale: one light listener per page.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns (measuring is apart from drawing); safe defaults for server drawing.
//
// RULES
//   1. 'use client'. 2. Start false. 3. Check once on load, then on every scroll. 4. Clean up.
//
// WHY IT IS USED
//   BackToTopButton (in the owner area layout, so every owner page gets it).
//
// PRACTICAL EXAMPLE
//   const past = useScrolledPast(600); if (!past) return null;
//
// DECISIONS
//   - Window scroll, not a scrolling box: the owner pages scroll the whole page.
//   - Plain true/false, not the exact position: fewer redraws.
//
// WHERE USED
//   components/shared/BackToTopButton.js.
//
// TRADEOFFS
//   + Tiny and reusable. - Redraws only when crossing the line (the state only changes then).
//
// HOW TO USE
//     const far = useScrolledPast(300);   // true after 300 px
//     {far && <button>Up</button>}
//
// REUSE IN FUTURE PROJECTS
//   (a) A long order history: show "Jump to latest". (b) A school results page: show "Back to class list". Copy the file unchanged.
//
// WHEN SOMETHING GOES WRONG
//   - Button never appears: the page does not scroll the window (a fixed-height box scrolls instead); pass that box instead.
//   - Console warning about hydration: the first value was not false.
//   - Button stuck visible: the listener was not removed or the distance is 0.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   past (state)   = ARE WE FAR DOWN?
//   check          = LOOK AT THE POSITION.
//   addEventListener / cleanup = START LISTENING, STOP LISTENING.
// =============================================================================


'use client';

import { useEffect, useState } from 'react';

// useScrolledPast(px): true once the page has been scrolled down more than `px` pixels.
//   px  how far down counts as "far" (default 600, about two thirds of a phone screen).
//   Returns a plain true / false.
// Real life: the lift only shows the "back to ground floor" button once you are above the first floor.
export function useScrolledPast(px = 600) {
  // false on the server and on the first browser drawing, so both draw the same page.
  const [past, setPast] = useState(false);

  useEffect(() => {
    // Look at the page position and remember the answer.
    const check = () => setPast(window.scrollY > px);
    // Check once now (the page may already be scrolled, for example after a refresh).
    check();
    // { passive: true } tells the browser we never block scrolling, so it stays smooth.
    window.addEventListener('scroll', check, { passive: true });
    // Cleanup: stop listening when the component goes away.
    return () => window.removeEventListener('scroll', check);
  }, [px]);

  return past;
}
