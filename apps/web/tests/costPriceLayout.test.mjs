// =============================================================================
// FILE: apps/web/tests/costPriceLayout.test.mjs   (Week 30 Day 7, Batch C2: cost price per size, web part)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/tests/costPriceLayout.test.md ......... this file's guide
//   - apps/web/src/components/owner/CostPriceBox.js ....... the product form box
//   - apps/web/src/components/owner/ProductForm.js ........ must draw the box
//   - apps/web/src/components/owner/OptionsBuilder.js ..... the "Different cost" box in each size row
//   - apps/web/src/components/owner/SizesTable.js ......... the same box for older products
//   - apps/web/tests/costPrice.test.mjs ................... the rules these boxes use
//
// WHY THIS FILE EXISTS
//   There is no browser test runner, so these text checks read the component files and make sure the cost boxes were not
//   removed or turned into something owners are forced to fill in. Same idea as stockMobileLayout.test.mjs.
//
// WHY IMPORTANT   A refactor that deletes the box silently turns the feature off, and nothing else would fail.
//
// DANGER   They read source text, so they pin names and words, not looks. Check the looks on a phone and a computer by eye.
//
// WHAT IT SOLVES   Pins: the box is optional, private, wired to the form, uses the shared rules; the row boxes exist in both
//   size screens; and the buyer-facing preview never gets the cost.
//
// HOW TO USE   cd apps/web && node --test tests/costPriceLayout.test.mjs
// WHEN SOMETHING GOES WRONG   See the guide. If you renamed something on purpose, update the word in the test and the guide.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WHAT THIS IS: reads a source file as text, ignoring Windows or Linux line endings.
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

// WHAT THIS IS: the same, but without whole-line // comments, so a sentence in the header (for example "never make it
// required") cannot fool a check that is about the code.
const code = (p) => read(p).split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');

const box = code('src/components/owner/CostPriceBox.js');
const form = read('src/components/owner/ProductForm.js');
const builder = read('src/components/owner/OptionsBuilder.js');
const table = read('src/components/owner/SizesTable.js');

// REAL LIFE: if the box became required, adding a product would get slower for every owner.
test('the cost box says it is optional and private, and is never marked required', () => {
  assert.match(box, /optional, only you see it/);
  assert.doesNotMatch(box, /required/);
});

// REAL LIFE: a box that keeps its own copy of the value would show a number that is never saved.
test('the cost box uses the shared rules and the sizes state, not its own useState', () => {
  assert.match(box, /from '..\/..\/lib\/costPrice'/);
  assert.match(box, /setProductCost\(sizes/);
  assert.doesNotMatch(box, /useState/);
});

// REAL LIFE: owners type price, then cost, then stock. The box must never refuse typing because stock is not counted yet.
test('the cost box can always be typed in, and only the helper line changes while no stock is counted', () => {
  assert.match(box, /costCanBeSaved\(sizes\)/);
  assert.match(box, /disabled=\{disabled\}/);
  assert.doesNotMatch(box, /disabled=\{disabled \|\|/);
  assert.match(box, /saved together with your stock/);
});

// REAL LIFE: if the form stops drawing the box, owners can no longer enter costs at all.
test('the product form draws the cost box under the price and feeds it the price and the error', () => {
  assert.match(form, /import CostPriceBox from '.\/CostPriceBox'/);
  assert.match(form, /<CostPriceBox/);
  assert.match(form, /price=\{price\}/);
  assert.match(form, /sizeErrors\.productCost/);
});

// REAL LIFE: the XL that costs more needs its own box in the sizes builder.
test('every size row in the builder has a Different cost box that falls back to the product cost', () => {
  assert.match(builder, /Different cost \(KES\)/);
  assert.match(builder, /onRow\(\{ cost: e\.target\.value \}\)/);
  assert.match(builder, /productCost=\{sizes\.productCost\}/);
});

// REAL LIFE: older products that still use the typed table must be able to enter costs too.
test('the older typed table has a Cost if different column and marks costs touched', () => {
  assert.match(table, /Cost if different/);
  assert.match(table, /setRowCost\(sizes, row\.key/);
});

// REAL LIFE: buyers see the preview card; the cost must never be passed to it.
test('the buyer preview is not given the cost', () => {
  assert.doesNotMatch(form, /<ProductPreview[^>]*(productCost|costTouched|cost=)/s);
});
