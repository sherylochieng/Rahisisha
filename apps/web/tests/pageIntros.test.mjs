// =============================================================================
// FILE: apps/web/tests/pageIntros.test.mjs   (Week 31 Day 5)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/pageIntros.test.md  .. the guide for this file
//   apps/web/src/lib/pageIntros.js  .. what this test checks (read or imported)
//   apps/web/tests/navGroups.test.mjs  .. neighbouring menu tests
//
// WHY THIS FILE EXISTS
//   Every owner page has a complete explanation; detail pages get none.
//
// WHY IMPORTANT
//   These pieces only help owners if they stay correct. A blank or wrong explanation card (for example Costs described as rent).
//
// DANGER
//   If this test is removed or weakened, a blank or wrong explanation card (for example costs described as rent). You would find out from an owner, not from a failing test.
//
// WHAT IT SOLVES
//   Real life: A blank or wrong explanation card (for example Costs described as rent).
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
//   node --test tests/pageIntros.test.mjs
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
//   Run node --test tests/pageIntros.test.mjs from apps/web.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: copy, point at its own menu or pages.
//   2. School fee tracker: same.
//   Copy checklist: this file + the lib it checks; first run: node --test tests/pageIntros.test.mjs. Rahisisha-specific: the page names. General: the checks.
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
import { introFor, introPaths, INTROS } from '../src/lib/pageIntros.js';

// WHAT THIS IS: the page file for an address.
const pageFile = (p) => new URL(`../src/app/(authed)${p}/page.js`, import.meta.url);

// REAL LIFE: a text for a page that does not exist is dead wording.
test('1. every text belongs to a real page', () => {
  for (const p of introPaths()) assert.ok(existsSync(pageFile(p)), p);
});

// REAL LIFE: an empty sentence leaves the owner with a blank card.
test('2. every text has title, what and how', () => {
  for (const p of introPaths()) {
    const t = INTROS[p];
    for (const k of ['title', 'what', 'how']) assert.ok(typeof t[k] === 'string' && t[k].length >= 10, `${p}.${k}`);
  }
});

// REAL LIFE: a new owner page added with no explanation.
test('3. the main owner pages all have a text', () => {
  for (const p of ['/dashboard', '/today', '/orders', '/inbox', '/customers', '/products', '/stock', '/sales', '/payments', '/costs', '/reports', '/reports/interest', '/setup', '/setup/buying', '/setup/payment', '/shop-profile', '/settings', '/guide']) {
    assert.ok(introFor(p), p);
  }
});

// REAL LIFE: order 12 must not show the Orders list explanation.
test('4. detail pages and unknown paths get no card', () => {
  assert.equal(introFor('/orders/12'), null);
  assert.equal(introFor('/customers/3'), null);
  assert.equal(introFor('/nothing'), null);
  assert.equal(introFor(undefined), null);
});

// REAL LIFE: some browsers add a trailing slash.
test('5. a trailing slash is the same page', () => {
  assert.equal(introFor('/costs/').path, '/costs');
  assert.equal(introFor('/costs').path, '/costs');
});

// REAL LIFE: Costs once got described as rent; it is what you PAID for a product.
test('6. the Costs text says what you paid for a product and mentions profit', () => {
  const c = introFor('/costs');
  assert.match(c.what, /paid to buy/);
  assert.match(c.how, /profit/);
});
