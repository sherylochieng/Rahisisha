/**
 * FILE: apps/web/src/components/shared/FilterPills.js   (Week 30 Day 5, shared UI kit v1 + Batch C1c web)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/FilterPills.md : the guide for this file.
 *  - apps/web/src/app/print/poster/page.js : (Week 31 Day 5) uses it for the poster size pills and the join band pills.
 *  - apps/web/src/lib/theme.js : the recipes (THEME) this component is built from.
 *  - apps/web/docs/src/lib/theme.md : the guide for those recipes.
 *  - apps/web/src/app/(authed)/stock/page.js : the four pills on the Stock page.
 *  - apps/web/src/lib/stockView.js : STOCK_PILLS and pillText make the labels.
 *
 * WHY THIS FILE EXISTS: the row of round filter pills (All, Running low, Sold out...) appears on Orders and Stock and
 *      will on Products. One component, one look: the lit pill is light orange with an orange outline.
 *
 * WHY IMPORTANT: the lit pill is how you know which filter you are on; it must read the same on every page.
 *
 * DANGER: pills are links, so each item needs a real href that keeps the search, category and sort. A wrong href loses
 *      the owner's place.
 *
 * WHAT IT SOLVES: "The pills on Stock are not the same as Orders." Now both use THEME.pill, pillOn and pillOff.
 *
 * SYSTEM DESIGN: layer = component (shared, presentational). Flow: page builds items with hrefs -> [FilterPills] ->
 *      Links. In: label (for screen readers), items [{ key, label, href }], current key. Out: a <nav>. No state;
 *      changing a pill is a normal page navigation.
 *
 * SYSTEM DESIGN PRINCIPLE: DRY; the URL is the state (shareable, back button works); presentational component.
 *
 * RULES: the pill whose key equals `current` is lit and has aria-current="page". The row scrolls sideways on a small
 *      phone instead of wrapping.
 *
 * DECISIONS: links, not buttons, so the filter is in the address bar and the back button works.
 *
 * WHERE USED: the Stock page; Orders and Products can adopt it.
 *
 * TRADEOFFS: each click reloads the list from the server (that is what keeps numbers true).
 *
 * HOW TO USE: <FilterPills label="Filter the stock" items={[{ key: "all", label: "All 24", href: "/stock" }]}
 *      current="all" />
 *
 * REUSE IN FUTURE PROJECTS: 1) A school fee tracker: use it for the fees list the same way, changing only the words you
 *      pass in. 2) A salon booking app: same on the Bookings page. Rahisisha-specific: the brand colours (set in
 *      tailwind.config.js and theme.js). General: all of the structure. Copy checklist: this file, theme.js,
 *      tailwind.config.js brand colours.
 *
 * WHEN SOMETHING GOES WRONG: two pills lit -> two items share a key. A pill does nothing -> its href is empty.
 *
 * EXPLAINED PIECE BY PIECE: one nav, one Link per item, lit or resting look picked from `current`.
 */

import Link from 'next/link';
import { THEME } from '../../lib/theme';

// FilterPills: a row of round filter links. The lit one is light orange with an orange outline.
// Real life: "All 24 | Running low 3 | Sold out 1 | Not counted 2".
export default function FilterPills({ label, items, current }) {
  // (6 Dec, phone fix) the two [scrollbar...] classes hide the thick grey bar that showed under the pills on a phone; the row
  // still scrolls sideways with a finger swipe.
  return (
    <nav aria-label={label} className="flex gap-2 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.map((item) => {
        const on = item.key === current;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={on ? 'page' : undefined}
            className={`${THEME.pill} ${on ? THEME.pillOn : THEME.pillOff}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
