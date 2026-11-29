// =============================================================================
// FILE: apps/web/tests/optionsBuilder.test.mjs   (Week 30 Day 3, Batch 4c-4)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/tests/optionsBuilder.test.md ........ this file's guide (how to read a failure)
//   - apps/web/src/lib/optionsBuilder.js ................. the code under test
//   - apps/web/src/lib/sizesTable.js ..................... sizesToBody / validateSizes, used to prove the saved body
//   - apps/web/tests/sizesTable.test.mjs ................. the older tests for the rules this file sits on top of
//
// WHY THIS FILE EXISTS
//   The tap screen for sizes, colours, patterns and amounts has no screen test yet, so every
//   decision behind it is pinned here with Node's built-in runner (`node --test`, no new packages).
//
// WHY IMPORTANT
//   If a tap builds the wrong rows, an owner saves the wrong stock for a real product, and buyers
//   then see (or cannot buy) the wrong choices. These tests run in about a second.
//
// DANGER
//   Pure functions only: they do not prove how the screen LOOKS. The API still re-checks everything.
//   Each test names one rule in plain words; do not "fix" a failing test by editing the expected
//   value until you know which rule changed.
//
// WHAT IT SOLVES
//   Pins: the clean-up of typed words, the rows built from taps, the two-column saving shape,
//   keeping typed numbers and row ids, removed rows staying removed, reading a saved product back,
//   and the safe fallback to the old table.
//
// SYSTEM DESIGN
//   Layer: test (web). Flow: node --test -> this file -> lib/optionsBuilder.js (+ lib/sizesTable.js).
//   Must never: touch React, the network, or files other than the lib files.
//
// SYSTEM DESIGN PRINCIPLE
//   One rule per test, hand-made small states, no shared mutable fixtures (each test builds its own).
//
// RULES
//   1. No React, no network. 2. Imports end in ".js". 3. Run from apps/web: npm test.
//
// PRACTICAL EXAMPLE
//   Size S, M and Colour Blue, Red -> 4 rows; saved body has option1Name "Size", option2Name "Colour".
//
// WHY IT IS USED
//   `npm test` runs it before every push, so a broken tap rule is caught on the developer's computer,
//   not by an owner who already saved the wrong stock.
//
// DECISIONS (and what we rejected)
//   - States are built with the real taps (toggleKind, toggleValue...), not hand-written objects, so a
//     tap that breaks fails here too. Rejected: hand-made builder objects (they would keep passing
//     after the real taps broke).
//   - Plain `node --test`, no new test library (same choice as sizesTable.test.mjs).
//
// WHERE USED
//   `npm test` inside apps/web and the pre-push check.
//
// TRADEOFFS
//   + Fast (about 0.2 s), exact, no setup.   - It cannot see layout or real taps in a browser.
//
// EXPLAINED PIECE BY PIECE
//   build()            = A SHOPKEEPER WHO TAPS FOR YOU: you say "S, M and Blue" and the form is filled in.
//   each test()        = ONE QUESTION ABOUT ONE RULE ("does 2 litres become 2 L?").
//   assert.equal/deepEqual = THE ANSWER KEY.
//
// REUSE IN FUTURE PROJECTS
//   Copy this file with optionsBuilder.js into any app that turns taps into a fixed table shape
//   (a salon's service lengths x stylists). Rename the kinds, keep the test names as a checklist.
//
// WHEN SOMETHING GOES WRONG
//   Read the failing test's name as a sentence, find the "REAL LIFE" line above it, and see which owner
//   is hurt. Fix the lib file, not the test, unless the rule itself changed on purpose.
//
// HOW TO USE
//   cd apps/web && npm test        Expect: all tests pass (this file adds 52).
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SEP, KINDS, MAX_OTHER_NAME,
  emptyBuilder, kindName, activeKinds, combosOf, builderRowCount,
  normalizeSize, normalizeAmount, normalizeValue,
  toggleKind, setMode, setOtherName, toggleValue, addValue,
  rowParts, applyBuilder, removeRowFromBuilder, fillAllStock, builderFromSizes, rowPrice,
  KIND_CARDS, shelfFor, switchOptions, setRowField,
} from '../src/lib/optionsBuilder.js';
import { emptySizes, sizesToBody, validateSizes, sizesFromApi } from '../src/lib/sizesTable.js';

