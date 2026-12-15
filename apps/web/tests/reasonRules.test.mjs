// =============================================================================
// FILE: apps/web/tests/reasonRules.test.mjs   (Week 31 Day 5, proves the shared reason rule)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/tests/reasonRules.test.md  .. the guide for this file
//   apps/web/src/lib/admin/reasonRules.js  .. the file under test
//   apps/api/src/services/adminShops.service.js  .. the API limits the numbers must equal
//   apps/web/tests/shopPlanView.test.mjs  .. the next test that builds on this rule
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Proves the written-reason rule shared by the confirm dialog and the Plan box: where the limits are, what is refused and the exact sentence shown.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   A reason is the only explanation head office leaves for a change; a screen that lets empty reasons through would produce receipts nobody can understand.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   Never loosen test 1 to make a change pass: it is what keeps the screen and the API in agreement.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: proof that 'ok' is refused and a real note is accepted, in both admin screens.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: test (plain node --test).
//
//   Flow: node --test -> import the lib file (and read source text) -> assert. No browser, no network.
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
//   1. One behaviour per test. 2. Every test has a REAL LIFE line. 3. No network.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by Run with `npm test` in apps/web before every commit that touches the admin plan screens.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   node --test tests/reasonRules.test.mjs  ->  4 pass
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Plain node:test like the other web tests, so the whole suite runs with one command.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   Run with `npm test` in apps/web before every commit that touches the admin plan screens.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: fast and exact. Cost: wiring tests read source text, so renaming something on purpose means updating the test.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   From apps/web: node --test tests/reasonRules.test.mjs
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: same four tests for a cancellation note.
//
//   2. School fee tracker: same, for a fee waiver note.
//
//   Copy checklist: copy reasonRules.js and this test, adjust the numbers, run it. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   How to use this when a test fails: read the test name as a sentence, find its REAL LIFE line.
//   Test 1 fails: the limits differ from the API. Make them equal in the same commit.
//   Test 2, 3 or 4 fails: the rule in reasonRules.js changed; fix the code, not the test.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   Four tests: same as the API, refused cases, accepted cases, too long.
//
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REASON_MIN, REASON_MAX, reasonError } from '../src/lib/admin/reasonRules.js';

// WHAT THIS IS: read a file from the API app as text, so we can check the web numbers equal the API numbers.
const apiSrc = (p) => readFileSync(new URL('../../api/' + p, import.meta.url), 'utf8');

// REAL LIFE: if the limits here differ from the API, the screen blocks good reasons or lets bad ones through to a 400.
test('1. the limits equal the API limits (5 and 500)', () => {
  const api = apiSrc('src/services/adminShops.service.js');
  assert.match(api, new RegExp(`const REASON_MIN = ${REASON_MIN};`));
  assert.match(api, new RegExp(`const REASON_MAX = ${REASON_MAX};`));
});

// REAL LIFE: typing "ok" or only spaces as the reason must be stopped with a sentence the admin understands.
test('2. empty, spaces, not text and too short are all refused with the same sentence', () => {
  const sentence = 'Please write a reason of at least 5 characters.';
  for (const bad of ['', '     ', 'ok', 'abcd', undefined, null, 42]) assert.equal(reasonError(bad), sentence);
});

// REAL LIFE: a normal reason such as the M-Pesa payment note must pass, including at exactly the shortest length.
test('3. a good reason passes, also at exactly 5 characters', () => {
  assert.equal(reasonError('Paid KES 499 by M-Pesa'), '');
  assert.equal(reasonError('12345'), '');
  assert.equal(reasonError('  12345  '), '');
});

// REAL LIFE: a pasted essay past the box limit must be stopped here, not by an API error.
test('4. a reason longer than the limit is refused', () => {
  assert.equal(reasonError('a'.repeat(REASON_MAX)), '');
  assert.match(reasonError('a'.repeat(REASON_MAX + 1)), /under 500 characters/);
});
