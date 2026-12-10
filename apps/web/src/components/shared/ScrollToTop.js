// =============================================================================
// FILE: apps/web/src/components/shared/ScrollToTop.js   (Week 31 Day 5, start every page at the top)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shared/ScrollToTop.md  .. the guide for this file
//   apps/web/src/hooks/useScrollToTopOnPage.js  .. does the work
//   apps/web/src/app/(authed)/layout.js  .. renders this once
//   apps/web/tests/scrollOnNavigate.test.mjs  .. checks the wiring
//
// WHY THIS FILE EXISTS
//   An invisible piece that lets the layout (a server file) switch on the scroll hook.
//
// WHY IMPORTANT
//   Without it in the layout, the hook never runs.
//
// DANGER
//   Rendering it twice would scroll twice (harmless but wasteful); it draws nothing.
//
// WHAT IT SOLVES
//   Real life: every owner page now opens at the top.
//
// SYSTEM DESIGN
//   Layer: component (client). Flow: layout -> [ScrollToTop] -> hook. In: nothing. Out: nothing on screen.
//
// SYSTEM DESIGN PRINCIPLE
//   One placement, whole app (DRY).
//
// RULES
//   - Renders null.
//   - Placed once in the owner layout.
//
// WHY IT IS USED
//   Server layouts cannot call hooks.
//
// PRACTICAL EXAMPLE
//   <ScrollToTop />
//
// DECISIONS
//   Shared folder, so the shop pages can use it later.
//
// WHERE USED
//   (authed)/layout.js.
//
// TRADEOFFS
//   None worth noting.
//
// HOW TO USE
//   Render <ScrollToTop /> once in a layout.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: add to its layout.
//   2. School fee tracker: same.
//   Copy checklist: component + hook + lib. No extra packages. Rahisisha-specific: where it is placed. General: the whole idea.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: still lands mid-page. Cause: the line is missing in the layout.
//
// EXPLAINED PIECE BY PIECE
//   It calls the hook and returns null.
// =============================================================================
'use client';

import { useScrollToTopOnPage } from '../../hooks/useScrollToTopOnPage';

// ScrollToTop() -> draws nothing; makes every page change start at the top.
export default function ScrollToTop() {
  useScrollToTopOnPage();
  return null;
}