// -----------------------------------------------------------------------------
// WHAT THIS IS: a builder with the given ticked values, made through the real taps.
// -----------------------------------------------------------------------------
function build({ size = [], colour = [], pattern = [], other = [], otherName = '', mode = 'clothing' } = {}) {
  let b = emptyBuilder();
  b = setMode(b, mode);
  if (colour.length) b = toggleKind(b, 'colour');
  if (pattern.length) b = toggleKind(b, 'pattern');
  if (other.length) { b = toggleKind(b, 'other'); b = setOtherName(b, otherName); }
  for (const v of size) b = toggleValue(b, 'size', v);
  for (const v of colour) b = toggleValue(b, 'colour', v);
  for (const v of pattern) b = toggleValue(b, 'pattern', v);
  for (const v of other) b = toggleValue(b, 'other', v);
  return b;
}

// -----------------------------------------------------------------------------
// Cleaning what the owner types
// -----------------------------------------------------------------------------

// REAL LIFE: an owner types "small" and the buyer should see the tidy S, same as the other sizes.
test('normalizeSize turns words into the usual letters', () => {
  assert.equal(normalizeSize('small'), 'S');
  assert.equal(normalizeSize('Extra Large'), 'XL');
  assert.equal(normalizeSize('xl'), 'XL');
  assert.equal(normalizeSize('free size'), 'One size');
  assert.equal(normalizeSize('38'), '38');
  assert.equal(normalizeSize('Kids 6'), 'Kids 6');
});

// REAL LIFE: a shop selling oil types "2 litres" and "500ML"; the buyer must see one tidy style.
test('normalizeAmount writes kg, g, ml and L the same way', () => {
  assert.equal(normalizeAmount('2 litres'), '2 L');
  assert.equal(normalizeAmount('500ML'), '500 ml');
  assert.equal(normalizeAmount('1 kilo'), '1 kg');
  assert.equal(normalizeAmount('250g'), '250 g');
  assert.equal(normalizeAmount('1.5kg'), '1.5 kg');
});

// REAL LIFE: "half a kilo" is not a number we understand; we must not guess, only keep her words.
test('normalizeAmount gives null for things it does not understand', () => {
  assert.equal(normalizeAmount('half kilo'), null);
  assert.equal(normalizeAmount('kg'), null);
  assert.equal(normalizeAmount(''), null);
});

// REAL LIFE: no conversion: an owner who writes 1000 g means that label, not "1 kg".
test('normalizeAmount does not convert units', () => {
  assert.equal(normalizeAmount('1000 g'), '1000 g');
});

// REAL LIFE: colours and patterns look the same on the shop page whatever she typed.
test('normalizeValue capitalises colours, patterns and other values', () => {
  assert.equal(normalizeValue('colour', 'clothing', 'maroon'), 'Maroon');
  assert.equal(normalizeValue('pattern', 'clothing', 'leopard print'), 'Leopard print');
  assert.equal(normalizeValue('other', 'clothing', 'rose'), 'Rose');
});

// REAL LIFE: the same typed "2 litres" is a size in amounts mode, but means nothing special in clothing mode.
test('normalizeValue uses the mode for the size kind', () => {
  assert.equal(normalizeValue('size', 'amount', '2 litres'), '2 L');
  assert.equal(normalizeValue('size', 'clothing', 'large'), 'L');
});

// -----------------------------------------------------------------------------
// Kinds and the taps
// -----------------------------------------------------------------------------

// REAL LIFE: a new owner opens the card; Size is ready, nothing else is on.
test('emptyBuilder starts with Size on and nothing ticked', () => {
  const b = emptyBuilder();
  assert.deepEqual(b.use, { size: true, colour: false, pattern: false, other: false });
  assert.deepEqual(KINDS, ['size', 'colour', 'pattern', 'other']);
  assert.deepEqual(activeKinds(b), []);
  assert.equal(builderRowCount(b), 0);
});

