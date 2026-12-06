/**
 * FILE: apps/web/src/components/shared/TagPill.js   (Week 30 Day 5, Batch C1c web)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/TagPill.md : the guide for this file.
 *  - apps/web/src/lib/stockAdjust.js : movementTag() makes the { text, tone } this component draws.
 *  - apps/web/src/lib/theme.js : THEME.statusTag gives the 10px pill shape.
 *  - apps/web/src/components/owner/StockHistory.js and RecentChanges.js : the two places it shows today.
 *  - apps/web/tests/theme.test.mjs : checks every tone has colours.
 *
 * WHY THIS FILE EXISTS: History and Recent changes need a small coloured word ("Sold", "Reduced: Damaged").
 *   One shared component means the same colours everywhere (and Orders, Payments can use it later).
 * WHY IMPORTANT: the colour is how you read a long list at a glance: green came in, red went out, blue was counted.
 * DANGER: an unknown tone must fall back to grey, never crash the list. Never build the colour classes from pieces
 *   (Tailwind would not see them); every class below is written in full.
 * WHAT IT SOLVES: "Which of these lines did I do myself and which were sales?" Look at the colours.
 * SYSTEM DESIGN: layer = component (shared, pure display, no state). Flow: stockView.historyView -> movementTag -> TagPill -> screen.
 *   In: tag = { text, tone }. Out: one <span>. It must never fetch, hold state or know about stock.
 * SYSTEM DESIGN PRINCIPLE: DRY; presentational component (thin shell); single source of truth for tone colours.
 * RULES: tones are green, indigo, red, blue, amber, gray. Text never wraps (whitespace-nowrap) so the pill stays one small shape.
 * DECISIONS: lives in components/shared/ (not owner/) because Orders and Payments will use it too.
 * WHERE USED: StockHistory.js, RecentChanges.js.
 * TRADEOFFS: six fixed colours; a seventh needs one line here.
 * HOW TO USE: <TagPill tag={{ text: 'Sold', tone: 'indigo' }} />   or  <TagPill tag={row.tag} />
 * REUSE IN FUTURE PROJECTS: a salon app "Paid / Pending / Cancelled" bookings, a school app "Paid / Owing":
 *   copy this file, keep TONES, pass your own { text, tone }. General: all of it.
 *   Copy checklist: this file, theme.js (or replace THEME.statusTag with your own class), the tone test.
 * WHEN SOMETHING GOES WRONG: a pill is grey when it should be coloured -> the tone word is misspelt in the tag; check movementTag().
 *
 * EXPLAINED PIECE BY PIECE: TONES (in theme.js) says which colours each tone uses; the component picks one and draws it.
 */

// TONES lives in theme.js (plain JavaScript) so a test can check every colour without a browser.
import { THEME, TONES } from '../../lib/theme';

// TagPill: draws one small coloured word. A missing tag draws nothing; an unknown tone draws grey.
export default function TagPill({ tag }) {
  if (!tag || !tag.text) return null;
  const colours = TONES[tag.tone] ?? TONES.gray;
  return <span className={`${THEME.statusTag} ${colours}`}>{tag.text}</span>;
}
