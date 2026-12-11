// =============================================================================
// FILE: apps/api/tests/signupSource.test.js   (Week 31 Day 5, proves the joined-from word is cleaned safely)
// =============================================================================
//
// RELATED FILES
//
//   apps/api/docs/tests/signupSource.test.md  .. the guide for this file
//   apps/api/src/utils/signupSource.js  .. the file tested here
//   apps/api/tests/signup-source.test.js  .. proves the word is saved by a real signup
//   apps/api/tests/adminShops.source.test.js  .. proves the admin filter
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Proves that the cleaner keeps good words and turns every bad value into null without ever throwing.
//   Real life: next month someone adds a new channel word and a rule change would drop it; test 1 fails first.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   The word feeds a database column and the admin pages. A cleaner that throws or lets rubbish through turns marketing tracking into signup failures.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If these tests fail and are ignored, real sellers can be refused at signup because of a strange link.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: a messaging app adds odd text to the poster link. Test 2 and 3 prove the signup would still work.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: test (API, jest).
//
//   Flow: cleanSource -> value -> this test checks the answer.
//
//   Pure: no database, so it runs in milliseconds.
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
//   1. One test per promise.
//
//   2. Bad values are listed so a new bad value is easy to add.
//
//   3. Never connect to the database here.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by npm test in apps/api.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   cd apps/api; npx jest tests/signupSource.test.js
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   A pure test versus testing only through signup: the pure test finds the fault in the cleaner at once, and the signup test proves the wiring.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   npm test in apps/api.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: fast and exact. Cost: it does not prove the database accepts the words; signup-source.test.js does.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   Run: npx jest tests/signupSource.test.js. If one fails, read its name as a sentence and open the guide.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Any project that accepts a tag from a link: copy this test with the cleaner.
//
//   2. A booking app: add your channel words to test 1.
//
//   Copy checklist: copy signupSource.js and this file, first test: npx jest tests/signupSource.test.js. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Test 1 fails: the cleaner no longer keeps clean words (check the pattern).
//   Test 2 fails: an unsafe word got through; check SOURCE_RE.
//   Test 3 fails: a non-text value throws; check the typeof line.
//   Test 4 fails: 'none' became usable as a source.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   Each test hands the cleaner values and checks the answer.
//
// =============================================================================
import { cleanSource, SOURCE_MAX, SOURCE_NONE } from '../src/utils/signupSource.js';

// REAL LIFE: if this fails, a clean word from a poster link is thrown away and you stop seeing which shops the posters bring.
test('1. a clean word is kept, trimmed and made lowercase', () => {
  expect(cleanSource('poster')).toBe('poster');
  expect(cleanSource('  Poster ')).toBe('poster');
  expect(cleanSource('whatsapp-link')).toBe('whatsapp-link');
  expect(cleanSource('agent_12')).toBe('agent_12');
});

// REAL LIFE: if this fails, rubbish from a edited link reaches the database and a real signup turns into a 500 error.
test('2. unsafe or oversized words give null instead of an error', () => {
  for (const bad of ['', '   ', 'Poster!!', 'two words', '<script>', "poster'; drop table tenants;--", 'é', 'x'.repeat(SOURCE_MAX + 1)]) {
    expect(cleanSource(bad)).toBeNull();
  }
  expect(cleanSource('x'.repeat(SOURCE_MAX))).toBe('x'.repeat(SOURCE_MAX));
});

// REAL LIFE: if this fails, a strange value from the browser (a number, a list, nothing) makes signup throw and a new seller is turned away.
test('3. anything that is not text gives null and never throws', () => {
  for (const odd of [undefined, null, 42, true, {}, [], ['poster'], () => 'poster']) {
    expect(() => cleanSource(odd)).not.toThrow();
    expect(cleanSource(odd)).toBeNull();
  }
});

// REAL LIFE: if this fails, the admin cannot tell "shops with no source" from a source that happens to be called none.
test('4. the reserved filter word none is never a source', () => {
  expect(SOURCE_NONE).toBe('none');
  expect(cleanSource('none')).toBeNull();
  expect(cleanSource(' NONE ')).toBeNull();
});

// REAL LIFE: if this fails, the API and the database disagree on the length, and a word the API keeps is refused by the CHECK.
test('5. the length limit is 30, the same as the database rule', () => {
  expect(SOURCE_MAX).toBe(30);
});
