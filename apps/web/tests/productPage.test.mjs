// ═══════════════════════════════════════════════════════════
// FILE: apps/web/tests/productPage.test.mjs
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Pins down every decision of the public product page: photos, sizes, whether the shopper may buy, the stock note and the basket line.
//
// WHY IMPORTANT
//   These rules decide whether a shopper can pay. A wrong yes sells a sold-out size; a wrong no loses a sale.
//
// DANGER (what breaks without it)
//   A change that lets a shopper buy without choosing a size, or buy a sold-out size, would pass silently.
//
// WHAT IT SOLVES
//   29 checks of lib/productPage.js.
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
//   buyState(product, choices, null) -> { ok: false, reason: 'pick_size' }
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
//        - All the decisions of the product page and the card button live in
//          lib/productPage.js as plain functions. This file checks each
//          decision on its own.
//        - A made-up dress with three sizes: M (only 2 left), L (plenty), S
//          (sold out). The three cases a real shop has.
//        - The product around those sizes: KES 2,500, two photos (front,
//          back).
//        - The opposite case: a KES 500 mug with no photos and no sizes. Many
//          small shops sell items like this.
//   2. THE CHECKS: each test() below is one sentence about how the app
//      must behave. Above every test a "REAL LIFE" line says what that
//      means for a real shopper or shop owner, in plain words.
//   3. IF ONE FAILS: the test name reads like a sentence, so read it,
//      then read the REAL LIFE line above it to see what would break.
// ═══════════════════════════════════════════════════════════

import test from 'node:test';
import assert from 'node:assert/strict';
// WHAT THIS IS: All the decisions of the product page and the card button live in lib/productPage.js
//   as plain functions. This file checks each decision on its own.
import {
  MAX_GALLERY,
  galleryUrls,
  clampIndex,
  sizeLabel,
  heading,
  sizeChoices,
  priceFor,
  displayPrice,
  findChoice,
  buyState,
  reasonText,
  stockNote,
  basketProduct,
  cardAction,
} from '../src/lib/productPage.js';

// A product with three sizes: M (low, 2 left), L (plenty), S (sold out).
// WHAT THIS IS: A made-up dress with three sizes: M (only 2 left), L (plenty), S (sold out). The
//   three cases a real shop has.
const OPTIONS = {
  option1_name: 'Size',
  option2_name: null,
  variants: [
    { id: 'v-m', option1_value: 'M', option2_value: null, stock_label: 'low', left: 2 },
    { id: 'v-l', option1_value: 'L', option2_value: null, stock_label: 'in_stock', left: null },
    { id: 'v-s', option1_value: 'S', option2_value: null, stock_label: 'sold_out', left: null },
  ],
};
// WHAT THIS IS: The product around those sizes: KES 2,500, two photos (front, back).
const DRESS = {
  id: 'p1',
  name: 'Ankara dress',
  price_cents: 250000,
  stock_label: 'low',
  photos: [
    { url: 'https://a/front.jpg', position: 0 },
    { url: 'https://a/back.jpg', position: 1 },
  ],
  options: OPTIONS,
};
// WHAT THIS IS: The opposite case: a KES 500 mug with no photos and no sizes. Many small shops sell
//   items like this.
const MUG = { id: 'p2', name: 'Mug', price_cents: 50000, stock_label: 'in_stock', photos: [], options: { variants: [] } };

// ── PHOTOS ──
// REAL LIFE: The big photo and thumbnails follow the owner's order; the first is the cover.
test('galleryUrls: addresses in the given order', () => {
  assert.deepEqual(galleryUrls(DRESS), ['https://a/front.jpg', 'https://a/back.jpg']);
});

// REAL LIFE: Even if the server sent 5 photos, the page shows 3. The shop rule is 3 per product.
test('galleryUrls: never more than 3, even if the API sent more', () => {
  const many = { photos: [1, 2, 3, 4, 5].map((n) => ({ url: `https://a/${n}.jpg` })) };
  assert.equal(galleryUrls(many).length, MAX_GALLERY);
  assert.equal(MAX_GALLERY, 3);
});