// REAL LIFE: the column heading saved to the database must say Amount for kg/litres products.
test('kindName says Size or Amount depending on the mode, and uses her own name for other', () => {
  let b = emptyBuilder();
  assert.equal(kindName(b, 'size'), 'Size');
  b = setMode(b, 'amount');
  assert.equal(kindName(b, 'size'), 'Amount');
  b = setOtherName(b, '  Scent ');
  assert.equal(kindName(b, 'other'), 'Scent');
});

// REAL LIFE: a kind switched on but with nothing ticked must not add an empty column to the product.
test('a kind with no values is not active', () => {
  let b = toggleKind(emptyBuilder(), 'colour');
  assert.deepEqual(activeKinds(b), []);
  b = toggleValue(b, 'colour', 'Red');
  assert.deepEqual(activeKinds(b), ['colour']);
});

// REAL LIFE: "Something else" with no name is a half-finished idea; it must not make a nameless column.
test('other is not active until it has a name', () => {
  let b = toggleKind(emptyBuilder(), 'other');
  b = toggleValue(b, 'other', 'Rose');
  assert.deepEqual(activeKinds(b), []);
  b = setOtherName(b, 'Scent');
  b = toggleValue(b, 'other', 'Rose');   // naming cleared the old tick, so this ticks it again
  assert.deepEqual(activeKinds(b), ['other']);
});

// REAL LIFE: switching Size to amounts must not leave "S" and "M" in a product sold by the litre.
test('setMode clears the ticked sizes, and does nothing if the mode is the same', () => {
  let b = build({ size: ['S', 'M'] });
  assert.equal(setMode(b, 'clothing'), b);
  b = setMode(b, 'amount');
  assert.deepEqual(b.sel.size, []);
});

// REAL LIFE: renaming "Scent" to "Flavour" changes the meaning, so Rose must not stay ticked.
test('setOtherName clears the other values when the name changes and cuts long names', () => {
  let b = build({ other: ['Rose'], otherName: 'Scent' });
  b = setOtherName(b, 'Flavour');
  assert.deepEqual(b.sel.other, []);
  assert.equal(setOtherName(b, 'x'.repeat(40)).otherName.length, MAX_OTHER_NAME);
});

// REAL LIFE: tapping S twice should add then remove S, as a light switch would.
test('toggleValue ticks and unticks, and never changes the old builder', () => {
  const b0 = emptyBuilder();
  const b1 = toggleValue(b0, 'size', 'S');
  assert.deepEqual(b1.sel.size, ['S']);
  assert.deepEqual(b0.sel.size, []);
  assert.deepEqual(toggleValue(b1, 'size', 'S').sel.size, []);
});

// REAL LIFE: she types "2 litres" and sees a friendly line that we wrote 2 L for her.
test('addValue cleans the word and says what it did', () => {
  const r = addValue(setMode(emptyBuilder(), 'amount'), 'size', '2 litres');
  assert.equal(r.added, true);
  assert.deepEqual(r.builder.sel.size, ['2 L']);
  assert.equal(r.note, 'We wrote "2 litres" as 2 L for you.');
});

// REAL LIFE: nothing typed must not add a blank choice buyers could tap.
test('addValue refuses an empty word, a duplicate and a word with a slash', () => {
  let b = build({ size: ['S'] });
  assert.equal(addValue(b, 'size', '   ').added, false);
  const dup = addValue(b, 'size', 'small');
  assert.equal(dup.added, false);
  assert.equal(dup.note, 'S is already added.');
  assert.equal(addValue(b, 'size', 'A/B').added, false);
});

// REAL LIFE: the saved text is joined with " / ", so a slash typed by the owner would split one choice in two.
test('addValue refuses words that are too long', () => {
  const r = addValue(emptyBuilder(), 'colour', 'a'.repeat(31));
  assert.equal(r.added, false);
  assert.match(r.note, /30 letters/);
});

