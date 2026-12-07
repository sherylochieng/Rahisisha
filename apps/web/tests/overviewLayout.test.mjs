// =============================================================================
// FILE: apps/web/tests/overviewLayout.test.mjs   (Week 31 Day 1, Overview in the shared look)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/tests/overviewLayout.test.md ... this file's guide
//   - apps/web/src/app/(authed)/dashboard/page.js .. the Overview that must be built from the shared pieces
//   - apps/web/src/components/shared/SectionCard.js, StatTile.js ... the shared pieces
//   - apps/web/src/components/owner/RestockCard.js, BestEarners.js ... cards built on them
//   - apps/web/src/lib/overviewView.js .............. the tag words
//
// WHY THIS FILE EXISTS   There is no browser test runner. These text checks keep the Overview on the shared look, keep every card
//   that was there (nothing removed), and keep the shared pieces free of fetching and state. Same idea as bestEarnersLayout.test.mjs.
// WHY IMPORTANT          A later edit that pastes the old StatCard back, or drops a card, would be noticed late.
// DANGER                 They pin names and words, not looks. Check the look on a phone and a computer by eye.
// HOW TO USE             cd apps/web && node --test tests/overviewLayout.test.mjs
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
const section = code('src/components/shared/SectionCard.js');
const tile = code('src/components/shared/StatTile.js');
const restock = code('src/components/owner/RestockCard.js');
const earners = code('src/components/owner/BestEarners.js');

// REAL LIFE: if the old tile comes back, the numbers go navy again and the page stops matching Stock.
test('1. the Overview draws number tiles with StatTile and no longer uses the old StatCard', () => {
  assert.match(page, /import StatTile from '..\/..\/..\/components\/shared\/StatTile'/);
  assert.doesNotMatch(page, /<StatCard/);
  assert.doesNotMatch(page, /import StatCard/);
});

// REAL LIFE: every card the owner had must still be on the page after a restyle.
test('2. every Overview card is still there', () => {
  for (const word of ['Sales today', 'Orders waiting for you', 'Customers', 'Wallet balance', 'Messages', '<RestockCard', 'Your shop',
    'Sales this week', '<BestSellers', '<BestEarners', '<TrackedShopLinkCard', 'Latest products']) {
    assert.ok(page.includes(word), `missing: ${word}`);
  }
});

// REAL LIFE: titled boxes share one look; a hand-written box would drift from Stock.
test('3. the titled boxes use SectionCard and the old shadow card text is gone', () => {
  assert.match(page, /import SectionCard from/);
  assert.match(page, /<SectionCard title="Sales this week"/);
  assert.match(page, /<SectionCard title="Latest products"/);
  assert.doesNotMatch(page, /border-gray-100 bg-white p-4 shadow-sm/);
});

// REAL LIFE: the product status is one tested place, not a colour map in the page.
test('4. product status is a TagPill from productStatusTag, not a hand-made colour map', () => {
  assert.match(page, /<TagPill tag=\{productStatusTag\(product\.status\)\}/);
  assert.doesNotMatch(page, /STATUS_STYLES\[/);
});

// REAL LIFE: the title row is the shared one, so Overview matches Products and Stock.
test('5. the title row is the shared PageHeader and keeps both buttons', () => {
  assert.match(page, /<PageHeader title="Overview"/);
  assert.match(page, /Add product/);
  assert.match(page, /View my shop/);
});

// REAL LIFE: the Overview must still open when the profit request fails (Batch C3 rule; the restyle must not break it).
test('6. the profit request is still caught and Best earners still gets the answer', () => {
  assert.match(page, /serverGet\(profitPath\(\)\)\.catch\(\(\) => null\)/);
  assert.match(page, /<BestEarners profit=\{profit\}/);
});

// REAL LIFE: a shared piece that fetched or kept state would freeze or flash on a phone.
test('7. the shared pieces fetch nothing and keep no state', () => {
  for (const source of [section, tile, restock, earners]) {
    assert.doesNotMatch(source, /fetch\(|serverGet|useEffect|useState/);
    assert.doesNotMatch(source, /dangerouslySetInnerHTML/);
  }
});

// REAL LIFE: the Stock page uses the same tile; its default look must not change.
test('8. StatTile keeps the old props and only adds optional ones', () => {
  assert.match(tile, /label, value, active = false, href = null/);
  assert.match(tile, /hint = '', hintTone = 'flat', note = '', tone = 'plain', tags = \[\]/);
  assert.match(tile, /aria-current=\{active \? 'page' : undefined\}/);
});

// REAL LIFE: the restock card keeps its words and still opens the Products list.
test('9. RestockCard is a StatTile with the tags from the lib and links to /products', () => {
  assert.match(restock, /<StatTile/);
  assert.match(restock, /restockTags\(low, soldOut\)/);
  assert.match(restock, /href="\/products"/);
  assert.match(restock, /All stocked up/);
});

// REAL LIFE: Best earners must sit in the shared box, with the shared tiles and the grey bar.
test('10. BestEarners is built from SectionCard, StatTile and the grey title bar', () => {
  assert.match(earners, /<SectionCard title="Best earners"/);
  assert.match(earners, /<StatTile label="Profit"/);
  assert.match(earners, /<ColumnHeaderBar columns=\{EARNERS_COLUMNS\}/);
});

// REAL LIFE: the heading and its box must point at each other so screen readers can jump between cards.
test('11. SectionCard ties its heading to its box and only adds to the class text', () => {
  assert.match(section, /aria-labelledby=\{headingId\}/);
  assert.match(section, /<h2 id=\{headingId\}/);
  assert.match(section, /\$\{THEME\.sectionCard\} \$\{className\}/);
});