// REAL LIFE: Broken data (null, missing url, a number) is skipped. The page shows a letter tile
//   instead of crashing.
test('galleryUrls: junk and missing lists give an empty list', () => {
  assert.deepEqual(galleryUrls(MUG), []);
  assert.deepEqual(galleryUrls({}), []);
  assert.deepEqual(galleryUrls(null), []);
  assert.deepEqual(galleryUrls({ photos: [null, {}, { url: 5 }, { url: 'https://ok' }] }), ['https://ok']);
});

// REAL LIFE: Tapping a thumbnail can never point past the last photo.
test('clampIndex: stays inside the photos', () => {
  assert.equal(clampIndex(1, 3), 1);
  assert.equal(clampIndex(-4, 3), 0);
  assert.equal(clampIndex(9, 3), 2);
});

// REAL LIFE: NaN, text or no photos at all gives photo 0, a safe default.
test('clampIndex: odd input and no photos give 0', () => {
  assert.equal(clampIndex(NaN, 3), 0);
  assert.equal(clampIndex('1', 3), 0);
  assert.equal(clampIndex(2, 0), 0);
  assert.equal(clampIndex(2, undefined), 0);
});

// ── SIZES ──
// REAL LIFE: Builds the chip text: 'M', or 'M Floral' when a product has two options.
test('sizeLabel: one value, or two joined by a space', () => {
  assert.equal(sizeLabel({ option1_value: 'M' }), 'M');
  assert.equal(sizeLabel({ option1_value: 'M', option2_value: 'Floral' }), 'M Floral');
  assert.equal(sizeLabel({}), '');
  assert.equal(sizeLabel(null), '');
});

// REAL LIFE: The title above the chips: 'Size' or 'Size, Pattern'.
test('heading: the option names above the chips', () => {
  assert.equal(heading(OPTIONS), 'Size');
  assert.equal(heading({ option1_name: 'Size', option2_name: 'Pattern' }), 'Size, Pattern');
  assert.equal(heading(null), '');
});

// REAL LIFE: Chips appear in the order the owner typed (S, M, L), and sold-out ones are marked to
//   be struck through.
test('sizeChoices: keeps the owner\'s order and marks sold out', () => {
  const c = sizeChoices(OPTIONS);
  assert.deepEqual(c.map((x) => x.label), ['M', 'L', 'S']);
  assert.deepEqual(c.map((x) => x.soldOut), [false, false, true]);
});

// REAL LIFE: Only a nearly-gone size gets a number ('Only 2 left'); plenty and sold-out show
//   none. The exact stock count is never revealed.
test('sizeChoices: "left" only for a low size', () => {
  const c = sizeChoices(OPTIONS);
  assert.deepEqual(c.map((x) => x.left), [2, null, null]);
});

// REAL LIFE: A size row with no name is ignored, so the shopper never sees an empty chip.
test('sizeChoices: a size with no name is skipped; no options gives an empty list', () => {
  assert.equal(sizeChoices({ variants: [{ id: 'x', option1_value: null }] }).length, 0);
  assert.deepEqual(sizeChoices(null), []);
  assert.deepEqual(sizeChoices({}), []);
});

// REAL LIFE: Finds the chosen chip by id, or null. Used when the shopper taps one.
test('findChoice: finds by id, or null', () => {
  const c = sizeChoices(OPTIONS);
  assert.equal(findChoice(c, 'v-l').label, 'L');
  assert.equal(findChoice(c, 'nope'), null);
  assert.equal(findChoice(c, null), null);
});

// ── MAY THE SHOPPER BUY? ──
// REAL LIFE: Add to basket and Buy now stay blocked until a size is chosen. Nothing is pre-
//   selected, so nobody gets the wrong size by accident.
test('buyState: a product with sizes needs a size first', () => {
  assert.deepEqual(buyState(DRESS, sizeChoices(OPTIONS), null), { ok: false, reason: 'pick_size' });
});

// REAL LIFE: A made-up size id counts as 'no size chosen'.
test('buyState: an unknown size id counts as no size chosen', () => {
  assert.deepEqual(buyState(DRESS, sizeChoices(OPTIONS), 'made-up'), { ok: false, reason: 'pick_size' });
});

