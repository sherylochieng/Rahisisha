# **apps/web/src/lib/overviewView.js**: the words and colours of the Overview tags

*(Week 31 Day 1, Overview in the shared look)*

**RELATED FILES**
- [apps/web/src/lib/overviewView.js](../../../src/lib/overviewView.js): the code this guide explains.
- [apps/web/tests/overviewView.test.mjs](../../../tests/overviewView.test.mjs) and its guide [overviewView.test.md](../../tests/overviewView.test.md): the 8 checks.
- [apps/web/src/app/(authed)/dashboard/page.js](../../../src/app/%28authed%29/dashboard/page.js): the Overview page that calls it (guide: [dashboard.page.md](../app/dashboard.page.md)).
- [apps/web/src/components/owner/RestockCard.js](../../../src/components/owner/RestockCard.js): uses `restockTags`.
- [apps/web/src/components/owner/BestEarners.js](../../../src/components/owner/BestEarners.js): uses `EARNERS_COLUMNS` and `BAR_GRID`.
- [apps/web/src/components/shared/TagPill.js](../../../src/components/shared/TagPill.js) and [ColumnHeaderBar.js](../../../src/components/shared/ColumnHeaderBar.js): draw what this file returns.
- [apps/web/src/lib/theme.js](../../../src/lib/theme.js): `TONES` holds the colours these tone names point to.

## WHY THIS FILE EXISTS
The Overview now looks like Stock and Products: small coloured tags and grey title bars. Which tag shows, in which colour, and what the bar columns are called are **rules**, so they live in one tested file instead of inside page markup.

## WHY IMPORTANT
A tag colour carries meaning: green is fine, amber needs you, red is urgent. If every card chose its own, owners would learn the wrong colours.

## DANGER
- Only use tone names that exist in `TONES` (green, amber, red, blue, gray, indigo). A typo draws a **grey** tag, not an error, so the meaning is lost quietly. Test 7 checks this.
- A tag must never be returned for zero (a calm card must stay calm). Tests 5 and 6 check this.

## WHAT IT SOLVES
Before, the "Latest products" status was a lower-case word in a colour map written inside the page. Now `productStatusTag('active')` gives `{ text: 'Active', tone: 'green' }` anywhere in the app.

## SYSTEM DESIGN
Layer: **lib** (pure functions). Flow: `dashboard page -> overviewView -> { text, tone } -> TagPill -> Tailwind classes`. In: numbers and status words from `GET /v1/dashboard`. Out: plain objects and constant lists. Never: fetch, read the clock, return markup. One shop or 10,000: no cost, nothing shared between shops.

## SYSTEM DESIGN PRINCIPLE
Functional core, thin component shell. Single source of truth for the words. Design tokens by name (tones), colours stay in `theme.js`.

## RULES
1. Every tag is `{ text, tone }`.
2. Zero means no tag.
3. Low is amber, sold out is red, always with words (never colour alone).
4. An unknown product status stays visible as a grey tag with the raw word.
5. A returned tag is a fresh object (test 3), so one card can never change another card's tag.

## DECISIONS
Tone **names** are returned, not class strings, so the colours can change in one place (`theme.js`). The bar columns hide on phones (`ColumnHeaderBar` does that) so small screens stay clean.

## WHERE USED
Overview page, `RestockCard`, `BestEarners`.

## TRADEOFFS
One more small file; in return the words are tested without a browser.

## HOW TO USE
```js
import { productStatusTag, restockTags, waitingTag } from '../../lib/overviewView';
productStatusTag('draft');        // { text: 'Draft', tone: 'gray' }
restockTags(3, 1);                // [ { text: '3 running low', tone: 'amber' }, { text: '1 sold out', tone: 'red' } ]
waitingTag(2, 'Needs packing');   // { text: 'Needs packing', tone: 'amber' }   (null when the count is 0)
```

## REUSE IN FUTURE PROJECTS
1. **School fee tracker:** copy `productStatusTag`, rename it `feeStatusTag`, map paid / part-paid / overdue to green / amber / red.
2. **Salon booking app:** `waitingTag(3, 'To confirm')` on the "Bookings" tile.
Rahisisha-specific: the words ("running low", "Needs packing"). General: the `{ text, tone }` shape. Copy checklist: this file, its test, `theme.js` TONES, `TagPill.js`.

## LINE BY LINE
```js
const STATUS_WORDS = { active: {...}, draft: {...}, archived: {...} };
```
The table of known statuses. Real life: the API sends the raw word `active`; the owner should read "Active" in green.

```js
export function productStatusTag(status) {
  const known = STATUS_WORDS[status];
  if (known) return { ...known };
  return { text: typeof status === 'string' && status ? status : 'Draft', tone: 'gray' };
}
```
Look the status up. `{ ...known }` copies it so nobody can change the table. An unknown word (say `pending`) is shown as written in grey; a missing or empty one reads "Draft", the safest wording (nothing is on sale).

```js
export function restockTags(low = 0, soldOut = 0) {
  const tags = [];
  if (low > 0) tags.push({ text: `${low} running low`, tone: 'amber' });
  if (soldOut > 0) tags.push({ text: `${soldOut} sold out`, tone: 'red' });
  return tags;
}
```
Builds the list from the two numbers the API sends in `stockAttention`. Defaults of 0 mean an older API that sends nothing still gives an empty list. Real life: 2 low and 1 gone gives two tags; all fine gives `[]` and the card says "All stocked up".

```js
export function waitingTag(count, words) { return count > 0 ? { text: words, tone: 'amber' } : null; }
```
One amber tag when something waits. `undefined > 0` is false, so a missing count gives `null`. The page does `[waitingTag(...)].filter(Boolean)` so a `null` never reaches `StatTile`.

```js
export const BAR_GRID = 'sm:flex sm:justify-between';
export const SELLERS_COLUMNS / EARNERS_COLUMNS / LATEST_COLUMNS
```
The words of the three grey title bars (PRODUCT ... SOLD, PRODUCT ... PROFIT AND MARGIN, PRODUCT ... STATUS). `align: 'right'` pushes the second word to the right edge. `BAR_GRID` is a **complete** class string so Tailwind can see it.

## WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| A tag is grey but should be coloured | tone name not in `TONES` | test 7 | use a real tone name |
| "0 sold out" shows | a function returns a tag for zero | tests 5, 6 | restore the `> 0` check |
| A grey bar never shows | `BAR_GRID` was built from pieces, or you are on a phone (bars hide on phones by design) | `ColumnHeaderBar` | keep the full string; check on a computer |

## IF YOU ONLY READ THIS PART
Pure rules for the Overview tags and bars: `{ text, tone }`, nothing for zero, tones must exist in `theme.js`. Run `node --test tests/overviewView.test.mjs`.