// REAL LIFE: she tries to add "Rose" before naming the kind; we ask for the name instead of saving a nameless column.
test('addValue for other needs a name first', () => {
  const r = addValue(toggleKind(emptyBuilder(), 'other'), 'other', 'Rose');
  assert.equal(r.added, false);
  assert.equal(r.note, 'Give it a name above first.');
});

// -----------------------------------------------------------------------------
// Building the rows
// -----------------------------------------------------------------------------

// REAL LIFE: S, M, L with no colours: three rows, one column, nothing in the second column.
test('sizes only: one row per size and no second column', () => {
  const s = applyBuilder(emptySizes(), build({ size: ['S', 'M', 'L'] }));
  assert.equal(s.hasOptions, true);
  assert.equal(s.option1Name, 'Size');
  assert.equal(s.option2Name, '');
  assert.deepEqual(s.rows.map((r) => r.option1Value), ['S', 'M', 'L']);
  assert.ok(s.rows.every((r) => r.option2Value === ''));
});

// REAL LIFE: the dress case: 3 sizes x 2 colours x 2 patterns is 12 rows the owner can see at once.
test('size x colour x pattern makes every combination', () => {
  const b = build({ size: ['S', 'M', 'L'], colour: ['Blue', 'Red'], pattern: ['Floral', 'Plain'] });
  assert.equal(builderRowCount(b), 12);
  const s = applyBuilder(emptySizes(), b);
  assert.equal(s.rows.length, 12);
  assert.equal(s.option1Name, 'Size');
  assert.equal(s.option2Name, `Colour${SEP}Pattern`);
  assert.equal(s.rows[0].option1Value, 'S');
  assert.equal(s.rows[0].option2Value, `Blue${SEP}Floral`);
});

// REAL LIFE: oil sold as 1 L and 5 L is saved under the column name Amount.
test('amounts are saved under the name Amount', () => {
  const b = build({ size: ['1 L', '5 L'], mode: 'amount' });
  const s = applyBuilder(emptySizes(), b);
  assert.equal(s.option1Name, 'Amount');
  assert.deepEqual(s.rows.map((r) => r.option1Value), ['1 L', '5 L']);
});

// REAL LIFE: a soap sold in three scents (no sizes at all) puts Scent in the first column.
test('without a size, the first active kind becomes the first column', () => {
  let b = emptyBuilder();
  b = toggleKind(b, 'size');                       // switch Size off
  b = toggleKind(b, 'other');
  b = setOtherName(b, 'Scent');
  for (const v of ['Rose', 'Lavender']) b = toggleValue(b, 'other', v);
  const s = applyBuilder(emptySizes(), b);
  assert.equal(s.option1Name, 'Scent');
  assert.equal(s.option2Name, '');
  assert.deepEqual(s.rows.map((r) => r.option1Value), ['Rose', 'Lavender']);
});

// REAL LIFE: 4 sizes x 4 colours x 3 patterns = 48 rows: we still show them so she sees why saving is refused.
test('more than 30 rows are still built, and validateSizes refuses them', () => {
  const b = build({
    size: ['XS', 'S', 'M', 'L'],
    colour: ['Red', 'Blue', 'Black', 'White'],
    pattern: ['Floral', 'Plain', 'Striped'],
  });
  const s = applyBuilder(emptySizes(), b);
  assert.equal(s.rows.length, 48);
  assert.equal(validateSizes(s).ok, false);
  assert.match(validateSizes(s).errors.general, /30 rows/);
});

// REAL LIFE: with nothing ticked we still need a valid first name so "add a row" is the only message.
test('no values at all gives zero rows and the default first name', () => {
  const s = applyBuilder(emptySizes(), emptyBuilder());
  assert.equal(s.rows.length, 0);
  assert.equal(s.option1Name, 'Size');
});

// -----------------------------------------------------------------------------
// Saving: the body the API gets
// -----------------------------------------------------------------------------