// REAL LIFE: Pick M (2 left): allowed.
test('buyState: an available size is fine', () => {
  assert.deepEqual(buyState(DRESS, sizeChoices(OPTIONS), 'v-m'), { ok: true, reason: null });
});

// REAL LIFE: Even if the screen somehow sent a sold-out size, the rule refuses it. The rule is
//   not only the greyed-out look.
test('buyState: a sold-out size is refused even if the screen sent it', () => {
  assert.deepEqual(buyState(DRESS, sizeChoices(OPTIONS), 'v-s'), { ok: false, reason: 'sold_out' });
});

// REAL LIFE: A sold-out product is refused whatever else is true.
test('buyState: a sold-out product is refused whatever else is true', () => {
  const gone = { ...DRESS, stock_label: 'sold_out' };
  assert.deepEqual(buyState(gone, sizeChoices(OPTIONS), 'v-l'), { ok: false, reason: 'sold_out' });
});

// REAL LIFE: The mug can be bought straight away.
test('buyState: a product with no sizes can be bought straight away', () => {
  assert.deepEqual(buyState(MUG, [], null), { ok: true, reason: null });
});

// REAL LIFE: Plain words for each refusal: 'Choose a size first.' / 'Sorry, this is sold out.'
test('reasonText: plain words for each refusal, nothing for ok', () => {
  assert.equal(reasonText('pick_size'), 'Choose a size first.');
  assert.equal(reasonText('sold_out'), 'Sorry, this is sold out.');
  assert.equal(reasonText(null), '');
});

// ── STOCK NOTE ──
// REAL LIFE: A low size shows the urgency note, which helps the shop sell (and tells the truth).
test('stockNote: "Only 2 left" for a low size', () => {
  const m = findChoice(sizeChoices(OPTIONS), 'v-m');
  assert.equal(stockNote(DRESS, m).text, 'Only 2 left');
});

// REAL LIFE: No note when stock is plenty or the size is sold out, so there is no noise.
test('stockNote: nothing for a size with plenty, or a sold-out size', () => {
  const c = sizeChoices(OPTIONS);
  assert.equal(stockNote(DRESS, findChoice(c, 'v-l')), null);
  assert.equal(stockNote(DRESS, findChoice(c, 'v-s')), null);
});

// REAL LIFE: Before choosing, a low product says 'Few left'. A healthy one says nothing.
test('stockNote: before a size is chosen, a low unsized product says "Few left"', () => {
  assert.equal(stockNote({ stock_label: 'low' }, null).text, 'Few left');
  assert.equal(stockNote(MUG, null), null);
});

// ── THE BASKET LINE ──
// REAL LIFE: What goes into the basket: id, name, price, cover photo and the chosen size (id and
//   label).
test('basketProduct: carries the cover photo and the chosen size', () => {
  const m = findChoice(sizeChoices(OPTIONS), 'v-m');
  assert.deepEqual(basketProduct(DRESS, m), {
    id: 'p1',
    name: 'Ankara dress',
    price_cents: 250000,
    image_url: 'https://a/front.jpg',
    variantId: 'v-m',
    variantLabel: 'M',
  });
});

// REAL LIFE: No size gives variantId null and an empty label; no photo gives null. The basket
//   handles both.
test('basketProduct: an unsized product has no size and maybe no photo', () => {
  assert.deepEqual(basketProduct(MUG, null), {
    id: 'p2',
    name: 'Mug',
    price_cents: 50000,
    image_url: null,
    variantId: null,
    variantLabel: '',
  });
});

// ── THE SHOP CARD BUTTON (added with the card button) ──
// cardAction is the sign on the shelf: add, choose_size or sold_out.

// REAL LIFE: On a shop card, a product with sizes gets 'Choose size' (opens the page), because a
//   size must be picked.
test('cardAction: a product with sizes in stock says choose_size', () => {
  assert.equal(cardAction(DRESS), 'choose_size');
});

// REAL LIFE: No sizes means a one-tap 'Add' on the card. The owner never sets this; leaving sizes
//   empty is the choice.
test('cardAction: a product with no sizes says add', () => {
  assert.equal(cardAction(MUG), 'add');
});

