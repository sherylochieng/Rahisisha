// ═══════════════════════════════════════════════════════════
// FILE: apps/web/tests/productHref.test.mjs
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Pins down the address of the product page so a typo never ships a
//   broken link on every shop card.
//
// WHY IMPORTANT
//   Every card links through productHref. If it is wrong, no shopper can
//   open a product.
//
// DANGER (what breaks without it)
//   A renamed route folder or a changed shape would break every link while
//   all other tests stay green.
//
// WHAT IT SOLVES
//   4 checks: the normal address, encoding of odd characters, and that the
//   two parts stay separate.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the single source of truth for addresses once, not on every screen.
//
// RULES
//   Plain `node --test` (no extra tools); imports end in .js.
//
// PRACTICAL EXAMPLE
//   productHref('brio', 'abc') -> '/shop/brio/p/abc'
//
// DECISIONS
//   Tests describe behaviour in plain words so a failure reads like a sentence.
//
// WHERE USED
//   `npm test` in apps/web.
//
// TRADEOFFS
//   + Instant. - Does not click a real link (the page build does that).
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
//        - The one function under test. Every shop card and the basket use
//          this same function, so testing it once covers every link.
//   2. THE CHECKS: each test() below is one sentence about how the app
//      must behave. Above every test a "REAL LIFE" line says what that
//      means for a real shopper or shop owner, in plain words.
//   3. IF ONE FAILS: the test name reads like a sentence, so read it,
//      then read the REAL LIFE line above it to see what would break.
// ═══════════════════════════════════════════════════════════

import test from 'node:test';
import assert from 'node:assert/strict';
// WHAT THIS IS: The one function under test. Every shop card and the basket use this same function,
//   so testing it once covers every link.
import { productHref } from '../src/lib/productHref.js';

// REAL LIFE: Like checking a street address is written 'Number, Street, Town': the normal case, a
//   shop slug and a product id give the right path.
test('builds /shop/<slug>/p/<id>', () => {
  assert.equal(productHref('brio-hardware', 'abc-123'), '/shop/brio-hardware/p/abc-123');
});

// REAL LIFE: Real ids are long UUIDs (letters, digits, dashes). Proves they pass through
//   untouched, so the page can find the product.
test('a real product id is kept as it is', () => {
  const id = '4f0c0f9e-1b2a-4c3d-8e9f-0a1b2c3d4e5f';
  assert.equal(productHref('shop', id), `/shop/shop/p/${id}`);
});

// REAL LIFE: A shop name or id with a space, slash or ? could send the shopper to the wrong page.
//   Encoding makes them harmless, like putting a sealed envelope inside a bigger one.
test('odd characters are encoded, so they cannot break out of the path', () => {
  assert.equal(productHref('a b', 'x/y?z'), '/shop/a%20b/p/x%2Fy%3Fz');
});

// REAL LIFE: Splits the address on '/' and checks every piece sits in its slot: shop, slug, p,
//   id. Catches a swapped order that still looks almost right.
test('slug and id stay in their own places', () => {
  const parts = productHref('s', 'i').split('/');
  assert.deepEqual(parts, ['', 'shop', 's', 'p', 'i']);
});
