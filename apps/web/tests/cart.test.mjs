// ═══════════════════════════════════════════════════════════
// FILE: apps/web/tests/cart.test.mjs
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Pins down the basket rules, especially the new size-aware lines: the same product in two sizes is two lines.
//
// WHY IMPORTANT
//   The basket is what the customer is about to pay for. A merge bug here means a wrong total or a wrong item.
//
// DANGER (what breaks without it)
//   A change could merge two sizes into one line, or leave a size behind when another is removed, with nothing to warn you.
//
// WHAT IT SOLVES
//   18 checks of lib/cart.js (add, quantity, remove, counts, total, the checkout items, loading old baskets).
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure core (plain functions) with plain `node --test`: no
//   browser, no React, milliseconds to run.
//
// RULES
//   Imports end in .js so plain Node can load them. One behaviour per test,
//   named in plain words so a failure reads like a sentence.
//
// PRACTICAL EXAMPLE
//   addItem(b, {id:'p', variantId:'m'}) twice -> one line of 2; with variantId 'l' -> a second line
//
// DECISIONS
//   Small hand-made products and baskets (no fixtures) so each test shows its
//   whole story in a few lines.
//
// WHERE USED
//   `npm test` in apps/web.
//
// TRADEOFFS
//   + Instant and exact. - Does not draw anything; the component checks and
//     the page build cover the drawing.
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
//        - Everything under test comes from the one basket file
//          (lib/cart.js). No browser is needed because these are plain
//          functions on plain lists.
//        - A product with no sizes: a KES 80 soda. Prices are in cents
//          (8000).
//        - A small factory: the same dress in any size. dress('v-m','M') is
//          the M, dress('v-l','L') the L. Lets tests build two sizes of ONE
//          product in one line.
//   2. THE CHECKS: each test() below is one sentence about how the app
//      must behave. Above every test a "REAL LIFE" line says what that
//      means for a real shopper or shop owner, in plain words.
//   3. IF ONE FAILS: the test name reads like a sentence, so read it,
//      then read the REAL LIFE line above it to see what would break.
// ═══════════════════════════════════════════════════════════

import test from 'node:test';
import assert from 'node:assert/strict';
// WHAT THIS IS: Everything under test comes from the one basket file (lib/cart.js). No browser is
//   needed because these are plain functions on plain lists.
import {
  MAX_QUANTITY,
  MAX_LINES,
  lineKey,
  hasLine,
  addItem,
  setQuantity,
  removeItem,
  quantityOf,
  cartCount,
  cartTotalCents,
  toCheckoutItems,
  loadCart,
} from '../src/lib/cart.js';

// WHAT THIS IS: A product with no sizes: a KES 80 soda. Prices are in cents (8000).
const SODA = { id: 'p-soda', name: 'Soda', price_cents: 8000, image_url: null };
// WHAT THIS IS: A small factory: the same dress in any size. dress('v-m','M') is the M,
//   dress('v-l','L') the L. Lets tests build two sizes of ONE product in one line.
const dress = (variantId, variantLabel) => ({
  id: 'p-dress', name: 'Dress', price_cents: 250000, image_url: 'https://a/d.jpg', variantId, variantLabel,
});

// REAL LIFE: The line's name tag. No size: the product id alone, so old saved baskets still
//   match. With a size: 'product:size', so M and L get different tags.
test('lineKey: just the product id without a size, "product:size" with one', () => {
  assert.equal(lineKey('p'), 'p');
  assert.equal(lineKey('p', null), 'p');
  assert.equal(lineKey('p', 'v'), 'p:v');
});

// REAL LIFE: First tap of Add puts one soda in the basket, with no size.
test('addItem: a new product is a line of 1, with no size', () => {
  const b = addItem([], SODA);
  assert.equal(b.length, 1);
  assert.equal(b[0].quantity, 1);
  assert.equal(b[0].variantId, null);
  assert.equal(b[0].variantLabel, '');
});

