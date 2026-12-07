/**
 * FILE: apps/web/src/components/owner/NavIcon.js   (Week 31 Day 2, Sidebar: the small icon beside each group heading)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/NavIcon.md : the guide for this file.
 *  - apps/web/src/lib/navGroups.js : names the icon for each group.
 *  - apps/web/src/components/owner/Sidebar.js : draws it beside the headings and the setup button.
 *  - apps/web/tests/navLayout.test.mjs : checks every named icon exists.
 *
 * WHY THIS FILE EXISTS: icons without adding a library. Each icon is a few strokes in a 24 by 24 box that takes the text colour.
 * WHY IMPORTANT: the icons are decoration only; the heading words carry the meaning, so a missing icon never hides a menu.
 * DANGER: keep the icon names in sync with navGroups.js (a test checks it). Never use an icon as the only label.
 * WHAT IT SOLVES: a sun beside "Your day", a bag beside "Sell to customers", and so on.
 * SYSTEM DESIGN: layer = component (server, no state). Flow: Sidebar -> [NavIcon name] -> inline svg. SYSTEM DESIGN PRINCIPLE: no dependency for six small shapes; decoration hidden from screen readers.
 * RULES: 1) aria-hidden="true" always. 2) strokes use currentColor so the heading colour applies. 3) an unknown name draws the "dots" icon.
 * HOW TO USE: <NavIcon name="sun" />
 * REUSE IN FUTURE PROJECTS: any small app that needs a handful of icons: add a path string to ICONS.
 * WHEN SOMETHING GOES WRONG: an icon looks like three dots -> the name is not in ICONS.
 */

// WHAT THIS IS: the stroke paths (24 by 24 box). Each value is the inside of an <svg>.
export const ICONS = {
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  bag: <><path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  box: <><path d="M3 7l9-4 9 4-9 4-9-4z" /><path d="M3 7v10l9 4 9-4V7" /><path d="M12 11v10" /></>,
  cash: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>,
  trend: <><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  store: <><path d="M4 9l1-5h14l1 5" /><path d="M4 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 4 0" /><path d="M5 12v8h14v-8" /></>,
  rocket: <><path d="M12 3c4 1 6 5 6 9l-3 3H9l-3-3c0-4 2-8 6-9z" /><circle cx="12" cy="10" r="1.5" /><path d="M9 18l-2 3M15 18l2 3" /></>,
  dots: <><circle cx="6" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="18" cy="12" r="1.5" /></>,
};

export default function NavIcon({ name, className = 'h-[17px] w-[17px]' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {ICONS[name] ?? ICONS.dots}
    </svg>
  );
}
