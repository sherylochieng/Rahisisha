// =============================================================================
// FILE: apps/web/tests/guideContent.test.mjs   (Week 31 Day 5)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/guideContent.test.md  .. the guide for this file
//   apps/web/src/lib/guideContent.js  .. what this test checks (read or imported)
//   apps/web/tests/navGroups.test.mjs  .. neighbouring menu tests
//
// WHY THIS FILE EXISTS
//   Every Guide step links to a real page, in order.
//
// WHY IMPORTANT
//   These pieces only help owners if they stay correct. A new owner is sent to a 404 on day one.
//
// DANGER
//   If this test is removed or weakened, a new owner is sent to a 404 on day one. You would find out from an owner, not from a failing test.
//
// WHAT IT SOLVES
//   Real life: A new owner is sent to a 404 on day one.
//
// SYSTEM DESIGN
//   Layer: test (plain node --test, no browser).
//   Flow: test -> reads or imports the real file -> asserts.
//   In: source files. Out: pass or fail. Never changes any file.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the real source, not a copy; one reason per test; fail with the name of the page or row that broke.
//
// RULES
//   - Imports end in .js.
//   - Comments are stripped before text checks so commented-out code does not count.
//   - Each test has a REAL LIFE line.
//
// WHY IT IS USED
//   Runs in npm test and before every push.
//
// PRACTICAL EXAMPLE
//   node --test tests/guideContent.test.mjs
//
// DECISIONS
//   Text-based checks for wiring (no browser needed); pure-function checks for rules.
//
// WHERE USED
//   npm test in apps/web.
//
// TRADEOFFS
//   Fast and simple; cannot see real pixels (the build and a phone check do that).
//
// HOW TO USE
//   Run node --test tests/guideContent.test.mjs from apps/web.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: copy, point at its own menu or pages.
//   2. School fee tracker: same.
//   Copy checklist: this file + the lib it checks; first run: node --test tests/guideContent.test.mjs. Rahisisha-specific: the page names. General: the checks.
//
// WHEN SOMETHING GOES WRONG
//   Read the test name as a sentence, open the file named in RELATED FILES, fix the source (not the test) unless the change was intended.
//
// EXPLAINED PIECE BY PIECE
//   Each test is a numbered rule with a REAL LIFE line saying who is hurt if it fails.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { guideSteps } from '../src/lib/guideContent.js';

// WHAT THIS IS: the page file for an address.
const pageFile = (p) => new URL(`../src/app/(authed)${p}/page.js`, import.meta.url);

// REAL LIFE: a Guide step that opens a 404 loses a new owner on day one.
test('1. every step href is a real page', () => {
  for (const s of guideSteps()) assert.ok(existsSync(pageFile(s.href)), `${s.title} -> ${s.href}`);
});

// REAL LIFE: steps read in order, so numbers must run 1..n.
test('2. steps are numbered 1 to n with title, what and cta', () => {
  guideSteps().forEach((s, i) => {
    assert.equal(s.n, i + 1);
    assert.ok(s.title && s.what && s.cta, s.title);
  });
});

// REAL LIFE: the profit step must send owners to Costs.
test('3. the guide covers set up first and the profit step opens Costs', () => {
  const g = guideSteps();
  assert.equal(g[0].href, '/setup');
  assert.ok(g.some((s) => s.href === '/costs'));
});

// REAL LIFE: callers must not be able to change the guide.
test('4. guideSteps returns copies', () => {
  const a = guideSteps();
  a[0].title = 'x';
  assert.notEqual(guideSteps()[0].title, 'x');
});
