/**
 * FILE: apps/web/src/lib/overviewView.js   (Week 31 Day 1, Overview in the shared look)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/overviewView.md : the guide for this file.
 *  - apps/web/tests/overviewView.test.mjs : checks every word and tone this file returns.
 *  - apps/web/src/app/(authed)/dashboard/page.js : the Overview page that asks this file what to write on its tags and bars.
 *  - apps/web/src/components/owner/RestockCard.js : uses restockTags for the "running low / sold out" tags.
 *  - apps/web/src/components/owner/BestEarners.js : uses EARNERS_COLUMNS and BAR_GRID for its grey title bar.
 *  - apps/web/src/components/shared/TagPill.js : draws the { text, tone } objects returned here.
 *  - apps/web/src/components/shared/ColumnHeaderBar.js : draws the grey bar from the column lists returned here.
 *  - apps/web/src/lib/theme.js : TONES (green, amber, red, blue, gray) are the only tones used here.
 *
 * WHY THIS FILE EXISTS: the Overview now speaks the same visual language as Stock and Products: small coloured tags and grey
 *      title bars. Which tag, which colour and which column names are RULES, so they live here (pure, tested), not inside
 *      page markup.
 * WHY IMPORTANT: a tag colour carries meaning (green = fine, amber = needs you, red = urgent). If each card chose its own,
 *      the Overview would teach owners the wrong colours.
 * DANGER: only use tone names that exist in TONES in theme.js. An unknown tone falls back to grey in TagPill, so a typo
 *      shows a grey tag, not a crash, but the meaning is lost. tests/overviewView.test.mjs checks every tone.
 * WHAT IT SOLVES: "Draft" and "active" used to be plain lower-case words in grey and green boxes written by hand in the page.
 *      Now one function turns a status into a tag the whole app can reuse.
 *
 * SYSTEM DESIGN: layer = lib (pure functions, no React, no fetch). Flow: dashboard page -> overviewView -> { text, tone } ->
 *      TagPill -> Tailwind classes. In: numbers and status words from GET /v1/dashboard. Out: plain objects. Never: read
 *      the clock, fetch, or return markup. One shop or 10,000: no cost, nothing is shared between shops.
 * SYSTEM DESIGN PRINCIPLE: functional core (pure rules) with a thin component shell; single source of truth for words.
 * RULES: 1) every tag is { text, tone }. 2) zero means no tag (a calm card). 3) low is amber and sold out is red, always with
 *      words, never colour alone. 4) an unknown product status becomes a grey tag with the raw word, so nothing disappears.
 * DECISIONS: tones are names (not class strings) so the colours stay in theme.js. Column bars hide on phones (ColumnHeaderBar
 *      does that), so cards still read well on a small screen.
 * WHERE USED: see RELATED FILES.
 * TRADEOFFS: one more small file to open; in return the words are tested without a browser.
 *
 * HOW TO USE:
 *   import { productStatusTag, restockTags, waitingTag } from '../../lib/overviewView';
 *   productStatusTag('draft')   // -> { text: 'Draft', tone: 'gray' }
 *   restockTags(3, 1)           // -> [ { text: '3 running low', tone: 'amber' }, { text: '1 sold out', tone: 'red' } ]
 *   waitingTag(2, 'Needs packing') // -> { text: 'Needs packing', tone: 'amber' }   (null when the count is 0)
 *
 * REUSE IN FUTURE PROJECTS: 1) A school fee tracker: copy productStatusTag, rename it feeStatusTag and map paid, part-paid and
 *      overdue to green, amber and red. 2) A salon booking app: waitingTag(2, 'To confirm') for bookings waiting.
 *      Rahisisha-specific: the words ("running low", "Needs packing"). General: the { text, tone } shape.
 *      Copy checklist: this file, its test, theme.js TONES, TagPill.js.
 *
 * WHEN SOMETHING GOES WRONG: a tag is grey when it should be coloured -> the tone name is not in TONES (see the test).
 *      A tag shows when the count is 0 -> a function was changed to return an object for zero; the test names the case.
 *
 * EXPLAINED PIECE BY PIECE: one small function per kind of tag; each says what comes in, what goes out, and a real example.
 */

// STATUS_WORDS: how each product status is written on its tag, and its colour.
// Real life: a product the owner has not published yet is "Draft" (grey); a live one is "Active" (green).
const STATUS_WORDS = {
  active: { text: 'Active', tone: 'green' },
  draft: { text: 'Draft', tone: 'gray' },
  archived: { text: 'Archived', tone: 'amber' },
};

// productStatusTag(status): the tag for one product status.
// In: 'active' | 'draft' | 'archived' (anything else is kept as written, in grey, so it never vanishes).
// Real life: the "Latest products" list shows Active in green so the owner sees at a glance which are on sale.
export function productStatusTag(status) {
  const known = STATUS_WORDS[status];
  if (known) return { ...known };
  // Unknown or missing status: show the raw word in grey, or "Draft" when nothing was sent (safest wording).
  return { text: typeof status === 'string' && status ? status : 'Draft', tone: 'gray' };
}

// restockTags(low, soldOut): the tags under "Needs restocking". Zero means no tag at all (a calm card).
// Real life: 3 low and 1 gone -> two tags; nothing wrong -> an empty list and the card says "All stocked up".
export function restockTags(low = 0, soldOut = 0) {
  const tags = [];
  if (low > 0) tags.push({ text: `${low} running low`, tone: 'amber' });
  if (soldOut > 0) tags.push({ text: `${soldOut} sold out`, tone: 'red' });
  return tags;
}

// waitingTag(count, words): one amber tag when something is waiting for the owner, otherwise null.
// Real life: waitingTag(3, 'Needs packing') under "Orders waiting"; waitingTag(0, ...) -> null so the tile stays calm.
export function waitingTag(count, words) {
  return count > 0 ? { text: words, tone: 'amber' } : null;
}

// BAR_GRID: how the grey title bar lays its two words out (left word, right word). The bar is hidden on phones.
export const BAR_GRID = 'sm:flex sm:justify-between';

// The grey title bars above the Overview lists. align: 'right' pushes the word to the right edge.
// Real life: a thin grey bar saying PRODUCT ... SOLD above the Best sellers rows.
export const SELLERS_COLUMNS = [
  { key: 'product', label: 'Product' },
  { key: 'sold', label: 'Sold', align: 'right' },
];
export const EARNERS_COLUMNS = [
  { key: 'product', label: 'Product' },
  { key: 'profit', label: 'Profit and margin', align: 'right' },
];
export const LATEST_COLUMNS = [
  { key: 'product', label: 'Product' },
  { key: 'status', label: 'Status', align: 'right' },
];