// REAL LIFE: the API must receive exactly two names and one value per column; nothing new for the server.
test('the saved body has two names and joined second values', () => {
  const b = build({ size: ['S'], colour: ['Blue'], pattern: ['Floral'] });
  let s = applyBuilder(emptySizes(), b);
  s = { ...s, rows: s.rows.map((r) => ({ ...r, stock: '2', price: '180' })) };
  assert.equal(validateSizes(s).ok, true);
  const body = sizesToBody(s);
  assert.equal(body.option1Name, 'Size');
  assert.equal(body.option2Name, 'Colour / Pattern');
  assert.deepEqual(body.variants[0], { option1Value: 'S', option2Value: 'Blue / Floral', stock: 2, priceCents: 18000 });
});

// -----------------------------------------------------------------------------
// Keeping what she typed
// -----------------------------------------------------------------------------

// REAL LIFE: she types 5 in S, then taps M; the 5 in S must still be there (and the row id kept).
test('adding a value keeps the numbers, ids and keys of rows that already exist', () => {
  let s = applyBuilder(emptySizes(), build({ size: ['S'] }));
  s = { ...s, rows: [{ ...s.rows[0], id: 'abc', updatedAt: 'T1', stock: '5', price: '170' }] };
  const key = s.rows[0].key;
  s = applyBuilder(s, toggleValue(s.builder, 'size', 'M'));
  assert.equal(s.rows.length, 2);
  const kept = s.rows.find((r) => r.option1Value === 'S');
  assert.equal(kept.id, 'abc');
  assert.equal(kept.updatedAt, 'T1');
  assert.equal(kept.stock, '5');
  assert.equal(kept.price, '170');
  assert.equal(kept.key, key);
  assert.equal(s.rows.find((r) => r.option1Value === 'M').id, null);
});

// REAL LIFE: she unticks Colour by mistake and ticks it again; the numbers she typed must come back.
test('switching a kind off and on again brings the numbers back', () => {
  let s = applyBuilder(emptySizes(), build({ size: ['S'], colour: ['Blue'] }));
  s = { ...s, rows: s.rows.map((r) => ({ ...r, stock: '9' })) };
  s = applyBuilder(s, toggleKind(s.builder, 'colour'));          // Colour off: rows become Size only
  assert.equal(s.rows.length, 1);
  assert.equal(s.option2Name, '');
  s = applyBuilder(s, toggleKind(s.builder, 'colour'));          // Colour back on
  assert.equal(s.rows[0].stock, '9');
});

// REAL LIFE: the same value ("Rose") under two different kinds must not share numbers.
test('numbers are remembered per kind name, not just per word', () => {
  let s = applyBuilder(emptySizes(), build({ colour: ['Rose'] }));
  s = { ...s, rows: s.rows.map((r) => ({ ...r, stock: '4' })) };
  let b = build({ other: ['Rose'], otherName: 'Scent' });
  b = toggleKind(b, 'size');                                      // size off: Scent is the only kind
  const t = applyBuilder(s, b);
  assert.equal(t.rows[0].stock, '');
});

// -----------------------------------------------------------------------------
// Removing one row
// -----------------------------------------------------------------------------

// REAL LIFE: she does not stock Large Red; removing it must not bring it back when she taps Pink.
test('a removed combination stays removed on later taps', () => {
  let s = applyBuilder(emptySizes(), build({ size: ['S', 'L'], colour: ['Blue', 'Red'] }));
  const lr = s.rows.find((r) => r.option1Value === 'L' && r.option2Value === 'Red');
  s = removeRowFromBuilder(s, lr.key);
  assert.equal(s.rows.length, 3);
  s = applyBuilder(s, toggleValue(s.builder, 'colour', 'Pink'));
  assert.equal(s.rows.some((r) => r.option1Value === 'L' && r.option2Value === 'Red'), false);
  assert.equal(s.rows.length, 5);                                  // 3 left + S Pink + L Pink
});

