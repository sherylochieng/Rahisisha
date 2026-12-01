// FILE: apps/web/tests/basketFold.test.mjs
// RELATED FILES: src/lib/basketPanel.js (tested here); docs/tests/basketFold.test.md (guide)
// WHY THIS FILE EXISTS: pins the fold ("Show N more items"), the pulse and the product count note.
// DANGER: a wrong fold hides items from the shopper before paying; a wrong pulse flashes on page load.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FOLD_AFTER, visibleLines, hiddenCount, foldLabel, shouldPulse, productCountNote } from '../src/lib/basketPanel.js';

// WHAT THIS IS: five fake lines. REAL LIFE: a shopper with a full basket.
const five = [1, 2, 3, 4, 5].map((n) => ({ productId: `p${n}` }));

// REAL LIFE: the Pay button must stay near the top, so only 3 lines show first.
test('folded list shows only the first three lines', () => {
  assert.equal(FOLD_AFTER, 3);
  assert.deepEqual(visibleLines(five, false).map((l) => l.productId), ['p1', 'p2', 'p3']);
});
// REAL LIFE: after "Show 2 more items" every line must be visible, or the shopper cannot edit it.
test('expanded list shows every line', () => {
  assert.equal(visibleLines(five, true).length, 5);
});
// REAL LIFE: three or fewer lines never fold, so no pointless button.
test('a short list never folds', () => {
  assert.equal(visibleLines(five.slice(0, 3), false).length, 3);
  assert.equal(hiddenCount(five.slice(0, 3), false), 0);
});
// REAL LIFE: the shop panel passes null and must always show everything.
test('a null limit means never fold', () => {
  assert.equal(visibleLines(five, false, null).length, 5);
  assert.equal(hiddenCount(five, false, null), 0);
});
// REAL LIFE: the button says the true number of hidden things.
test('hiddenCount counts the tucked-away lines', () => {
  assert.equal(hiddenCount(five, false), 2);
  assert.equal(hiddenCount(five, true), 0);
});
// REAL LIFE: "1 more item" not "1 more items".
test('foldLabel words are right for one, many and open', () => {
  assert.equal(foldLabel(2, false), 'Show 2 more items');
  assert.equal(foldLabel(1, false), 'Show 1 more item');
  assert.equal(foldLabel(0, true), 'Show fewer items');
});
// REAL LIFE: the bar flashes when something is added, never when the page loads or items go.
test('pulse only when the count goes up from a known number', () => {
  assert.equal(shouldPulse(2, 3), true);
  assert.equal(shouldPulse(null, 3), false);
  assert.equal(shouldPulse(undefined, 3), false);
  assert.equal(shouldPulse(3, 3), false);
  assert.equal(shouldPulse(3, 2), false);
  assert.equal(shouldPulse(0, 1), true);
});
// REAL LIFE: the line under the buttons on the product page.
test('productCountNote words and empty case', () => {
  assert.equal(productCountNote(2), '2 in your basket');
  assert.equal(productCountNote(0), '');
});
