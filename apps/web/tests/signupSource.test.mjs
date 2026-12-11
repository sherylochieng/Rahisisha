// =============================================================================
// FILE: apps/web/tests/signupSource.test.mjs   (Week 31 Day 5, proves the joined-from word is read, cleaned, remembered and labelled)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/tests/signupSource.test.md  .. the guide for this file
//   apps/web/src/lib/signupSource.js  .. the file tested here
//   apps/api/src/utils/signupSource.js  .. read by test 8 to prove the two rules match
//   apps/web/src/lib/posterView.js  .. POSTER_REF, checked by test 4
//   apps/web/tests/signupSourceWiring.test.mjs  .. checks the pages and components use it
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Proves every rule of the joined-from word on the website: reading, cleaning, remembering, forgetting, the labels, and that it equals the API rule.
//   Real life: someone shortens the pattern on one side only; test 8 fails the same day.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   A silent mismatch loses sources without any error, which is the worst kind of bug for a number you want to trust.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If these fail and are ignored, poster signups can be lost or misread and you will think posters do not work.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: a private browser window blocks storage. Test 7 proves the seller page and signup still work.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: test (plain node --test).
//
//   Flow: test -> signupSource.js with a fake notebook. No browser, no network.
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   1. Fake notebooks only.
//
//   2. One promise per test.
//
//   3. Test 8 reads the API file as text.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by npm test in apps/web.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   node --test tests/signupSource.test.mjs
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Reading the API file as text versus importing it: the website cannot import API code, so the text check is the cheapest way to keep two copies equal.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   npm test in apps/web.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: fast and exact. Cost: test 8 depends on the API file's pattern line keeping its shape.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   Run the command in PRACTICAL EXAMPLE.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Any site with a ?ref= tag: copy this test with the lib.
//
//   2. A booking app: change the poster word in tests 3 and 4.
//
//   Copy checklist: copy signupSource.js and this test, first test: node --test tests/signupSource.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Test 8 fails: the web and API patterns differ, or one file changed its pattern line; make them equal.
//   Test 7 fails: a storage action is not wrapped.
//   Test 4 fails: POSTER_REF or the filter buttons changed.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   fakeStorage and blockedStorage replace the browser notebook. Each test checks one promise.
//
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  SOURCE_FILTER_OPTIONS, SOURCE_NONE, SOURCE_QUERY_KEY, SOURCE_STORAGE_KEY,
  browserStorage, cleanSource, forgetSource, recallSource, rememberSource, sourceFromSearch, sourceLabel,
} from '../src/lib/signupSource.js';
import { POSTER_REF } from '../src/lib/posterView.js';

// WHAT THIS IS: a fake browser notebook with the same four actions as localStorage, so the tests need no browser.
function fakeStorage(start = {}) {
  const data = { ...start };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
  };
}

// WHAT THIS IS: a notebook that refuses everything, like a private window that blocks storage.
const blockedStorage = {
  getItem() { throw new Error('blocked'); },
  setItem() { throw new Error('blocked'); },
  removeItem() { throw new Error('blocked'); },
};

// REAL LIFE: if this fails, a clean word from a poster link is thrown away and posters show zero shops.
test('1. a clean word is kept, trimmed and made lowercase', () => {
  assert.equal(cleanSource('poster'), 'poster');
  assert.equal(cleanSource('  Poster '), 'poster');
  assert.equal(cleanSource('whatsapp-link'), 'whatsapp-link');
});

// REAL LIFE: if this fails, rubbish from an edited link is remembered and sent, and the API has to throw it away.
test('2. unsafe words, non-text and the reserved word none give null', () => {
  for (const bad of ['', ' ', 'two words', 'Poster!!', '<b>', 'none', ' NONE ', 'x'.repeat(31), 42, null, undefined, {}, ['poster']]) {
    assert.equal(cleanSource(bad), null);
  }
});

