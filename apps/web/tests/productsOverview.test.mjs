// =============================================================================
// FILE: apps/web/tests/productsOverview.test.mjs   (Week 30 Day 5, Products page revamp, batch A)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/productsOverview.test.md   its guide
//   apps/web/src/lib/productsOverview.js   the file under test
//   apps/web/src/lib/productsView.js   pillsFor / anchorHref, which the cards must agree with
//   apps/web/tests/productsView.test.mjs   the existing tests of the pills (same counts shape)
//
// WHY THIS FILE EXISTS
//   Proves the four overview cards at the top of the Products page: their order, words, numbers, hints, which one
//   is lit and where a tap goes, so the cards can never disagree with the pills under them.
// WHY IMPORTANT
//   A card that shows the wrong number or opens the wrong list makes the owner distrust the whole page.
// DANGER
//   1. These tests use plain objects only: no network, no React, no clock.
//   2. If one fails after you edit productsView.js, you changed a pill, and the cards moved with it. Decide on purpose.
// HOW TO USE
//   cd apps/web && node --test tests/productsOverview.test.mjs
// WHEN A TEST FAILS
//   Read the test name as a sentence. The REAL LIFE line above it says who is hurt. Fix the lib function, not the test,
//   unless you really changed the rule.
// SYSTEM DESIGN
//   Test layer for a lib file (functional core). Plain `node --test`, imports end in .js.
// REUSE IN FUTURE PROJECTS
//   Copy the COUNTS and NOTHING fixtures and the test shapes for any "overview cards from a summary" feature.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import { overviewCards, OVERVIEW_KEYS, STOCK_PILL_KEYS } from '../src/lib/productsOverview.js';

// WHAT THIS IS: a summary like GET /products/summary returns: 6 products, 4 visible, 1 low, 0 sold out, 2 not counted.
const COUNTS = { all: 6, visible: 4, hidden: 2, marketplace: 3, low: 1, soldOut: 0, notCounted: 2 };

// WHAT THIS IS: the address words when the owner has chosen nothing yet.
const NOTHING = { show: null, marketplace: null, stock: null, q: null, category: null, cursor: null };

// REAL LIFE: the owner sees the same four cards, left to right, every time.
test('there are four cards in a fixed order', () => {
  const cards = overviewCards(COUNTS, NOTHING);
  // (6 Dec) the tiles are now about the catalogue; the stock states moved to the pill row.
  assert.deepEqual(OVERVIEW_KEYS, ['all', 'visible', 'hidden', 'marketplace']);
  assert.deepEqual(cards.map((c) => c.key), ['all', 'visible', 'hidden', 'marketplace']);
  assert.deepEqual(cards.map((c) => c.label), ['All products', 'Visible to buyers', 'Hidden', 'On the marketplace']);
});

// REAL LIFE: the number on a card is the number on its pill (one truth from the summary).
test('each card carries the summary number', () => {
  const cards = overviewCards(COUNTS, NOTHING);
  assert.deepEqual(cards.map((c) => c.value), [6, 4, 2, 3]);
});

// REAL LIFE: the first card tells the owner how many buyers can actually see.
test('the All card hint says how many are visible to buyers', () => {
  assert.equal(overviewCards(COUNTS, NOTHING)[0].hint, '4 visible to buyers');
});

// REAL LIFE: no products are sold out: say so in plain words instead of a bare zero hint.
test('a real zero says "none right now"', () => {
  const hidden = overviewCards({ ...COUNTS, hidden: 0 }, NOTHING).find((c) => c.key === 'hidden');
  assert.equal(hidden.hint, 'none right now');
});

// REAL LIFE: the usual hints help a first-time owner understand each card.
test('non-zero cards keep their usual hint', () => {
  const cards = overviewCards(COUNTS, NOTHING);
  assert.equal(cards.find((c) => c.key === 'visible').hint, 'on your shop link');
  assert.equal(cards.find((c) => c.key === 'marketplace').hint, 'listed for all buyers');
});

// REAL LIFE: with nothing chosen the All card is lit, as the All pill is.
test('the All card is lit when no filter is chosen', () => {
  const cards = overviewCards(COUNTS, NOTHING);
  assert.deepEqual(cards.map((c) => c.active), [true, false, false, false]);
});

// REAL LIFE: tapping Running low opens exactly the low-stock list and lands on the filters.
test('an unlit card links to its own filter and the filters anchor', () => {
  const visible = overviewCards(COUNTS, NOTHING).find((c) => c.key === 'visible');
  assert.equal(visible.href, '/products?show=visible#products-filters');
  const market = overviewCards(COUNTS, NOTHING).find((c) => c.key === 'marketplace');
  assert.equal(market.href, '/products?marketplace=yes#products-filters');
});

// REAL LIFE: the owner is looking at low stock; that card is lit and the others are not.
test('choosing hidden lights only the Hidden card', () => {
  const cards = overviewCards(COUNTS, { ...NOTHING, show: 'hidden' });
  assert.deepEqual(cards.map((c) => c.active), [false, false, true, false]);
});

// REAL LIFE: tapping the lit card again must bring the full list back (one tap undoes the filter).
test('the lit card links back to All', () => {
  const cards = overviewCards(COUNTS, { ...NOTHING, show: 'hidden' });
  const hidden = cards.find((c) => c.key === 'hidden');
  assert.equal(hidden.href, '/products#products-filters');
});

// REAL LIFE: the owner searched "dress" and then taps a card: the search must not be lost.
test('a tap keeps the search word and the category, and drops the page', () => {
  const params = { ...NOTHING, q: 'dress', category: 'womens-fashion', cursor: '11111111-1111-4111-8111-111111111111' };
  const visible = overviewCards(COUNTS, params).find((c) => c.key === 'visible');
  assert.ok(visible.href.includes('q=dress'));
  assert.ok(visible.href.includes('category=womens-fashion'));
  assert.ok(visible.href.includes('show=visible'));
  assert.ok(!visible.href.includes('cursor='));
});

// REAL LIFE: the summary request failed; the cards must show dashes (null), never a false "0".
test('when the summary did not load the numbers are null, not zero', () => {
  const cards = overviewCards(null, NOTHING);
  assert.deepEqual(cards.map((c) => c.value), [null, null, null, null]);
  assert.equal(cards[0].hint, 'every product');
  assert.equal(cards.find((c) => c.key === 'hidden').hint, 'only you can see these');
});

// REAL LIFE (6 Dec): the stock states left the tiles, so the pill row must still offer them (one tap to Low stock).
test('the stock states stay in the pill row', () => {
  assert.deepEqual(STOCK_PILL_KEYS, ['all', 'low', 'out', 'none']);
});

// REAL LIFE: the cards and the pills are one truth; if they ever differ the owner is shown two answers.
test('card numbers equal the pill numbers', async () => {
  const { pillsFor } = await import('../src/lib/productsView.js');
  const pills = pillsFor(COUNTS, NOTHING);
  for (const card of overviewCards(COUNTS, NOTHING)) {
    assert.equal(card.value, pills.find((p) => p.key === card.key).count, card.key);
  }
});