// REAL LIFE: removing the only Red row means she has no Red; the Red tap should untick itself.
test('removing the last row that uses a value unticks that value', () => {
  let s = applyBuilder(emptySizes(), build({ size: ['S'], colour: ['Blue', 'Red'] }));
  const red = s.rows.find((r) => r.option2Value === 'Red');
  s = removeRowFromBuilder(s, red.key);
  assert.deepEqual(s.builder.sel.colour, ['Blue']);
});

// -----------------------------------------------------------------------------
// Reading a saved product back
// -----------------------------------------------------------------------------

// REAL LIFE: she opens an old product to change a number; her ticks must be exactly what she had.
test('builderFromSizes reads a saved Size + Colour / Pattern product back into ticks', () => {
  const saved = sizesFromApi({
    option1_name: 'Size', option2_name: 'Colour / Pattern',
    variants: [
      { id: '1', option1_value: 'S', option2_value: 'Blue / Floral', stock: 2, price_cents: null, updated_at: 'T' },
      { id: '2', option1_value: 'S', option2_value: 'Blue / Plain', stock: 1, price_cents: null, updated_at: 'T' },
      { id: '3', option1_value: 'M', option2_value: 'Blue / Floral', stock: 4, price_cents: null, updated_at: 'T' },
    ],
  });
  const b = builderFromSizes(saved);
  assert.deepEqual(b.sel.size, ['S', 'M']);
  assert.deepEqual(b.sel.colour, ['Blue']);
  assert.deepEqual(b.sel.pattern, ['Floral', 'Plain']);
  assert.equal(b.use.other, false);
  // M + Plain is in the cartesian product but not saved, so it counts as removed
  assert.equal(combosOf(b).length, 3);
});

// REAL LIFE: opening and saving WITHOUT touching anything must not change the body (no pointless save).
test('decode then applyBuilder gives the same body back', () => {
  const saved = sizesFromApi({
    option1_name: 'Amount', option2_name: null,
    variants: [
      { id: '1', option1_value: '1 L', option2_value: null, stock: 20, price_cents: 35000, updated_at: 'T' },
      { id: '2', option1_value: '5 L', option2_value: null, stock: 8, price_cents: 160000, updated_at: 'T' },
    ],
  });
  const again = applyBuilder(saved, builderFromSizes(saved));
  assert.deepEqual(sizesToBody(again), sizesToBody(saved));
  assert.equal(builderFromSizes(saved).mode, 'amount');
});

// REAL LIFE: a product saved with the old typed table ("Size" and "Colour or print") still opens, as Size + other.
test('an old custom name is read as the single other kind', () => {
  const saved = sizesFromApi({
    option1_name: 'Size', option2_name: 'Colour or print',
    variants: [{ id: '1', option1_value: 'S', option2_value: 'Floral', stock: 3, price_cents: null, updated_at: 'T' }],
  });
  const b = builderFromSizes(saved);
  assert.equal(b.use.other, true);
  assert.equal(b.otherName, 'Colour or print');
});

// REAL LIFE: odd old products must fall back to the typed table so nothing is lost or rewritten wrongly.
test('builderFromSizes returns null when it cannot decode safely', () => {
  const row = (a, b) => ({ id: '1', option1_value: a, option2_value: b, stock: 1, price_cents: null, updated_at: 'T' });
  // names out of order (Colour before Size)
  assert.equal(builderFromSizes(sizesFromApi({ option1_name: 'Colour', option2_name: 'Size', variants: [row('Red', 'S')] })), null);
  // two custom names
  assert.equal(builderFromSizes(sizesFromApi({ option1_name: 'Brand', option2_name: 'Scent', variants: [row('A', 'B')] })), null);
  // second value does not have a part for every name
  assert.equal(builderFromSizes(sizesFromApi({ option1_name: 'Size', option2_name: 'Colour / Pattern', variants: [row('S', 'Blue')] })), null);
});

