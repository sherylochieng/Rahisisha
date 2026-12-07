// =============================================================================
// FILE: apps/web/tests/overviewView.test.mjs   (Week 31 Day 1, Overview in the shared look)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/tests/overviewView.test.md ... this file's guide
//   - apps/web/src/lib/overviewView.js ........... the rules tested here
//   - apps/web/src/lib/theme.js .................. TONES: every tone returned must exist there
//
// WHY THIS FILE EXISTS   The tag words and colours on the Overview are rules. A plain `node --test` checks them without a browser.
// WHY IMPORTANT          A wrong tone silently shows a grey tag; a tag shown for zero makes a calm card look alarming.
// DANGER                 They pin words and tone names, not looks. Check the page by eye on a phone and a computer.
// HOW TO USE             cd apps/web && node --test tests/overviewView.test.mjs
// WHEN SOMETHING GOES WRONG   See the guide: read the test name as a sentence, find who is affected, fix the lib (not the test) unless
//                        you changed a word on purpose, then update the word here and in the guide.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { TONES } from '../src/lib/theme.js';
import {
  productStatusTag, restockTags, waitingTag, BAR_GRID, SELLERS_COLUMNS, EARNERS_COLUMNS, LATEST_COLUMNS,
} from '../src/lib/overviewView.js';

// REAL LIFE: an owner glances at "Latest products": green means on sale, grey means not published yet.
test('1. product statuses become Active (green), Draft (grey) and Archived (amber)', () => {
  assert.deepEqual(productStatusTag('active'), { text: 'Active', tone: 'green' });
  assert.deepEqual(productStatusTag('draft'), { text: 'Draft', tone: 'gray' });
  assert.deepEqual(productStatusTag('archived'), { text: 'Archived', tone: 'amber' });
});

// REAL LIFE: a status added to the API later must not make a product disappear or crash the page.
test('2. an unknown or missing status stays visible as a grey tag', () => {
  assert.deepEqual(productStatusTag('pending'), { text: 'pending', tone: 'gray' });
  assert.deepEqual(productStatusTag(undefined), { text: 'Draft', tone: 'gray' });
  assert.deepEqual(productStatusTag(''), { text: 'Draft', tone: 'gray' });
});

// REAL LIFE: changing the returned tag must never change the shared table (no shared object leaks between cards).
test('3. productStatusTag returns a fresh object each time', () => {
  const first = productStatusTag('active');
  first.text = 'changed';
  assert.equal(productStatusTag('active').text, 'Active');
});

// REAL LIFE: 3 products low and 1 gone: the owner sees an amber and a red tag, in words.
test('4. restockTags gives amber for low and red for sold out, with the numbers in words', () => {
  assert.deepEqual(restockTags(3, 1), [
    { text: '3 running low', tone: 'amber' },
    { text: '1 sold out', tone: 'red' },
  ]);
  assert.deepEqual(restockTags(2, 0), [{ text: '2 running low', tone: 'amber' }]);
  assert.deepEqual(restockTags(0, 4), [{ text: '4 sold out', tone: 'red' }]);
});

// REAL LIFE: all stocked up must look calm: no tag at all, never a red "0 sold out".
test('5. restockTags is empty when nothing is low or sold out (and for missing numbers)', () => {
  assert.deepEqual(restockTags(0, 0), []);
  assert.deepEqual(restockTags(), []);
});

// REAL LIFE: "Needs packing" appears only when an order is waiting.
test('6. waitingTag is one amber tag when something waits, and null for zero', () => {
  assert.deepEqual(waitingTag(2, 'Needs packing'), { text: 'Needs packing', tone: 'amber' });
  assert.equal(waitingTag(0, 'Needs packing'), null);
  assert.equal(waitingTag(undefined, 'Reply needed'), null);
});

// REAL LIFE: a tone that is not in the theme draws a grey tag and hides the meaning.
test('7. every tone this file can return exists in the theme', () => {
  const all = [
    productStatusTag('active'), productStatusTag('draft'), productStatusTag('archived'), productStatusTag('x'),
    ...restockTags(1, 1), waitingTag(1, 'a'),
  ];
  for (const tag of all) assert.ok(TONES[tag.tone], `no colours for tone ${tag.tone}`);
});

// REAL LIFE: the grey title bars say what each column is; the right-hand word is pushed to the right edge.
test('8. the grey title bars name two columns, the second right-aligned, and the bar shows from the small-screen breakpoint up', () => {
  for (const columns of [SELLERS_COLUMNS, EARNERS_COLUMNS, LATEST_COLUMNS]) {
    assert.equal(columns.length, 2);
    assert.equal(columns[0].label, 'Product');
    assert.equal(columns[1].align, 'right');
    assert.deepEqual(new Set(columns.map((c) => c.key)).size, 2);
  }
  assert.equal(BAR_GRID, 'sm:flex sm:justify-between');
});
