/**
 * FILE: apps/web/src/components/shared/StatTile.js   (Week 30 Day 5, shared UI kit v1 + Batch C1c web)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/StatTile.md : the guide for this file.
 *  - apps/web/src/lib/theme.js : the recipes (THEME) this component is built from.
 *  - apps/web/docs/src/lib/theme.md : the guide for those recipes.
 *  - apps/web/src/app/(authed)/stock/page.js : the four tiles on the Stock page.
 *  - apps/web/src/components/owner/StatCard.js : the older tile still used by Overview and Sales; it moves to this one in its own batch.
 *
 * WHY THIS FILE EXISTS: the Orders page shows number tiles with a small grey name and a big orange number; the tile you
 *      tap turns light orange. This is that tile for any page.
 *
 * WHY IMPORTANT: numbers at a glance are the point of a dashboard; one tile keeps them the same size and colour
 *      everywhere.
 *
 * DANGER: StatCard (the older tile) is still used by Overview and Sales on purpose. Do not delete it until those pages
 *      move across, each with its own mockup.
 *
 * WHAT IT SOLVES: "The number tiles do not look like Orders." Now: 12px grey name, 24px bold orange number, orange
 *      outline when it is the lit filter.
 *
 * SYSTEM DESIGN: layer = component (shared, presentational). Flow: page -> [StatTile] -> THEME.statTile/statNumber. In:
 *      label, value, active, href. Out: a link (or a div when there is no href). No state.
 *
 * SYSTEM DESIGN PRINCIPLE: DRY; presentational component; accessible link (aria-current when lit).
 *
 * RULES: value may be a number or text; a missing value shows a dash. active = lit. With href the whole tile is a link.
 *
 * DECISIONS: a new file instead of editing StatCard, because StatCard serves other pages that you did not ask to change
 *      today.
 *
 * WHERE USED: the Stock page.
 *
 * TRADEOFFS: two tile components exist for a while; the old one is removed when the last page moves.
 *
 * HOW TO USE: <StatTile label="Running low" value={3} active={filter === "low"} href="/stock?filter=low" />
 *
 * REUSE IN FUTURE PROJECTS: 1) A school fee tracker: use it for the fees list the same way, changing only the words you
 *      pass in. 2) A salon booking app: same on the Bookings page. Rahisisha-specific: the brand colours (set in
 *      tailwind.config.js and theme.js). General: all of the structure. Copy checklist: this file, theme.js,
 *      tailwind.config.js brand colours.
 *
 * WHEN SOMETHING GOES WRONG: the number is not orange -> the page still uses StatCard. A tile does not light up -> the
 *      page passes active={false}.
 *
 * EXPLAINED PIECE BY PIECE: build the tile content, choose the lit or resting look, return a Link or a div.
 */

import Link from 'next/link';
import { THEME } from '../../lib/theme';

// StatTile: a small grey name over a big orange number.
// Real life: "Running low" over "3". Tap it and the list shows only the low items.
export default function StatTile({ label, value, active = false, href = null }) {
  // Show a dash when there is no number yet (never "undefined").
  const shown = value === null || value === undefined ? '-' : value;
  const inside = (
    <>
      <p className={THEME.statLabel}>{label}</p>
      <p className={`mt-1 ${THEME.statNumber}`}>{shown}</p>
    </>
  );
  // Lit look when it is the active filter, resting look otherwise.
  const box = `${THEME.statTile} ${active ? THEME.statTileOn : THEME.statTileOff}`;
  return href ? (
    <Link href={href} aria-current={active ? 'page' : undefined} className={box}>{inside}</Link>
  ) : (
    <div className={box}>{inside}</div>
  );
}
