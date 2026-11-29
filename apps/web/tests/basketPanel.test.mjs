// ═══════════════════════════════════════════════════════════
// FILE: apps/web/tests/basketPanel.test.mjs
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Pins down the small rules behind the basket panel: line totals, the
//   "1 item / 3 items" words, names with sizes, and what the − and + buttons do.
//
// WHY IMPORTANT
//   The shopper reads these just before paying. A wrong total, or a "−" that
//   removes when it should reduce, costs trust.
//
// DANGER (what breaks without it)
//   A change could make "−" at 1 do nothing, or let "+" pass the limit of 50
//   that the server refuses.
//
// WHAT IT SOLVES
//   9 checks of lib/basketPanel.js.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure core with plain `node --test`: no browser, milliseconds.
//
// RULES
//   Imports end in .js. One behaviour per test, named in plain words.
//
// PRACTICAL EXAMPLE
//   minusAction({ quantity: 1 }) must be 'remove'; { quantity: 3 } must be 'reduce'.
//
// DECISIONS
//   Hand-made lines (no fixtures) so each test shows its whole story.
//
// WHERE USED
//   `npm test` in apps/web.
//
// TRADEOFFS
//   + Instant. - Does not draw the panel (the component checks do).
//
// HOW TO USE
//   cd apps/web ; npm test
// ═══════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE (how to read this file, in simple words)
// ═══════════════════════════════════════════════════════════
//
//   Read it top to bottom, like a story:
//   1. THE TOOLS (imports and helpers): what we borrow and the ready-made
//      pretend data each test starts from.
//        - The five small helpers the basket sheet uses to show each line.
//        - The real limit (50) is imported, not typed again here, so if the
//          limit changes this test follows it (DRY).
//        - One ready-made basket line: 2 Ankara dresses, size M, KES 2,500
//          each (prices are stored in cents). Reused so each test stays
//          short.
//   2. THE CHECKS: each test() below is one sentence about how the app
//      must behave. Above every test a "REAL LIFE" line says what that
//      means for a real shopper or shop owner, in plain words.
//   3. IF ONE FAILS: the test name reads like a sentence, so read it,
//      then read the REAL LIFE line above it to see what would break.
// ═══════════════════════════════════════════════════════════

import test from 'node:test';
import assert from 'node:assert/strict';
// WHAT THIS IS: The five small helpers the basket sheet uses to show each line.
import { lineTotalCents, itemsLabel, lineName, minusAction, plusDisabled } from '../src/lib/basketPanel.js';
// WHAT THIS IS: The real limit (50) is imported, not typed again here, so if the limit changes this
//   test follows it (DRY).
import { MAX_QUANTITY } from '../src/lib/cart.js';

// WHAT THIS IS: One ready-made basket line: 2 Ankara dresses, size M, KES 2,500 each (prices are
//   stored in cents). Reused so each test stays short.
const LINE = { name: 'Ankara dress', variantLabel: 'M', priceCents: 250000, quantity: 2 };

// REAL LIFE: Price times quantity: 2 dresses at 2,500 shows 5,000. This is the number the shopper
//   reads before paying.
test('lineTotalCents: price times quantity, in cents', () => {
  assert.equal(lineTotalCents(LINE), 500000);
  assert.equal(lineTotalCents({ priceCents: 8000, quantity: 1 }), 8000);
});

// REAL LIFE: '1 item' vs '3 items'. Small words, but a wrong 'item(s)' looks careless on a
//   payment screen.
test('itemsLabel: "1 item" for one, "N items" otherwise', () => {
  assert.equal(itemsLabel(1), '1 item');
  assert.equal(itemsLabel(3), '3 items');
  assert.equal(itemsLabel(0), '0 items');
});

// REAL LIFE: The shopper sees 'Ankara dress, M' so they know which size they are paying for.
test('lineName: adds the size after a comma', () => {
  assert.equal(lineName(LINE), 'Ankara dress, M');
});

// REAL LIFE: A soda has no size. It must show 'Soda', not 'Soda, ' with a dangling comma.
test('lineName: no size (or an empty one) gives just the name', () => {
  assert.equal(lineName({ name: 'Soda' }), 'Soda');
  assert.equal(lineName({ name: 'Soda', variantLabel: '' }), 'Soda');
});

// REAL LIFE: At 2 or more, tapping the minus button lowers the quantity by one.
test('minusAction: reduces above 1', () => {
  assert.equal(minusAction({ quantity: 2 }), 'reduce');
  assert.equal(minusAction({ quantity: 50 }), 'reduce');
});

// REAL LIFE: At 1, the minus button takes the item out. Matches what a shopper expects when they
//   tap minus on the last one.
test('minusAction: removes the line at 1', () => {
  assert.equal(minusAction({ quantity: 1 }), 'remove');
});

// REAL LIFE: Defensive: if old saved data holds 0, the minus still removes it instead of making
//   -1.
test('minusAction: a broken quantity of 0 also removes', () => {
  assert.equal(minusAction({ quantity: 0 }), 'remove');
});

// REAL LIFE: The plus button greys out at the limit (50) so the shopper is stopped on screen, not
//   by a server error at checkout.
test('plusDisabled: false below the limit, true at it', () => {
  assert.equal(plusDisabled({ quantity: 1 }), false);
  assert.equal(plusDisabled({ quantity: MAX_QUANTITY - 1 }), false);
  assert.equal(plusDisabled({ quantity: MAX_QUANTITY }), true);
});

// REAL LIFE: A tripwire: the server refuses more than 50, so if either number changes alone this
//   fails loudly.
test('the limit matches the server limit of 50', () => {
  assert.equal(MAX_QUANTITY, 50);
});
