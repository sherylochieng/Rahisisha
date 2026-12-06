# **apps/web/src/components/shared/TagPill.js**: the small coloured word on a history line

*(Week 30 Day 5, Batch C1c web)*

**RELATED FILES**
- [apps/web/src/components/shared/TagPill.js](../../../../src/components/shared/TagPill.js): the code.
- [apps/web/src/lib/theme.js](../../../../src/lib/theme.js): `THEME.statusTag` (shape) and `TONES` (colours); guide: [theme.md](../../lib/theme.md).
- [apps/web/src/lib/stockAdjust.js](../../../../src/lib/stockAdjust.js): `movementTag()` makes the tag; guide: [stockAdjust.md](../../lib/stockAdjust.md).
- [apps/web/src/components/owner/StockHistory.js](../../../../src/components/owner/StockHistory.js) and [RecentChanges.js](../../../../src/components/owner/RecentChanges.js): where it shows.
- [apps/web/tests/theme.test.mjs](../../../../tests/theme.test.mjs): checks every tone has colours.

## WHY THIS FILE EXISTS
History and Recent changes need a small coloured word ("Sold", "Reduced: Damaged"). One shared component gives the same colours everywhere, and Orders or Payments can use it later.

## WHY IMPORTANT / WHAT IT SOLVES
Colour is how you scan a long list: green came in, red went out, blue was counted, indigo was a sale. "Which of these did I do myself?" Look at the colours.

## DANGER
An unknown tone must fall back to grey and never crash the list. Colour classes are written in full so Tailwind can see them.

## SYSTEM DESIGN
Layer: **component (shared, presentational, no state)**. Flow: `stockView.historyView -> movementTag -> TagPill -> screen`. In: `tag = { text, tone }`. Out: one `<span>`. Never fetches, never holds state, never knows about stock. Cost is one span per line.

## SYSTEM DESIGN PRINCIPLE
DRY, presentational component, single source of truth for colours (`TONES` in `theme.js`).

## RULES
Six tones: green, indigo, red, blue, amber, gray. The text never wraps (`whitespace-nowrap`). A missing tag draws nothing.

## DECISIONS / TRADEOFFS
Lives in `components/shared/` (not `owner/`) because other pages will use it. Six fixed colours; a seventh is one line in `theme.js`.

## HOW TO USE
```jsx
<TagPill tag={{ text: 'Sold', tone: 'indigo' }} />
<TagPill tag={row.tag} />
```

## REUSE IN FUTURE PROJECTS
1. **Salon booking app:** "Paid / Pending / Cancelled" bookings: pass your own `{ text, tone }`.
2. **School fee tracker:** "Paid / Owing" next to each child.
- Copy checklist: this file, `theme.js` (or your own `statusTag` class and `TONES`), the tone test. All of it is general.

## LINE BY LINE
```js
import { THEME, TONES } from '../../lib/theme';
```
Shape and colours come from the one theme file.
```js
export default function TagPill({ tag }) {
  if (!tag || !tag.text) return null;
```
No tag, no pill (so a line with nothing to say shows no empty chip).
```js
  const colours = TONES[tag.tone] ?? TONES.gray;
```
Known tone gets its colours; an unknown word gets grey.
```js
  return <span className={`${THEME.statusTag} ${colours}`}>{tag.text}</span>;
```
Draws the 10px bold pill. Real life: "Reduced: Damaged" in red.

## WHEN SOMETHING GOES WRONG
A pill is grey when it should be coloured → the tone word is misspelt in `movementTag`. No pill at all → the row has no `tag` (check `historyView` returned it).

## IF YOU ONLY READ THIS PART
`<TagPill tag={{text, tone}} />` draws one small coloured word; unknown tone is grey; colours live in `theme.js`.
