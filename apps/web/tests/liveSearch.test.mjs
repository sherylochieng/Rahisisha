// =============================================================================
// FILE: apps/web/tests/liveSearch.test.mjs   (Week 30 Day 3, marketplace live search)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/liveSearch.test.md  (its guide, includes "how to use this when a test fails")
//   apps/web/src/lib/liveSearch.js  (the file under test)
//   apps/web/src/hooks/useLiveSearch.js  (the hook that uses those rules)
//
// WHY THIS FILE EXISTS
//   Pins the two rules that keep live search from flooding the database and from wiping the shopper's filters.
//
// WHY IMPORTANT
//   A wrong rule here means either a search on every key press (slow database for every shop) or filters silently lost.
//
// DANGER
//   Without it, a change to the minimum length or the "already searched" check could pass unnoticed and only show up as a
//   slow marketplace during a busy hour.
//
// WHAT IT SOLVES
//   8 one-sentence checks: unchanged word, emptied box, one letter, two letters, spaces, the delay and minimum numbers,
//   filters kept, the Show more bookmark dropped.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure core with plain data; the hook and the box are thin shells.
//
// RULES
//   Imports end in .js. Each test has a REAL LIFE comment.
//
// DECISIONS
//   Plain node --test: the timing parts (debounce, transition) are checked by hand in the browser.
//
// WHERE USED
//   `npm test` in apps/web and CI.
//
// TRADEOFFS
//   Fast and simple, but the typing timing itself is not automated here.
//
// EXPLAINED PIECE BY PIECE
//   One test per rule; the helper-free style keeps each test readable on its own.
//
// HOW TO USE
//   cd apps/web && npm test
//
// REUSE IN FUTURE PROJECTS
//   Salon app or farm market: change the address writers in liveSearch.js and the expected addresses here.
//   First one to run: "it never searches for the word already in the address".
//
// WHEN A TEST FAILS
//   Read the name as a sentence, find the REAL LIFE line, fix liveSearch.js first.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIVE_SEARCH_DELAY_MS, LIVE_SEARCH_MIN_CHARS, liveSearchHref, shouldRunLiveSearch } from '../src/lib/liveSearch.js';

// REAL LIFE: the answer for "dress" arrives and the page re-renders; it must not start another search for "dress".
test('it never searches for the word already in the address', () => {
  assert.equal(shouldRunLiveSearch('dress', 'dress'), false);
  assert.equal(shouldRunLiveSearch(' dress ', 'dress'), false);
});

// REAL LIFE: the shopper deletes the word to start again; the list must go back to everything.
test('emptying the box searches, to clear the word', () => {
  assert.equal(shouldRunLiveSearch('', 'dress'), true);
  assert.equal(shouldRunLiveSearch('   ', 'dress'), true);
  assert.equal(shouldRunLiveSearch('', ''), false);
});

// REAL LIFE: one letter matches almost every shop and costs the database the most.
test('one letter is not searched, two letters are', () => {
  assert.equal(shouldRunLiveSearch('d', ''), false);
  assert.equal(shouldRunLiveSearch('dr', ''), true);
});

// REAL LIFE: spaces around the word are not part of it.
test('spaces around the word are ignored', () => {
  assert.equal(shouldRunLiveSearch('  d  ', ''), false);
  assert.equal(shouldRunLiveSearch('  dr  ', ''), true);
});

// REAL LIFE: these two numbers protect the database; changing them should be a deliberate decision.
test('the pause is 400 ms and the shortest word is 2 letters', () => {
  assert.equal(LIVE_SEARCH_DELAY_MS, 400);
  assert.equal(LIVE_SEARCH_MIN_CHARS, 2);
});

// REAL LIFE: Nairobi and Verified only are picked; typing must not wipe them.
test('the address for a typed word keeps the other filters', () => {
  assert.equal(liveSearchHref('/shops', { town: 'nairobi', verified: true }, ' dress '), '/shops?q=dress&town=nairobi&verified=1');
  assert.equal(liveSearchHref('/explore', { category: 'shoes', sort: 'price_asc' }, 'red'), '/explore?q=red&category=shoes&sort=price_asc');
});

// REAL LIFE: a new word starts from the first page; an old Show more bookmark would point into the wrong list.
test('a new search drops the old Show more bookmark', () => {
  assert.equal(liveSearchHref('/shops', { cursor: 'abc', q: 'old' }, 'new'), '/shops?q=new');
});

// REAL LIFE: clearing the box gives the clean page address, no empty q=.
test('an empty word gives the clean address', () => {
  assert.equal(liveSearchHref('/shops', { q: 'dress' }, ''), '/shops');
  assert.equal(liveSearchHref('/explore', { q: 'dress' }, ''), '/explore');
});
