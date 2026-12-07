/**
 * FILE: apps/web/src/components/owner/NavBadge.js   (Week 31 Day 1, the "Needs you today" page, web part)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/NavBadge.md : the guide for this file.
 *  - apps/web/src/lib/todayView.js : navBadge() builds the text this component draws.
 *  - apps/web/src/components/owner/Sidebar.js and MobileNav.js : the two menus that show it.
 *  - apps/web/tests/todayLayout.test.mjs : checks both menus use it and it stays state-free.
 *
 * WHY THIS FILE EXISTS: the Today item in the sidebar and in the phone menu both show a small count. One component, so
 *      the two menus can never look different.
 * WHY IMPORTANT: the badge is how the owner knows something needs her without opening the page.
 * DANGER: it draws only the text it is given. Do not fetch here (it sits in a menu on every page). Text null means draw nothing.
 * WHAT IT SOLVES: "9" on a small orange pill next to "Today".
 *
 * SYSTEM DESIGN: layer = component (presentational, no state). Flow: layout -> Sidebar/MobileNav -> [NavBadge]. In: text. Out: a span or nothing.
 * SYSTEM DESIGN PRINCIPLE: DRY; presentational component; accessibility (the visually hidden words say what the number means).
 * RULES: null or empty text draws nothing. The pill is orange on the dark menu; it stays readable on the lit (orange) item
 *      because it gets a white look there (light prop).
 * DECISIONS: a visually hidden " waiting" is added after the number so a screen reader says "9 waiting", not just "9".
 * WHERE USED: Sidebar.js, MobileNav.js. TRADEOFFS: none.
 *
 * HOW TO USE: <NavBadge text={badge} light={isActive} />
 * REUSE IN FUTURE PROJECTS: any menu that needs a count (unread messages in a salon app, overdue fees in a school app).
 *      Copy this file only; change the hidden word.
 * WHEN SOMETHING GOES WRONG: badge invisible on the active item -> pass light={true} there. Badge always shows 0 -> the page
 *      passed "0" instead of null; navBadge() returns null for zero.
 *
 * EXPLAINED PIECE BY PIECE: nothing to draw without text; otherwise a small rounded pill plus a hidden word.
 */

// NavBadge: the small count pill. light = the item is lit (orange), so the pill turns white to stay visible.
export default function NavBadge({ text, light = false }) {
  if (!text) return null;
  return (
    <span
      className={`ml-2 inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
        light ? 'bg-white text-brand-orange' : 'bg-brand-orange text-white'
      }`}
    >
      {text}
      {/* Said by screen readers only: "9 waiting". */}
      <span className="sr-only"> waiting</span>
    </span>
  );
}
