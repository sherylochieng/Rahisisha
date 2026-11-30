// =============================================================================
// FILE: apps/web/tests/chipPicker.test.mjs   (Week 30 Day 3, marketplace filters that scale)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/chipPicker.test.md  (its guide, includes "how to use this when a test fails")
//   apps/web/src/lib/chipPicker.js  (the file under test)
//   apps/web/src/components/market/ChipPicker.js  (the component that uses those rules)
//
// WHY THIS FILE EXISTS
//   Pins the rules that decide which filter chips show up front, which wait behind "More", and how the panel's
//   search box narrows them.
//
// WHY IMPORTANT
//   If a rule breaks, shoppers cannot find or clear a filter, or the screen fills with 60 chips again.
//
// DANGER
//   Without these checks a change could hide the chip the shopper picked, and nobody would notice until a shopper
//   complains that the list is short and cannot be cleared.
//
// WHAT IT SOLVES
//   9 one-sentence checks: ranking, the row size, the picked chip always shown, the hidden count, searching in any
//   letter case, an empty search, and the button words.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure core with plain data (no browser, no network). The component is a thin shell over these rules.
//
// RULES
//   Imports end in .js. Each test has a REAL LIFE comment; each fixture a WHAT THIS IS comment.
//
// HOW TO USE
//   cd apps/web && npm test
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon app: copy this file with branch names for the fixture. Example 2, a farm market: crops and
//   counties. Keep the nine tests, change only the fixture words. First one to run: "the picked chip is always shown".
//
// DECISIONS
//   Plain node --test with plain data, no React testing library: the rules are pure, so a browser adds nothing.
//
// WHERE USED
//   Run by `npm test` in apps/web and by CI on every push.
//
// TRADEOFFS
//   Gain: fast (milliseconds) and no browser. Cost: the panel opening and closing is not tested here; check it by hand
//   in the browser (tap "More towns", type, tap a chip, press Escape).
//
// EXPLAINED PIECE BY PIECE
//   `towns` is the fixture. `keys` shortens the checks. Each test is one rule, one sentence, one REAL LIFE line.
//
// WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE line, then fix the matching function in
//   src/lib/chipPicker.js. Start with splitChips if the picked chip is missing.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { chipClass, filterChips, moreLabel, rankChips, splitChips } from '../src/lib/chipPicker.js';

// WHAT THIS IS: ten towns, as the API would send them (biggest first is NOT assumed, rankChips sorts them).
const towns = [
  { key: 'kisumu', label: 'Kisumu', href: '/shops?town=kisumu', count: 2 },
  { key: 'nairobi', label: 'Nairobi', href: '/shops?town=nairobi', count: 9 },
  { key: 'mombasa', label: 'Mombasa', href: '/shops?town=mombasa', count: 7 },
  { key: 'nakuru', label: 'Nakuru', href: '/shops?town=nakuru', count: 5 },
  { key: 'eldoret', label: 'Eldoret', href: '/shops?town=eldoret', count: 4 },
  { key: 'thika', label: 'Thika', href: '/shops?town=thika', count: 3 },
  { key: 'kisii', label: 'Kisii', href: '/shops?town=kisii', count: 1 },
  { key: 'kitale', label: 'Kitale', href: '/shops?town=kitale', count: 1 },
  { key: 'machakos', label: 'Machakos', href: '/shops?town=machakos', count: 1 },
  { key: 'nyeri', label: 'Nyeri', href: '/shops?town=nyeri', count: 1 },
];
const keys = (list) => list.map((c) => c.key);

// REAL LIFE: shoppers expect the busiest town first, and the order must not jump between visits.
test('chips are ranked by count, then by name', () => {
  const ranked = rankChips(towns);
  assert.deepEqual(keys(ranked).slice(0, 4), ['nairobi', 'mombasa', 'nakuru', 'eldoret']);
  // four towns tie on 1 shop: they follow A to Z
  assert.deepEqual(keys(ranked).slice(-4), ['kisii', 'kitale', 'machakos', 'nyeri']);
});

// REAL LIFE: ranking must never change the list the page gave us (a shared array would shuffle other chips).
test('ranking does not change the original list', () => {
  const before = keys(towns).join();
  rankChips(towns);
  assert.equal(keys(towns).join(), before);
});

// REAL LIFE: with 10 towns and room for 6, four wait behind "More towns (4)".
test('the row shows at most max chips and counts the hidden ones', () => {
  const { shown, hiddenCount } = splitChips(rankChips(towns), '', 6);
  assert.equal(shown.length, 6);
  assert.equal(hiddenCount, 4);
});

// REAL LIFE: a shopper arrives by a link for Machakos (a tiny town). It must be visible so they can see and clear it.
test('the picked chip is always shown', () => {
  const { shown, hiddenCount } = splitChips(rankChips(towns), 'machakos', 6);
  assert.equal(shown.length, 6);
  assert.ok(keys(shown).includes('machakos'));
  assert.equal(hiddenCount, 4);
  // the biggest five stay, so the row is still the busiest towns
  assert.deepEqual(keys(shown).slice(0, 5), ['nairobi', 'mombasa', 'nakuru', 'eldoret', 'thika']);
});

// REAL LIFE: a picked town that is already in the row must not be added twice or push another town out.
test('a picked chip that is already in the row changes nothing', () => {
  const ranked = rankChips(towns);
  assert.deepEqual(keys(splitChips(ranked, 'nairobi', 6).shown), keys(splitChips(ranked, '', 6).shown));
});

// REAL LIFE: 3 towns on a new marketplace: no "More" button at all.
test('a short list shows everything and no More button', () => {
  const { shown, hiddenCount } = splitChips(towns.slice(0, 3), '', 6);
  assert.equal(shown.length, 3);
  assert.equal(hiddenCount, 0);
});

// REAL LIFE: the shopper types "KIS" with caps lock on and still finds Kisumu and Kisii, not Nairobi.
test('searching ignores capital letters and extra spaces', () => {
  assert.deepEqual(keys(filterChips(towns, '  KIS ')).sort(), ['kisii', 'kisumu']);
});

// REAL LIFE: an empty search box shows the whole list; a word that matches nothing shows nothing.
test('an empty search shows everything and no match shows nothing', () => {
  assert.equal(filterChips(towns, '').length, towns.length);
  assert.equal(filterChips(towns, 'zzz').length, 0);
});

// REAL LIFE: the button words and the chip look are what shoppers read and see.
test('the button words and the chip look are right', () => {
  assert.equal(moreLabel('towns', 34), 'More towns (34)');
  assert.ok(chipClass(true).includes('bg-orange-100'));
  assert.ok(chipClass(false).includes('bg-white'));
});
