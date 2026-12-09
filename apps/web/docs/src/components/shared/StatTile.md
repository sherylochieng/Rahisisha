# **apps/web/src/components/shared/StatTile.js**: the Orders-style number tile

*(Week 30 Day 5, shared UI kit v1 + Batch C1c web)*

**RELATED FILES**
- [apps/web/src/components/shared/StatTile.js](../../../../src/components/shared/StatTile.js): the code this guide explains.

## WHY THIS FILE EXISTS
the Orders page shows number tiles with a small grey name and a big orange number; the tile you tap turns light orange. This is that tile for any page.

## WHY IMPORTANT
numbers at a glance are the point of a dashboard; one tile keeps them the same size and colour everywhere.

## DANGER
StatCard (the older tile) is still used by Overview and Sales on purpose. Do not delete it until those pages move across, each with its own mockup.

## WHAT IT SOLVES
"The number tiles do not look like Orders." Now: 12px grey name, 24px bold orange number, orange outline when it is the lit filter.

## SYSTEM DESIGN
layer = component (shared, presentational). Flow: page -> [StatTile] -> THEME.statTile/statNumber. In: label, value, active, href. Out: a link (or a div when there is no href). No state.

## SYSTEM DESIGN PRINCIPLE
DRY; presentational component; accessible link (aria-current when lit).

## RULES
value may be a number or text; a missing value shows a dash. active = lit. With href the whole tile is a link.

## DECISIONS
a new file instead of editing StatCard, because StatCard serves other pages that you did not ask to change today.

## WHERE USED
the Stock page.

## TRADEOFFS
two tile components exist for a while; the old one is removed when the last page moves.

## HOW TO USE
<StatTile label="Running low" value={3} active={filter === "low"} href="/stock?filter=low" />

## REUSE IN FUTURE PROJECTS
1) A school fee tracker: use it for the fees list the same way, changing only the words you pass in. 2) A salon booking app: same on the Bookings page. Rahisisha-specific: the brand colours (set in tailwind.config.js and theme.js). General: all of the structure. Copy checklist: this file, theme.js, tailwind.config.js brand colours.

## WHEN SOMETHING GOES WRONG
the number is not orange -> the page still uses StatCard. A tile does not light up -> the page passes active={false}.

## EXPLAINED PIECE BY PIECE
build the tile content, choose the lit or resting look, return a Link or a div.

## LINE BY LINE
```js
const shown = value === null || value === undefined ? '-' : value;
```
A missing number shows a dash, never the word "undefined". A real 0 still shows as 0.
```jsx
<p className={THEME.statLabel}>{label}</p>
<p className={`mt-1 ${THEME.statNumber}`}>{shown}</p>
```
The small grey name (12px) over the big orange number (24px bold). Real life: "Running low" over "3".
```js
const box = `${THEME.statTile} ${active ? THEME.statTileOn : THEME.statTileOff}`;
```
The tile shape plus the lit (orange outline, light orange fill) or resting (grey outline) look.
```jsx
return href ? <Link ... aria-current={active ? 'page' : undefined} className={box}>{inside}</Link> : <div className={box}>{inside}</div>;
```
With an address the whole tile is a link and tells screen readers when it is the lit one; without, it is a plain box.

## IF YOU ONLY READ THIS PART
`<StatTile label value active href />`: grey name, orange number, lit when it is the filter. StatCard stays for Overview and Sales until their own batch.

## UPDATE (Week 31 Day 1, Overview in the shared look): five optional props
Nothing was removed. `StatTile` now also takes `hint` (a small line under the number), `hintTone` (`up` green, `down` red, `flat` grey), `note` (a small word after the number, like "waiting"), `tone` (`attention` lights the tile soft orange **without** `aria-current`, which `active` adds because it means "the page you are on"), and `tags` (a list of `{ text, tone }` drawn as `TagPill`s). All default to nothing, so the Stock page draws exactly as before (test 8 in `overviewLayout.test.mjs`). The Overview now uses it for Sales today, Orders waiting, Customers, Wallet, Messages, Needs restocking and Your shop. `StatCard` is still used by the Sales page until that page has its own mockup.

```jsx
<StatTile label="Orders waiting for you" value="3" hint="Paid. Pack them next." tone="attention"
          tags={[{ text: 'Needs packing', tone: 'amber' }]} href="/orders" />
```
When something goes wrong: a tag does not show -> `tags` was `[null]`; filter with `.filter(Boolean)`. A tile is orange when it should not be -> `tone="attention"` or `active` was passed.
Related: [SectionCard.md](SectionCard.md), [overviewView.md](../../lib/overviewView.md), [overviewLayout.test.md](../../../tests/overviewLayout.test.md).

## UPDATE (Week 31 Day 2, link arrow)
A tile that is a link (it has `href`) now draws a small orange arrow in its top-right corner, so a tappable tile is easy to tell from a plain read-out. The orange OUTLINE still means only "this is the one you chose" (`active`) or "needs you" (`tone="attention"`), never "clickable".
- New optional prop `linkArrow` (default true). Pass `linkArrow={false}` to hide the arrow on one tile.
- The arrow is an inline SVG with `aria-hidden="true"`, so no icon font is needed and a screen reader just announces the link.
- The label gets a little extra right padding on a link tile so a long label never runs under the arrow, and the link gets `relative` so the arrow sits in the corner.
- When something goes wrong: an arrow on a tile that should be a read-out -> it was given an `href`; remove the `href` or pass `linkArrow={false}`. No arrow on a link -> `linkArrow={false}` was passed.
- Nothing was removed; existing props and looks are unchanged except the added arrow on linked tiles.

## Week 31 Day 4 update: shared tile for the Payments cards

New tone 'dashed': a dashed outline for something not set up yet (Payments pay-to card says Not set yet). It uses THEME.statTileDashed; active or attention still wins. Other screens can use it for any 'not set up' tile.