// REAL LIFE: a plain product (one stock number) or a new empty form must give a clean builder, never null.
test('builderFromSizes gives a clean builder for plain and empty products', () => {
  assert.deepEqual(builderFromSizes(emptySizes()), emptyBuilder());
  const plain = sizesFromApi({ option1_name: null, option2_name: null, variants: [{ id: '1', option1_value: null, option2_value: null, stock: 5, price_cents: null, updated_at: 'T' }] });
  assert.deepEqual(builderFromSizes(plain), emptyBuilder());
});

// REAL LIFE: once she uses the tap screen the builder is kept in state and used as is (no re-decoding).
test('builderFromSizes returns the builder that is already in the state', () => {
  const s = applyBuilder(emptySizes(), build({ size: ['S'] }));
  assert.equal(builderFromSizes(s), s.builder);
});

// -----------------------------------------------------------------------------
// Small helpers
// -----------------------------------------------------------------------------

// REAL LIFE: "same number in every row" saves typing 12 fives; letters must be refused, not saved.
test('fillAllStock sets every row for a whole number and ignores anything else', () => {
  const s = applyBuilder(emptySizes(), build({ size: ['S', 'M'] }));
  assert.ok(fillAllStock(s, '5').rows.every((r) => r.stock === '5'));
  assert.equal(fillAllStock(s, '5a'), s);
  assert.equal(fillAllStock(s, ''), s);
});

// REAL LIFE: the screen writes a title like "Large  Blue  Floral" from these parts.
test('rowParts splits a saved row into its separate choices', () => {
  const s = applyBuilder(emptySizes(), build({ size: ['L'], colour: ['Blue'], pattern: ['Floral'] }));
  assert.deepEqual(rowParts(s, s.rows[0]), ['L', 'Blue', 'Floral']);
  const one = applyBuilder(emptySizes(), build({ size: ['L'] }));
  assert.deepEqual(rowParts(one, one.rows[0]), ['L']);
});

// -----------------------------------------------------------------------------
// The price the buyer pays for a row
// -----------------------------------------------------------------------------

// REAL LIFE: an empty price box means the product price, so the buyer is never charged "nothing".
test('rowPrice uses the product price when the row has none', () => {
  const r = rowPrice({ price: '' }, '160');
  assert.equal(r.text, '160');
  assert.equal(r.different, false);
});

// REAL LIFE: Large costs 180, the owner must see "different price" so she knows it was noticed.
test('rowPrice says when the row has its own different price', () => {
  const r = rowPrice({ price: '180' }, '160');
  assert.equal(r.text, '180');
  assert.equal(r.different, true);
  assert.equal(r.sameAsProduct, false);
});

// REAL LIFE: typing the same price as the product is harmless, but we can tell her she may leave it empty.
test('rowPrice notices the same price as the product', () => {
  const r = rowPrice({ price: '160' }, '160');
  assert.equal(r.sameAsProduct, true);
  assert.equal(r.different, false);
});

// REAL LIFE: 900 instead of 90 is the classic extra zero; we warn, but the owner decides.
test('rowPrice flags a far-off price as suspicious but not invalid', () => {
  assert.equal(rowPrice({ price: '900' }, '160').suspicious, true);
  assert.equal(rowPrice({ price: '20' }, '160').suspicious, true);
  assert.equal(rowPrice({ price: '200' }, '160').suspicious, false);
  assert.equal(rowPrice({ price: '900' }, '160').invalid, false);
});

// REAL LIFE: while the product price is still being typed the screen must not show a wrong number.
test('rowPrice is empty and quiet when no price can be worked out', () => {
  const r = rowPrice({ price: '' }, '');
  assert.equal(r.text, '');
  assert.equal(r.different, false);
  assert.equal(r.suspicious, false);
});

// REAL LIFE: letters in the price box are not a price; validateSizes shows the message, this only reports it.
test('rowPrice reports text that is not a price as invalid', () => {
  assert.equal(rowPrice({ price: '12a' }, '160').invalid, true);
});

// -----------------------------------------------------------------------------
// The words on the screen, the step-1 switch and editing one row
// -----------------------------------------------------------------------------

// REAL LIFE: the four questions must be in the order the stock is saved (size first), whatever the screen does.
test('KIND_CARDS lists the four kinds in saving order', () => {
  assert.deepEqual(KIND_CARDS.map((c) => c[0]), KINDS);
});