// REAL LIFE: Tapping Add twice on the soda makes quantity 2, not two separate lines (behaviour
//   from before sizes, kept).
test('addItem: the same product again raises the quantity (old behaviour kept)', () => {
  let b = addItem([], SODA);
  b = addItem(b, SODA);
  assert.equal(b.length, 1);
  assert.equal(b[0].quantity, 2);
});

// REAL LIFE: The core new rule: a dress in M and a dress in L are two lines, because the shop
//   must pack two different sizes.
test('addItem: two sizes of one product are two lines', () => {
  let b = addItem([], dress('v-m', 'M'));
  b = addItem(b, dress('v-l', 'L'));
  assert.equal(b.length, 2);
  assert.deepEqual(b.map((l) => l.variantLabel), ['M', 'L']);
});

// REAL LIFE: Adding L twice raises only L. M stays at 1.
test('addItem: the same size again raises that line only', () => {
  let b = addItem([], dress('v-m', 'M'));
  b = addItem(b, dress('v-l', 'L'));
  b = addItem(b, dress('v-l', 'L'));
  assert.deepEqual(b.map((l) => l.quantity), [1, 2]);
});

// REAL LIFE: Stops at 50 per line and 30 lines. Protects the server, the screen and the M-Pesa
//   total from silly numbers.
test('addItem: never past the quantity limit, and never a 31st line', () => {
  let b = [{ ...addItem([], SODA)[0], quantity: MAX_QUANTITY }];
  b = addItem(b, SODA);
  assert.equal(b[0].quantity, MAX_QUANTITY);
  let full = [];
  for (let i = 0; i < MAX_LINES; i += 1) full = addItem(full, { ...SODA, id: `p${i}` });
  assert.equal(addItem(full, { ...SODA, id: 'extra' }).length, MAX_LINES);
});

// REAL LIFE: Functions return a NEW list and leave the old one alone. React relies on this to
//   notice that something changed.
test('addItem: does not change the old list', () => {
  const before = addItem([], SODA);
  addItem(before, SODA);
  assert.equal(before[0].quantity, 1);
});

// REAL LIFE: Buy now asks 'is this size already in the basket?' so it never adds it a second
//   time.
test('hasLine: knows the product with and without a size', () => {
  const b = addItem([], dress('v-m', 'M'));
  assert.equal(hasLine(b, 'p-dress', 'v-m'), true);
  assert.equal(hasLine(b, 'p-dress', 'v-l'), false);
  assert.equal(hasLine(b, 'p-dress'), false);
});

// REAL LIFE: Setting L to 4 must not touch M. Like changing one row on a receipt.
test('setQuantity: changes only the named size', () => {
  let b = addItem([], dress('v-m', 'M'));
  b = addItem(b, dress('v-l', 'L'));
  b = setQuantity(b, 'p-dress', 4, 'v-l');
  assert.deepEqual(b.map((l) => l.quantity), [1, 4]);
});

// REAL LIFE: Quantity 0 removes just that size; typing 9999 is trimmed to the limit.
test('setQuantity: 0 removes that size only; a huge number stops at the limit', () => {
  let b = addItem([], dress('v-m', 'M'));
  b = addItem(b, dress('v-l', 'L'));
  assert.equal(setQuantity(b, 'p-dress', 0, 'v-m').length, 1);
  assert.equal(setQuantity(b, 'p-dress', 9999, 'v-m')[0].quantity, MAX_QUANTITY);
});

// REAL LIFE: Remove on M leaves L in the basket.
test('removeItem: takes out one size and leaves the other', () => {
  let b = addItem([], dress('v-m', 'M'));
  b = addItem(b, dress('v-l', 'L'));
  b = removeItem(b, 'p-dress', 'v-m');
  assert.deepEqual(b.map((l) => l.variantLabel), ['L']);
});

