/**
 * FILE: apps/web/tests/optionsBuilderMerged.test.mjs
 * RELATED FILES: apps/web/src/lib/optionsBuilder.js (code under test), apps/web/docs/tests/optionsBuilderMerged.test.md (guide),
 *   apps/web/src/components/owner/SizesTable.js (shows the merged first question)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySizes } from '../src/lib/sizesTable.js';
import { MERGED_CARDS, ONE_KIND_CARD, tapKindCard, builderFromSizes, normalizeValue } from '../src/lib/optionsBuilder.js';

// WHAT THIS IS: a product with no choices yet, the starting point of the first question.
const none = () => emptySizes();

// REAL LIFE: the first question must show four kind boxes plus "Only one kind"; a wrong label confuses owners.
test('merged cards: four kinds and one exclusive card', () => {
  assert.deepEqual(MERGED_CARDS.map((c) => c[0]), ['size', 'colour', 'pattern', 'other']);
  assert.equal(ONE_KIND_CARD.title, 'Only one kind');
});
// REAL LIFE: owner taps Colour only (no sizes, different colours). Choices must switch on with just colour.
test('tapping Colour from none switches choices on with colour only', () => {
  const next = tapKindCard(none(), 'colour');
  assert.equal(next.hasOptions, true);
  const b = builderFromSizes(next);
  assert.equal(b.use.colour, true);
  assert.equal(b.use.size, false);
});
// REAL LIFE: owner taps Size then Colour; both stay on.
test('tapping a second kind adds it', () => {
  const b = builderFromSizes(tapKindCard(tapKindCard(none(), 'size'), 'colour'));
  assert.equal(b.use.size && b.use.colour, true);
});
// REAL LIFE: owner taps the only chosen kind again; the product goes back to "Only one kind".
test('tapping the last kind off switches choices off', () => {
  const next = tapKindCard(tapKindCard(none(), 'colour'), 'colour');
  assert.equal(next.hasOptions, false);
});
// REAL LIFE: old products that must keep the typed table are left alone (null = do nothing).
test('old table products return null', () => {
  // A typed table with an empty first column name cannot be decoded into tap boxes.
  const old = { ...emptySizes(), hasOptions: true, option1Name: '', rows: [{ option1Value: 'A', option2Value: '' }] };
  assert.equal(builderFromSizes(old), null);
  assert.equal(tapKindCard(old, 'size'), null);
});
// REAL LIFE: typed colours should look the same: "BLUE" and "blue" both show "Blue".
test('normalizeValue lowercases the rest', () => {
  assert.equal(normalizeValue('colour', 'clothing', 'bLUE'), 'Blue');
});