// REAL LIFE: if this fails, the seller page does not notice ?ref=poster, so nothing is remembered.
test('3. the source is read from the address query', () => {
  assert.equal(SOURCE_QUERY_KEY, 'ref');
  assert.equal(sourceFromSearch('?ref=poster'), 'poster');
  assert.equal(sourceFromSearch('?utm=1&ref=Poster'), 'poster');
  assert.equal(sourceFromSearch('?ref=a%20b'), null);
  assert.equal(sourceFromSearch(''), null);
  assert.equal(sourceFromSearch(undefined), null);
  assert.equal(sourceFromSearch('?other=poster'), null);
});

// REAL LIFE: if this fails, the poster QR carries one word and the seller page reads another, so no poster signup is ever counted.
test('4. the poster word is the one the poster QR carries', () => {
  assert.equal(sourceFromSearch(`?ref=${POSTER_REF}`), POSTER_REF);
  assert.ok(SOURCE_FILTER_OPTIONS.some((o) => o.value === POSTER_REF));
});

// REAL LIFE: if this fails, a seller who reads the page now and signs up later is not counted, or a bad word is written into the notebook.
test('5. a word is remembered, read back, and forgotten', () => {
  const s = fakeStorage();
  assert.equal(rememberSource(s, 'Poster'), true);
  assert.equal(s.data[SOURCE_STORAGE_KEY], 'poster');
  assert.equal(recallSource(s), 'poster');
  forgetSource(s);
  assert.equal(recallSource(s), null);
  assert.equal(rememberSource(s, '<b>'), false);
  assert.deepEqual(s.data, {});
});

// REAL LIFE: if this fails, someone who edits the notebook by hand can send any text in a signup.
test('6. a word changed by hand in the notebook is cleaned when it is read back', () => {
  assert.equal(recallSource(fakeStorage({ [SOURCE_STORAGE_KEY]: '<script>' })), null);
  assert.equal(recallSource(fakeStorage({ [SOURCE_STORAGE_KEY]: ' POSTER ' })), 'poster');
});

// REAL LIFE: if this fails, a private window that blocks storage breaks the seller page or the signup form for that visitor.
test('7. a blocked or missing notebook never throws', () => {
  assert.equal(rememberSource(blockedStorage, 'poster'), false);
  assert.equal(recallSource(blockedStorage), null);
  assert.doesNotThrow(() => forgetSource(blockedStorage));
  assert.equal(rememberSource(null, 'poster'), false);
  assert.equal(recallSource(null), null);
  assert.doesNotThrow(() => forgetSource(null));
  // On the server there is no window, so there is no notebook.
  assert.equal(browserStorage(), null);
});

// REAL LIFE: if this fails, the website keeps a word the API drops (or the reverse), and signups from posters silently lose their source.
test('8. the website rule is the same as the API rule', () => {
  const api = readFileSync(fileURLToPath(new URL('../../api/src/utils/signupSource.js', import.meta.url)), 'utf8');
  const web = readFileSync(fileURLToPath(new URL('../src/lib/signupSource.js', import.meta.url)), 'utf8');
  const re = (text) => /const SOURCE_RE = (\/\^\[a-z0-9_-\]\{1,30\}\$\/);/.exec(text)?.[1];
  assert.ok(re(api), 'the API pattern was not found');
  assert.equal(re(web), re(api));
  assert.match(api, /SOURCE_NONE = 'none'/);
  assert.equal(SOURCE_NONE, 'none');
});

// REAL LIFE: if this fails, the admin shows a blank or an ugly word instead of Poster.
test('9. labels and filter buttons', () => {
  assert.equal(sourceLabel('poster'), 'Poster');
  assert.equal(sourceLabel('whatsapp-link'), 'Whatsapp-link');
  assert.equal(sourceLabel(null), 'No source');
  assert.equal(sourceLabel('<b>'), 'No source');
  assert.deepEqual(SOURCE_FILTER_OPTIONS.map((o) => o.value), ['', 'poster', 'none']);
  assert.equal(SOURCE_FILTER_OPTIONS[0].label, 'Any');
  assert.ok(Object.isFrozen(SOURCE_FILTER_OPTIONS));
});
