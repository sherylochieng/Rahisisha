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

import { overviewCards, OVERVIEW_KEYS } from '../src/lib/productsOverview.js';

// WHAT THIS IS: a summary like GET /products/summary returns: 6 products, 4 visible, 1 low, 0 sold out, 2 not counted.
const COUNTS = { all: 6, visible: 4, hidden: 2, marketplace: 3, low: 1, soldOut: 0, notCounted: 2 };

// WHAT THIS IS: the address words when the owner has chosen nothing yet.
const NOTHING = { show: null, marketplace: null, stock: null, q: null, category: null, cursor: null };

// REAL LIFE: the owner sees the same four cards, left to right, every time.
test('there are four cards in a fixed order', () => {
  const cards = overviewCards(COUNTS, NOTHING);
  assert.deepEqual(OVERVIEW_KEYS, ['all', 'low', 'out', 'none']);
  assert.deepEqual(cards.map((c) => c.key), ['all', 'low', 'out', 'none']);
  assert.deepEqual(cards.map((c) => c.label), ['All products', 'Running low', 'Sold out', 'Not counted']);
});

// REAL LIFE: the number on a card is the number on its pill (one truth from the summary).
test('each card carries the summary number', () => {
  const cards = overviewCards(COUNTS, NOTHING);
  assert.deepEqual(cards.map((c) => c.value), [6, 1, 0, 2]);
});

// REAL LIFE: the first card tells the owner how many buyers can actually see.
test('the All card hint says how many are visible to buyers', () => {
  assert.equal(overviewCards(COUNTS, NOTHING)[0].hint, '4 visible to buyers');
});

// REAL LIFE: no products are sold out: say so in plain words instead of a bare zero hint.
test('a real zero says "none right now"', () => {
  const out = overviewCards(COUNTS, NOTHING).find((c) => c.key === 'out');
  assert.equal(out.hint, 'none right now');
});

// REAL LIFE: the usual hints help a first-time owner understand each card.
test('non-zero cards keep their usual hint', () => {
  const cards = overviewCards(COUNTS, NOTHING);
  assert.equal(cards.find((c) => c.key === 'low').hint, 'restock soon');
  assert.equal(cards.find((c) => c.key === 'none').hint, 'no stock count yet');
});

// REAL LIFE: with nothing chosen the All card is lit, as the All pill is.
test('the All card is lit when no filter is chosen', () => {
  const cards = overviewCards(COUNTS, NOTHING);
  assert.deepEqual(cards.map((c) => c.active), [true, false, false, false]);
});

// REAL LIFE: tapping Running low opens exactly the low-stock list and lands on the filters.
test('an unlit card links to its own filter and the filters anchor', () => {
  const low = overviewCards(COUNTS, NOTHING).find((c) => c.key === 'low');
  assert.equal(low.href, '/products?stock=low#products-filters');
  const none = overviewCards(COUNTS, NOTHING).find((c) => c.key === 'none');
  assert.equal(none.href, '/products?stock=none#products-filters');
});

// REAL LIFE: the owner is looking at low stock; that card is lit and the others are not.
test('choosing low stock lights only the Running low card', () => {
  const cards = overviewCards(COUNTS, { ...NOTHING, stock: 'low' });
  assert.deepEqual(cards.map((c) => c.active), [false, true, false, false]);
});

// REAL LIFE: tapping the lit card again must bring the full list back (one tap undoes the filter).
test('the lit card links back to All', () => {
  const cards = overviewCards(COUNTS, { ...NOTHING, stock: 'low' });
  const low = cards.find((c) => c.key === 'low');
  assert.equal(low.href, '/products#products-filters');
});

// REAL LIFE: the owner searched "dress" and then taps a card: the search must not be lost.
test('a tap keeps the search word and the category, and drops the page', () => {
  const params = { ...NOTHING, q: 'dress', category: 'womens-fashion', cursor: '11111111-1111-4111-8111-111111111111' };
  const low = overviewCards(COUNTS, params).find((c) => c.key === 'low');
  assert.ok(low.href.includes('q=dress'));
  assert.ok(low.href.includes('category=womens-fashion'));
  assert.ok(low.href.includes('stock=low'));
  assert.ok(!low.href.includes('cursor='));
});

// REAL LIFE: the summary request failed; the cards must show dashes (null), never a false "0".
test('when the summary did not load the numbers are null, not zero', () => {
  const cards = overviewCards(null, NOTHING);
  assert.deepEqual(cards.map((c) => c.value), [null, null, null, null]);
  assert.equal(cards[0].hint, 'every product');
  assert.equal(cards.find((c) => c.key === 'out').hint, 'buyers see Sold out');
});

// REAL LIFE: the cards and the pills are one truth; if they ever differ the owner is shown two answers.
test('card numbers equal the pill numbers', async () => {
  const { pillsFor } = await import('../src/lib/productsView.js');
  const pills = pillsFor(COUNTS, NOTHING);
  for (const card of overviewCards(COUNTS, NOTHING)) {
    assert.equal(card.value, pills.find((p) => p.key === card.key).count, card.key);
  }
});
