// =============================================================================
// FILE: apps/web/tests/settingsView.test.mjs   (Week 31 Day 5)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/settingsView.test.md  .. the guide for this file
//   apps/web/src/lib/settingsView.js  .. what this test checks (read or imported)
//   apps/web/tests/navGroups.test.mjs  .. neighbouring menu tests
//
// WHY THIS FILE EXISTS
//   Settings rows must point to real pages; soon rows must not link.
//
// WHY IMPORTANT
//   These pieces only help owners if they stay correct. Owner taps a Settings row and lands on a 404.
//
// DANGER
//   If this test is removed or weakened, owner taps a settings row and lands on a 404. You would find out from an owner, not from a failing test.
//
// WHAT IT SOLVES
//   Real life: Owner taps a Settings row and lands on a 404.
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
//   node --test tests/settingsView.test.mjs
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
//   Run node --test tests/settingsView.test.mjs from apps/web.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: copy, point at its own menu or pages.
//   2. School fee tracker: same.
//   Copy checklist: this file + the lib it checks; first run: node --test tests/settingsView.test.mjs. Rahisisha-specific: the page names. General: the checks.
//
// WHEN SOMETHING GOES WRONG
//   Read the test name as a sentence, open the file named in RELATED FILES, fix the source (not the test) unless the change was intended.
//
// EXPLAINED PIECE BY PIECE
//   Each test is a numbered rule with a REAL LIFE line saying who is hurt if it fails.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { settingsGroups } from '../src/lib/settingsView.js';

// WHAT THIS IS: turns '/setup/payment' into the page file path inside the app folder.
const pageFile = (href) => new URL(`../src/app/(authed)${href}/page.js`, import.meta.url);
const icons = readFileSync(new URL('../src/components/owner/NavIcon.js', import.meta.url), 'utf8');
const rows = settingsGroups().flatMap((g) => g.rows);

// REAL LIFE: an owner taps Payment details and lands on a 404 if the address is wrong.
test('1. every linked row points to a page that exists', () => {
  const linked = rows.filter((r) => r.href);
  assert.ok(linked.length >= 5);
  for (const r of linked) assert.ok(existsSync(pageFile(r.href)), `${r.label} -> ${r.href}`);
});

// REAL LIFE: a Coming soon feature must not open a page that is not built.
test('2. soon rows have no link and linked rows are not soon', () => {
  const soon = rows.filter((r) => r.soon);
  // (Week 31 Day 5) the plan row is a real page now, so only Automatic M-Pesa is still coming soon.
  assert.deepEqual(soon.map((r) => r.key).sort(), ['auto']);
  for (const r of rows) assert.equal(Boolean(r.soon), !r.href, r.label);
});

// REAL LIFE: a missing icon draws an empty gap in the row.
test('3. every row has label, hint and a real icon', () => {
  for (const r of rows) {
    assert.ok(r.label && r.hint, r.key);
    assert.ok(icons.includes(`${r.icon}:`), `${r.key} icon ${r.icon}`);
  }
});

// REAL LIFE: the owner expects the three headings in this order.
test('4. groups are Your shop, Money, Help in order, keys unique', () => {
  assert.deepEqual(settingsGroups().map((g) => g.label), ['Your shop', 'Money', 'Help']);
  assert.equal(new Set(rows.map((r) => r.key)).size, rows.length);
});