// REAL LIFE: Products with no sizes still work when no size is passed, so the older screens do
//   not break.
test('removeItem and setQuantity without a size still work for unsized products', () => {
  let b = addItem([], SODA);
  b = setQuantity(b, 'p-soda', 3);
  assert.equal(b[0].quantity, 3);
  assert.equal(removeItem(b, 'p-soda').length, 0);
});

// REAL LIFE: How many of this size are in the basket? Used for the small - 1 + control on the
//   card.
test('quantityOf: counts per size, and 0 when absent', () => {
  let b = addItem([], dress('v-m', 'M'));
  b = addItem(b, dress('v-m', 'M'));
  assert.equal(quantityOf(b, 'p-dress', 'v-m'), 2);
  assert.equal(quantityOf(b, 'p-dress', 'v-l'), 0);
  assert.equal(quantityOf(b, 'nope'), 0);
});

// REAL LIFE: The basket bar numbers: 3 items, and 2 dresses (2 x 2,500) plus a soda 80 = KES
//   5,080, added across sizes.
test('cartCount and cartTotalCents add up across sizes', () => {
  let b = addItem([], dress('v-m', 'M'));
  b = addItem(b, dress('v-l', 'L'));
  b = addItem(b, SODA);
  assert.equal(cartCount(b), 3);
  assert.equal(cartTotalCents(b), 250000 * 2 + 8000);
});

// REAL LIFE: At checkout the server gets only product id and quantity. Sizes of one dress are
//   added together (1 M + 2 L = 3). No prices are sent; the server uses its own.
// (Batch 2, Week 30 Day 3) The next two tests were CHANGED ON PURPOSE. They used to say
// "sizes of one product are added together". The server now needs the size of every line
// (safe stock: each size is its own stock and price), so the website sends one entry per size.
// REAL LIFE: the order slip says "dress M x1" and "dress L x2", not "3 dresses".
test('toCheckoutItems: one entry per basket line, each size with its variantId, no prices', () => {
  let b = addItem([], dress('v-m', 'M'));
  b = addItem(b, dress('v-l', 'L'));
  b = addItem(b, dress('v-l', 'L'));
  b = addItem(b, SODA);
  assert.deepEqual(toCheckoutItems(b), [
    { productId: 'p-dress', variantId: 'v-m', quantity: 1 },
    { productId: 'p-dress', variantId: 'v-l', quantity: 2 },
    { productId: 'p-soda', quantity: 1 },
  ]);
});

// REAL LIFE: 40 M + 40 L would be 80, but the server accepts 50 per product, so it is trimmed to
//   50.
test('toCheckoutItems: the quantity of one line is capped at the server limit', () => {
  // REAL LIFE: a corrupted saved basket says 90 of one size; the server refuses more than 50.
  const b = [
    { productId: 'p', name: 'x', priceCents: 1, imageUrl: null, variantId: 'a', variantLabel: 'A', quantity: 90 },
    { productId: 'p', name: 'x', priceCents: 1, imageUrl: null, variantId: 'b', variantLabel: 'B', quantity: 40 },
  ];
  assert.deepEqual(toCheckoutItems(b), [
    { productId: 'p', variantId: 'a', quantity: MAX_QUANTITY },
    { productId: 'p', variantId: 'b', quantity: 40 },
  ]);
});

// REAL LIFE: a product with no named sizes has no size to send. The key must be ABSENT (not
// null), so the server treats it exactly like a basket from before sizes existed.
test('toCheckoutItems: a line with no size has no variantId key at all', () => {
  const [item] = toCheckoutItems(addItem([], SODA));
  assert.equal('variantId' in item, false);
  assert.deepEqual(item, { productId: 'p-soda', quantity: 1 });
});

// REAL LIFE: The server renders pages without a browser or saved basket. This proves loadCart
//   returns an empty basket instead of crashing.
test('loadCart is safe outside a browser: an empty basket, no crash', () => {
  assert.deepEqual(loadCart('any-shop'), []);
});
