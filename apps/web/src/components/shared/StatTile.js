/**
 * FILE: apps/web/src/components/shared/StatTile.js   (Week 30 Day 5, shared UI kit v1 + Batch C1c web)
 * ALSO (Week 31 Day 4): new tone 'dashed' (a dashed outline for "not set up yet") uses THEME.statTileDashed; first user is apps/web/src/components/owner/payments/PaymentsCards.js.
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
 * (Week 31 Day 1, Overview) ADDED, nothing removed: the tile now also takes hint (a small line under the number), hintTone ('up' green,
 *      'down' red, 'flat' grey), note (a small word after the number, like "waiting"), tone ('attention' lights the tile soft orange when
 *      something needs you, WITHOUT the aria-current that active adds), and tags (coloured TagPill list). All default to nothing, so the Stock
 *      page draws exactly as before. This is how Overview's Sales today, Orders waiting, Customers, Wallet, Messages, Needs restocking and
 *      Your shop now look like Stock. Tested in tests/overviewLayout.test.mjs. StatCard is still used by the Sales page until its own mockup.
 *
 * (Week 31 Day 2, link arrow) ADDED, nothing removed: a tile that is a link (it has href) now draws a small orange arrow in its top-right
 *      corner, so you can tell a tappable tile from a plain read-out. Orange outline still means only "this is the one you chose" (active) or
 *      "needs you" (tone attention). New optional prop linkArrow = true; pass linkArrow={false} to hide the arrow on one tile. The arrow is an
 *      inline SVG (aria-hidden), so it adds no icon font. Tested in tests/overviewLayout.test.mjs (test 8) and tests/stockBuyLayout.test.mjs.
 *
 * WHEN SOMETHING GOES WRONG: the number is not orange -> the page still uses StatCard. A tile does not light up -> the
 *      page passes active={false}.
 *
 * EXPLAINED PIECE BY PIECE: build the tile content, choose the lit or resting look, return a Link or a div.
 */

import Link from 'next/link';
import { THEME } from '../../lib/theme';
import TagPill from './TagPill';   // (Week 31 Day 1, Overview) draws the optional coloured tags under the number

// HINT_CLASS: the colour of the small line under the number. up = green ("more than yesterday"), down = red, flat = grey.
// Real life: "KES 2,100 more than yesterday" shows green; "KES 500 less than yesterday" shows red.
const HINT_CLASS = { up: THEME.hintUp, down: THEME.hintDown, flat: THEME.hint };

// StatTile: a small grey name over a big orange number.
// Real life: "Running low" over "3". Tap it and the list shows only the low items.
// (Week 31 Day 1) New optional props: hint, hintTone, note, tone, tags (see the header). Defaults draw the same tile as before.
export default function StatTile({
  label, value, active = false, href = null,
  hint = '', hintTone = 'flat', note = '', tone = 'plain', tags = [], linkArrow = true,
}) {
  // Show a dash when there is no number yet (never "undefined").
  const shown = value === null || value === undefined ? '-' : value;
  // showArrow: only a tile that is a link gets the arrow (a read-out tile never does).
  const showArrow = Boolean(href) && linkArrow;
  const inside = (
    <>
      {/* linkArrow: a small orange arrow top-right says "this tile opens something". aria-hidden: the link itself is already announced. */}
      {showArrow && (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="absolute right-2.5 top-2.5 text-brand-orange"
        >
          <path d="M7 17L17 7M9 7h8v8" />
        </svg>
      )}
      <p className={showArrow ? `${THEME.statLabel} pr-5` : THEME.statLabel}>{label}</p>
      <p className={`mt-1 ${THEME.statNumber}`}>
        {shown}
        {/* note = a small grey word after the number, like "waiting" or "new this week" */}
        {note && <span className="ml-1.5 text-xs font-medium text-gray-500">{note}</span>}
      </p>
      {/* hint = one small line under the number; its colour follows hintTone */}
      {hint && <p className={`mt-1 ${HINT_CLASS[hintTone] ?? HINT_CLASS.flat}`}>{hint}</p>}
      {/* tags = coloured pills such as "Needs packing" or "3 running low"; nothing is drawn when the list is empty */}
      {tags.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {tags.map((tag) => <TagPill key={tag.text} tag={tag} />)}
        </div>
      )}
    </>
  );
  // Lit look when it is the active filter OR when the tile needs attention; resting look otherwise.
  const lit = active || tone === 'attention';
  // (Week 31 Day 4) tone 'dashed' = a dashed outline for "not set up yet"; an active or attention tile still wins.
  const rest = tone === 'dashed' ? THEME.statTileDashed : THEME.statTileOff;
  const box = `${THEME.statTile} ${lit ? THEME.statTileOn : rest}`;
  return href ? (
    <Link href={href} aria-current={active ? 'page' : undefined} className={`${box} relative`}>{inside}</Link>
  ) : (
    <div className={box}>{inside}</div>
  );
}