// REAL LIFE: Sold out gives a grey disabled button whatever the sizes.
test('cardAction: a sold-out product says sold_out, whatever its sizes', () => {
  assert.equal(cardAction({ ...DRESS, stock_label: 'sold_out' }), 'sold_out');
  assert.equal(cardAction({ ...MUG, stock_label: 'sold_out' }), 'sold_out');
});

// REAL LIFE: Nameless sizes do not count, so it is a plain Add.
test('cardAction: sizes with no name do not count, so it is a plain add', () => {
  assert.equal(cardAction({ ...MUG, options: { variants: [{ id: 'x', option1_value: null }] } }), 'add');
});

// REAL LIFE: Missing data gives a safe 'Add', never a crash on a public page.
test('cardAction: missing data is a safe add, never a crash', () => {
  assert.equal(cardAction({}), 'add');
  assert.equal(cardAction(null), 'add');
});

// ── SIZE PRICES (Batch 2, Week 30 Day 3) ──
// WHAT THIS IS: A dress at KES 2,500 where size L is dearer (KES 2,800) and M has no price of
// its own. The server charges exactly these amounts, so the page must show them.
const PRICED = {
  option1_name: 'Size',
  option2_name: null,
  variants: [
    { id: 'v-m', option1_value: 'M', option2_value: null, stock_label: 'in_stock', left: null, price_cents: null },
    { id: 'v-l', option1_value: 'L', option2_value: null, stock_label: 'in_stock', left: null, price_cents: 280000 },
  ],
};
const PRICED_DRESS = { ...DRESS, options: PRICED };

// REAL LIFE: the chip remembers the size's own price (a whole number) or null for "same as the product".
test('sizeChoices: carries the size\'s own price, or null', () => {
  assert.deepEqual(sizeChoices(PRICED).map((c) => c.priceCents), [null, 280000]);
  assert.deepEqual(sizeChoices({ variants: [{ id: 'x', option1_value: 'S', price_cents: 12.5 }] }).map((c) => c.priceCents), [null]);
});

// REAL LIFE: choosing L shows 2,800; choosing M (no own price) shows the product's 2,500.
test('priceFor: the size\'s own price wins, otherwise the product price', () => {
  const [m, l] = sizeChoices(PRICED);
  assert.equal(priceFor(DRESS, l), 280000);
  assert.equal(priceFor(DRESS, m), 250000);
  assert.equal(priceFor(DRESS, null), 250000);
});

// REAL LIFE: before choosing, the page says "From 2,500" when sizes cost different amounts,
// the plain price when they all cost the same, and the plain price for a product with no sizes.
test('displayPrice: "from" only when the sizes cost different amounts', () => {
  assert.deepEqual(displayPrice(PRICED_DRESS, null), { cents: 250000, from: true });
  assert.deepEqual(displayPrice(DRESS, null), { cents: 250000, from: false });
  assert.deepEqual(displayPrice(MUG, null), { cents: 50000, from: false });
  const cheaperL = { ...DRESS, options: { variants: [{ id: 'a', option1_value: 'S', price_cents: 200000 }, { id: 'b', option1_value: 'M', price_cents: null }] } };
  assert.deepEqual(displayPrice(cheaperL, null), { cents: 200000, from: true });
});

// REAL LIFE: once a size is chosen there is no "from": just that size's price.
test('displayPrice: a chosen size shows exactly its price', () => {
  const l = sizeChoices(PRICED)[1];
  assert.deepEqual(displayPrice(PRICED_DRESS, l), { cents: 280000, from: false });
});

// REAL LIFE: the basket line carries the size's price, so the basket total, the checkout page
// and the M-Pesa prompt all agree.
test('basketProduct: the basket line carries the chosen size\'s price', () => {
  const l = sizeChoices(PRICED)[1];
  assert.equal(basketProduct(PRICED_DRESS, l).price_cents, 280000);
  assert.equal(basketProduct(PRICED_DRESS, sizeChoices(PRICED)[0]).price_cents, 250000);
});
