// =============================================================================
// FILE: apps/web/tests/bestEarnersLayout.test.mjs   (Week 31 Day 1, Batch C3: profit and best earners, web part)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/tests/bestEarnersLayout.test.md ... this file's guide
//   - apps/web/src/components/owner/BestEarners.js .... the card
//   - apps/web/src/app/(authed)/dashboard/page.js ..... the Overview that must draw it and survive its failure
//   - apps/web/src/lib/profitView.js .................. the rules the card uses
//
// WHY THIS FILE EXISTS
//   There is no browser test runner. These text checks make sure the card stays wired into the Overview, never fetches by
//   itself, can never take the Overview down when its request fails, and never uses unsafe markup. Same idea as
//   costPriceLayout.test.mjs.
// WHY IMPORTANT   A refactor that removes the card or lets one failed request crash the whole Overview would be noticed late.
// DANGER   They pin names and words, not looks. Check the look on a phone and a computer by eye.
// HOW TO USE   cd apps/web && node --test tests/bestEarnersLayout.test.mjs
// WHEN SOMETHING GOES WRONG   See the guide. If you renamed something on purpose, update the word here and in the guide.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WHAT THIS IS: reads a source file as text without whole-line // comments and with plain line endings, so a sentence in a
// header can never fool a check that is about the code.
const code = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');

const page = code('src/app/(authed)/dashboard/page.js');
const card = code('src/components/owner/BestEarners.js');

// REAL LIFE: if the Overview stops drawing the card, owners never see their profit.
test('the Overview imports and draws the Best earners card with the profit answer', () => {
  assert.match(page, /import BestEarners from '..\/..\/..\/components\/owner\/BestEarners'/);
  assert.match(page, /<BestEarners profit=\{profit\}/);
});

// REAL LIFE: while a new API version deploys, the profit request can fail. The Overview must still open.
test('the profit request cannot crash the Overview: it is caught and becomes null', () => {
  assert.match(page, /serverGet\(profitPath\(\)\)\.catch\(\(\) => null\)/);
});

// REAL LIFE: the request address is written in one place only.
test('the page uses profitPath and does not write the address by hand', () => {
  assert.match(page, /import \{ profitPath \} from '..\/..\/..\/lib\/profitView'/);
  assert.doesNotMatch(page, /sales\/profit/);
});

// REAL LIFE: a card that fetches by itself could freeze or flash; the page fetches and passes the answer in.
test('the card never fetches and uses no state or effects', () => {
  assert.doesNotMatch(card, /fetch\(|serverGet|useEffect|useState/);
});

// REAL LIFE: product names come from the database; unsafe markup would let a name run code.
test('the card never uses dangerouslySetInnerHTML', () => {
  assert.doesNotMatch(card, /dangerouslySetInnerHTML/);
});

// REAL LIFE: the card asks the lib what to say, so the words live in one place.
test('the card decides nothing itself: it uses profitCardView', () => {
  assert.match(card, /import \{ profitCardView \} from '..\/..\/lib\/profitView'/);
  assert.match(card, /profitCardView\(profit\)/);
});

// REAL LIFE: the old shop link card must still be there after the layout change (nothing removed).
test('the shop link card and the Best sellers list are still on the Overview', () => {
  assert.match(page, /<(Tracked)?ShopLinkCard/); // (Week 31 Day 2) Overview now uses TrackedShopLinkCard, which wraps ShopLinkCard
  assert.match(page, /<BestSellers/);
});

// REAL LIFE: the orange note must send owners to where costs are typed.
test('the card shows the note with a link and a status role for screen readers', () => {
  assert.match(card, /view\.note/);
  assert.match(card, /role="status"/);
});
