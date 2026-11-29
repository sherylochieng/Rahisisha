// =============================================================================
// FILE: apps/web/tests/buttonStyles.test.mjs   (Week 30 Day 3, Products page, step 2b)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/buttonStyles.test.md  (its guide)
//   apps/web/src/components/owner/buttonStyles.js  (the file under test)
//   apps/web/package.json  (npm test runs node --test)
//
// WHY THIS FILE EXISTS
//   Pins down that every full-size action button on the Products page has exactly the same size, and that Share on WhatsApp stays the brand orange.
//
// WHY IMPORTANT
//   You asked for equal-size buttons; this is the check that keeps them equal when someone restyles one.
//
// DANGER (what breaks without it)
//   Without it, one edited class would make a button a different size and the row would look untidy again, with every other test green.
//
// WHAT IT SOLVES
//   6 checks: same size words on every full-size kind, exactly one width and height, greyed-out is the same size, primary is orange (not green), buttonClass picks the right look, only the small button differs.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the single source of truth for a design rule once, instantly.
//
// RULES
//   Plain `node --test`; imports end in .js; REAL LIFE comment above every test; WHAT THIS IS above fixtures.
//
// PRACTICAL EXAMPLE
//   BTN.neutral and BTN.dark both contain `w-[150px]` and `h-9`.
//
// DECISIONS
//   Check the class words, not pixels: we cannot measure a screen here, but the class words are what decide the size.
//
// WHERE USED
//   `npm test` in apps/web, and CI.
//
// TRADEOFFS
//   + Instant. - Does not look at the real screen (you do, once, in the browser).
//
// HOW TO USE
//   cd apps/web ; node --test tests/buttonStyles.test.mjs
//
// WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE line above it, fix the class words in buttonStyles.js (never the test to match a bug).
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   1. THE TOOLS: imports and ready-made lists (WHAT THIS IS lines).
//   2. THE CHECKS: each test() is one sentence with a REAL LIFE line above it.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import { BTN, buttonClass } from '../src/components/owner/buttonStyles.js';

// WHAT THIS IS: the kinds that must be exactly the same size (everything but the small attention button).
const FULL_SIZE = ['neutral', 'primary', 'dark', 'danger', 'off'];

// WHAT THIS IS: the width/height words that decide the size of a full-size button.
const SIZE_WORDS = ['h-9', 'w-[150px]', 'box-border', 'whitespace-nowrap', 'rounded-lg'];

// REAL LIFE: you asked for every action button to be the same size; a button with a different size looks untidy.
test('1. every full-size button has the same size words', () => {
  for (const kind of FULL_SIZE) {
    for (const word of SIZE_WORDS) {
      assert.ok(BTN[kind].split(' ').includes(word), `${kind} is missing ${word}`);
    }
  }
});

// REAL LIFE: a button with TWO width classes (say w-[150px] and w-[170px]) is secretly a different size.
test('2. every full-size button has exactly one width and one height', () => {
  for (const kind of FULL_SIZE) {
    const words = BTN[kind].split(' ');
    assert.equal(words.filter((w) => /^w-/.test(w)).length, 1, `${kind} has more than one width`);
    assert.equal(words.filter((w) => /^h-/.test(w)).length, 1, `${kind} has more than one height`);
  }
});

// REAL LIFE: a greyed-out Copy link on a hidden product must not change the row's size.
test('3. the greyed-out button is the same size as the others', () => {
  assert.ok(BTN.off.includes('h-9') && BTN.off.includes('w-[150px]'));
});

// REAL LIFE: the Share on WhatsApp button stays the project orange, never green.
test('4. the primary button is the brand orange', () => {
  assert.ok(BTN.primary.includes('bg-brand-orange'));
  assert.ok(!BTN.primary.includes('green'));
});

// REAL LIFE: when sharing is not allowed the owner sees the greyed look, not a clickable button.
test('5. buttonClass gives the asked look when allowed and the greyed look when not', () => {
  assert.equal(buttonClass('neutral'), BTN.neutral);
  assert.equal(buttonClass('neutral', true), BTN.neutral);
  assert.equal(buttonClass('primary', false), BTN.off);
});

// REAL LIFE: the small attention button is the only one allowed to differ in size.
test('6. only the small button has a different size', () => {
  assert.ok(BTN.small.includes('w-[130px]') && BTN.small.includes('h-8'));
  assert.ok(!BTN.small.includes('w-[150px]'));
});
