// =============================================================================
// FILE: apps/web/tests/categoryPicker.test.mjs   (Week 30 Day 5, Batch C1b)
// RELATED FILES: apps/web/src/lib/categoryPicker.js (what it tests), apps/web/docs/tests/categoryPicker.test.md (guide),
//                apps/web/src/components/shared/CategoryPicker.js (the user)
// WHY THIS FILE EXISTS: which categories the box lists while she types, and what the closed box says, are plain functions.
// WHERE USED: cd apps/web && node --test tests/categoryPicker.test.mjs   Expect: 4 passed.
// WHEN SOMETHING GOES WRONG: read the REAL LIFE line above the failing test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_CATEGORIES, categoryOptions, categoryLabel } from '../src/lib/categoryPicker.js';

// WHAT THIS IS: the categories as the API sends them: named ones A to Z, then "No category".
const CATS = [
  { slug: 'mens-fashion', name: "Men's fashion", count: 5 },
  { slug: 'womens-fashion', name: "Women's fashion", count: 8 },
  { slug: 'none', name: 'No category', count: 1 },
];

// REAL LIFE: opening the box with nothing typed shows All categories first, then every category.
test('1. with nothing typed, All categories comes first then every category', () => {
  const options = categoryOptions(CATS, '');
  assert.equal(options[0], ALL_CATEGORIES);
  assert.deepEqual(options.slice(1).map((c) => c.slug), ['mens-fashion', 'womens-fashion', 'none']);
  assert.equal(categoryOptions(CATS).length, 4);
});

// REAL LIFE: typing "men" finds Men's fashion AND Women's fashion ("women" contains "men"); typing "wom" finds only Women's.
test('2. typing filters by name, case-insensitive contains', () => {
  assert.deepEqual(categoryOptions(CATS, 'MEN').map((c) => c.slug), ['mens-fashion', 'womens-fashion']);
  assert.deepEqual(categoryOptions(CATS, ' wom ').map((c) => c.slug), ['womens-fashion']);
  assert.deepEqual(categoryOptions(CATS, 'nothing'), []);
});

// REAL LIFE: a % or ? typed by the owner is plain text, never a wildcard.
test('3. symbols typed are plain text', () => {
  assert.deepEqual(categoryOptions(CATS, '%'), []);
  assert.deepEqual(categoryOptions(CATS, '?'), []);
});

// REAL LIFE: the closed box must never say "All categories" while a category filter is on.
test('4. categoryLabel is honest for all, a known slug, none and an old link', () => {
  assert.equal(categoryLabel(CATS, ''), 'All categories');
  assert.equal(categoryLabel(CATS, 'womens-fashion'), "Women's fashion");
  assert.equal(categoryLabel(CATS, 'none'), 'No category');
  assert.equal(categoryLabel([], 'none'), 'No category');
  assert.equal(categoryLabel(CATS, 'gone-aisle'), 'gone aisle');
});