// REAL LIFE: the shelf for kg and litres must not offer S, M, L (and the other way round).
test('shelfFor gives amounts or sizes depending on the mode', () => {
  assert.equal(shelfFor(emptyBuilder(), 'size').title, 'Sizes');
  assert.equal(shelfFor(emptyBuilder(), 'size').vocab[1][0], 'S');
  const amounts = shelfFor(setMode(emptyBuilder(), 'amount'), 'size');
  assert.equal(amounts.title, 'Amounts');
  assert.ok(amounts.vocab.some((v) => v[0] === '1 L'));
});

// REAL LIFE: "Something else" asks for a name first, then speaks in her own word ("each scent").
test('shelfFor other uses her name and starts with its quick values', () => {
  const none = shelfFor(emptyBuilder(), 'other');
  assert.equal(none.title, 'Something else');
  assert.match(none.prompt, /give it a name/i);
  const scent = shelfFor(setOtherName(emptyBuilder(), 'Scent'), 'other');
  assert.equal(scent.title, 'Scent');
  assert.match(scent.prompt, /each scent/);
  assert.deepEqual(scent.vocab.map((v) => v[0]), ['Lavender', 'Rose', 'Fresh']);
  assert.deepEqual(shelfFor(setOtherName(emptyBuilder(), 'Brand'), 'other').vocab, []);
});

// REAL LIFE: tapping "Different choices" on a new product must not leave a blank row to type into.
test('switchOptions on with nothing typed makes no blank row', () => {
  const s = switchOptions(emptySizes(), true);
  assert.equal(s.hasOptions, true);
  assert.equal(s.rows.length, 0);
});

// REAL LIFE: tapping "One kind only" by mistake must not throw her rows away.
test('switchOptions off keeps the rows, and on again brings them back', () => {
  let s = applyBuilder(emptySizes(), build({ size: ['S', 'M'] }));
  s = switchOptions(s, false);
  assert.equal(s.hasOptions, false);
  assert.equal(s.rows.length, 2);
  s = switchOptions(s, true);
  assert.equal(s.hasOptions, true);
  assert.equal(s.rows.length, 2);
});

// REAL LIFE: tapping the box that is already chosen does nothing at all.
test('switchOptions to the state it is already in returns the same object', () => {
  const s = emptySizes();
  assert.equal(switchOptions(s, false), s);
});

// REAL LIFE: an older product with odd column names must keep its old table: no rewriting, no lost rows.
test('switchOptions returns null for a product that cannot be shown as taps', () => {
  const old = sizesFromApi({
    option1_name: 'Brand', option2_name: 'Scent',
    variants: [{ id: '1', option1_value: 'A', option2_value: 'B', stock: 1, price_cents: null, updated_at: 'T' }],
  });
  assert.equal(switchOptions({ ...old, hasOptions: false }, true), null);
});

// REAL LIFE: typing 5 in one row must change only that row (found by its key), never its neighbour.
test('setRowField changes one row by key and leaves the rest alone', () => {
  const s = applyBuilder(emptySizes(), build({ size: ['S', 'M'] }));
  const next = setRowField(s, s.rows[1].key, { stock: '7' });
  assert.equal(next.rows[0].stock, '');
  assert.equal(next.rows[1].stock, '7');
  assert.equal(s.rows[1].stock, '');           // the old object is untouched
});

// REAL LIFE: Colour + Pattern + a long custom name must still fit the 30-letter column name the API allows.
test('the longest allowed second column name still fits 30 letters', () => {
  const b = build({ size: ['S'], colour: ['Blue'], pattern: ['Floral'], other: ['Rose'], otherName: 'x'.repeat(40) });
  const s = applyBuilder(emptySizes(), b);
  assert.equal(s.option2Name, `Colour${SEP}Pattern${SEP}${'x'.repeat(MAX_OTHER_NAME)}`);
  assert.ok(s.option2Name.length <= 30);
});
