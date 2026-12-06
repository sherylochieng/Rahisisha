// =============================================================================
// FILE: apps/web/tests/costPrice.test.mjs   (Week 30 Day 7, Batch C2: cost price per size, web part)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/tests/costPrice.test.md ........ this file's guide, including "how to use this when a test fails"
//   - apps/web/src/lib/costPrice.js ................ the rules under test
//   - apps/web/src/lib/sizesTable.js ............... the save body, checks and server-error mapping under test
//   - apps/web/src/lib/optionsBuilder.js ........... setRowField (marks a typed cost as touched)
//   - apps/api/tests/variants.cost.test.js ......... the API side of the same promise (undefined keeps, null clears, number sets)
//
// WHY THIS FILE EXISTS
//   The cost box decides what is SENT to the API. A mistake here would wipe costs, fake a 0, or hide a typo that makes profit wrong.
//
// WHY IMPORTANT   Wrong costs mean wrong profit, with no error message anywhere.
//
// DANGER   Pure functions only. How the boxes LOOK is guarded by costPriceLayout.test.mjs and by eye. The API re-checks everything.
//
// WHAT IT SOLVES   Pins: blank is never 0, amounts and limits, the profit sentence, which cost a size uses, the "touched" rule
//   (a stock count never sends costs), reading a saved product back, and mapping server errors.
//
// SYSTEM DESIGN   Test layer for lib functions. Node built-in runner, no packages.
// SYSTEM DESIGN PRINCIPLE   One rule per test, named as a sentence, small hand-made states.
// RULES   No React, no network. Run from apps/web with: npm test
//
// HOW TO USE   cd apps/web && node --test tests/costPrice.test.mjs     Expect: all pass.
//
// REUSE IN FUTURE PROJECTS   Salon app or farm marketplace: copy this file with costPrice.js, rename words, keep every test.
//
// WHEN SOMETHING GOES WRONG   See the guide: find the failing test name in its table (who is hurt, what to fix first).
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isCostText, costTextToCents, formatKes, profitInfo, rowCostText, modeCostText,
  setProductCost, setRowCost, costCanBeSaved, MAX_COST_CENTS,
} from '../src/lib/costPrice.js';
import {
  emptySizes, newRow, sizesFromApi, sizesToBody, validateSizes, serverErrorsToSizes, hasSizeErrors, sameSizes,
} from '../src/lib/sizesTable.js';
import { setRowField } from '../src/lib/optionsBuilder.js';

// WHAT THIS IS: a table with choices on and the given rows (same helper idea as sizesTable.test.mjs).
function withRows(rows, over = {}) {
  return { ...emptySizes(), hasOptions: true, option1Name: 'Size', option2Name: '', rows, ...over };
}
const sizeRow = (label, stock, extra = {}) => newRow({ option1Value: label, stock, ...extra });

// ------------------------------------------------------------ reading what was typed
// REAL LIFE: a blank box turned into 0 would claim every item cost nothing, and profit would look huge.
test('blank cost is not set (null), never 0', () => {
  assert.equal(costTextToCents(''), null);
  assert.equal(costTextToCents('   '), null);
  assert.equal(costTextToCents(undefined), null);
  assert.equal(isCostText(''), true);
});

// REAL LIFE: a cost you typed on purpose as 0 (a free sample) must be kept as 0.
test('a typed 0 is a real cost of 0', () => {
  assert.equal(costTextToCents('0'), 0);
  assert.equal(isCostText('0'), true);
});

// REAL LIFE: owners type 1,200 or 900.50; both must become exact cents.
test('amounts become exact cents, with commas and two decimals allowed', () => {
  assert.equal(costTextToCents('900'), 90000);
  assert.equal(costTextToCents('900.50'), 90050);
  assert.equal(costTextToCents('1,200'), 120000);
});

// REAL LIFE: "12a" or "-5" saved as something else would put wrong costs in the books.
test('text that is not an amount is refused', () => {
  for (const bad of ['12a', '-5', '1.234', '1,,5', 'abc']) {
    assert.equal(isCostText(bad), false, bad);
    assert.equal(costTextToCents(bad), null, bad);
  }
});

// REAL LIFE: a typo like 99999999999 must not reach the server (the database column is a 32-bit number).
test('a cost bigger than the database can hold is refused', () => {
  assert.equal(isCostText('99999999'), false);
  assert.equal(costTextToCents(String(Math.floor(MAX_COST_CENTS / 100))), Math.floor(MAX_COST_CENTS / 100) * 100);
});

// ------------------------------------------------------------ the profit sentence
// REAL LIFE: this is the line the owner reads under the box to confirm the numbers make sense.
test('profit: price 1500, cost 900 gives KES 600 and 40%', () => {
  const p = profitInfo('1500', '900');
  assert.equal(p.kind, 'profit');
  assert.equal(p.profitCents, 60000);
  assert.equal(p.marginPercent, 40);
  assert.equal(p.text, 'Profit per item: KES 600 (40%)');
});

// REAL LIFE: a cost higher than the price is shown calmly, because selling at a loss can be on purpose.
test('loss: cost higher than price says how much is lost', () => {
  const p = profitInfo('800', '900');
  assert.equal(p.kind, 'loss');
  assert.equal(p.profitCents, -10000);
  assert.match(p.text, /lose KES 100 on each one/);
});

test('no profit when cost equals price', () => {
  assert.equal(profitInfo('900', '900').kind, 'zero');
});

// REAL LIFE: nothing is said while a box is empty or wrong, so we never guess.
test('no sentence while price or cost is blank or not an amount', () => {
  assert.equal(profitInfo('1500', ''), null);
  assert.equal(profitInfo('', '900'), null);
  assert.equal(profitInfo('1500', 'abc'), null);
  assert.equal(profitInfo('0', '0'), null);
});

test('money is shown with thousands commas and two decimals only when needed', () => {
  assert.equal(formatKes(90000), '900');
  assert.equal(formatKes(123450), '1,234.50');
  assert.equal(formatKes(150000), '1,500');
});

// ------------------------------------------------------------ which cost a size uses
// REAL LIFE: only the XL costs more; S and M follow the product box without you typing them.
test('a size uses its own cost, else the product cost', () => {
  const sizes = { productCost: '900' };
  assert.equal(rowCostText(sizes, { cost: '1100' }), '1100');
  assert.equal(rowCostText(sizes, { cost: '' }), '900');
  assert.equal(rowCostText({ productCost: '' }, { cost: '' }), '');
});

test('the usual cost is the one most sizes share; ties go to the first; none set gives empty', () => {
  assert.equal(modeCostText([90000, 90000, 110000, null]), '900');
  assert.equal(modeCostText([110000, 90000]), '1100');
  assert.equal(modeCostText([null, null]), '');
});

// ------------------------------------------------------------ the touched rule (what is SENT)
// REAL LIFE: you open a product to fix a stock number. Your costs from last week must not be touched.
test('costs not touched: the body leaves costCents OUT so the API keeps the stored cost', () => {
  const sizes = withRows([sizeRow('S', '5'), sizeRow('M', '8')], { productCost: '900' });
  const body = sizesToBody(sizes);
  for (const v of body.variants) assert.equal(Object.hasOwn(v, 'costCents'), false);
});

// REAL LIFE: one box fills every size, as promised on the form.
test('touched: every size without its own cost gets the product cost in cents', () => {
  const base = withRows([sizeRow('S', '5'), sizeRow('M', '8')]);
  const sizes = setProductCost(base, '900');
  assert.deepEqual(sizesToBody(sizes).variants.map((v) => v.costCents), [90000, 90000]);
});

// REAL LIFE: the XL really costs 1,100.
test('touched: a size with its own cost keeps it, the others follow the product cost', () => {
  const base = withRows([sizeRow('S', '5'), sizeRow('XL', '2')]);
  const sizes = setRowCost(setProductCost(base, '900'), base.rows[1].key, '1100');
  assert.deepEqual(sizesToBody(sizes).variants.map((v) => v.costCents), [90000, 110000]);
});

// REAL LIFE: the owner empties the box on purpose; the cost is cleared (null), not set to 0.
test('touched with a blank product box: costs are cleared with null', () => {
  const sizes = setProductCost(withRows([sizeRow('S', '5')]), '');
  assert.deepEqual(sizesToBody(sizes).variants.map((v) => v.costCents), [null]);
});

// REAL LIFE: a product with one kind only has one stock row; the same single box fills it.
test('plain product: the one row gets the product cost when touched, nothing when not', () => {
  const plain = { ...emptySizes(), plainStock: '4' };
  assert.equal(Object.hasOwn(sizesToBody(plain).variants[0], 'costCents'), false);
  assert.equal(sizesToBody(setProductCost(plain, '350')).variants[0].costCents, 35000);
});

// REAL LIFE: no counted stock means no size row, so there is nowhere to store a cost (the box waits).
test('a cost can only be saved when there is a size row or a stock number', () => {
  assert.equal(costCanBeSaved(emptySizes()), false);
  assert.equal(costCanBeSaved({ ...emptySizes(), plainStock: '3' }), true);
  assert.equal(costCanBeSaved(withRows([])), false);
  assert.equal(costCanBeSaved(withRows([sizeRow('S', '1')])), true);
});

// REAL LIFE: typing in the builder row's cost box must count as touching costs; typing stock or price must not.
test('setRowField: a typed cost marks costs touched, stock and price do not', () => {
  const sizes = withRows([sizeRow('S', '5')]);
  const key = sizes.rows[0].key;
  assert.equal(setRowField(sizes, key, { cost: '900' }).costTouched, true);
  assert.equal(setRowField(sizes, key, { stock: '9' }).costTouched, false);
  assert.equal(setRowField(sizes, key, { price: '100' }).costTouched, false);
});

test('typing a cost changes the body, so "nothing changed, skip the save" is not used by mistake', () => {
  const a = withRows([sizeRow('S', '5')]);
  const b = setProductCost(a, '900');
  assert.equal(sameSizes(a, b), false);
});

// ------------------------------------------------------------ reading a saved product back
// REAL LIFE: opening an old product shows the usual cost in the product box and only the odd size in its own box.
test('options product: product box shows the usual cost, only odd sizes show their own', () => {
  const sizes = sizesFromApi({
    option1_name: 'Size', option2_name: null,
    variants: [
      { id: 'a', option1_value: 'S', stock: 5, price_cents: null, cost_cents: 90000, updated_at: 't' },
      { id: 'b', option1_value: 'M', stock: 8, price_cents: null, cost_cents: 90000, updated_at: 't' },
      { id: 'c', option1_value: 'XL', stock: 2, price_cents: null, cost_cents: 110000, updated_at: 't' },
      { id: 'd', option1_value: 'XXL', stock: 1, price_cents: null, cost_cents: null, updated_at: 't' },
    ],
  });
  assert.equal(sizes.productCost, '900');
  assert.deepEqual(sizes.rows.map((r) => r.cost), ['', '', '1100', '']);
  assert.equal(sizes.costTouched, false);
});

// REAL LIFE: opening and saving WITHOUT touching a cost box sends the sizes back with costs left out (nothing is lost).
test('a loaded product saved untouched sends no costs at all', () => {
  const sizes = sizesFromApi({
    option1_name: 'Size', option2_name: null,
    variants: [{ id: 'a', option1_value: 'S', stock: 5, price_cents: null, cost_cents: 90000, updated_at: 't' }],
  });
  assert.equal(Object.hasOwn(sizesToBody(sizes).variants[0], 'costCents'), false);
});

test('plain product reads its single cost back', () => {
  const sizes = sizesFromApi({
    option1_name: null, option2_name: null,
    variants: [{ id: 'a', option1_value: null, stock: 4, price_cents: null, cost_cents: 35000, updated_at: 't' }],
  });
  assert.equal(sizes.productCost, '350');
});

test('a product with no cost reads back empty boxes', () => {
  const sizes = sizesFromApi({
    option1_name: 'Size', option2_name: null,
    variants: [{ id: 'a', option1_value: 'S', stock: 5, price_cents: null, cost_cents: null, updated_at: 't' }],
  });
  assert.equal(sizes.productCost, '');
  assert.equal(sizes.rows[0].cost, '');
});

// ------------------------------------------------------------ checks and server errors
// REAL LIFE: a typo in a cost box is explained before anything is sent.
test('validateSizes: a bad product cost or a bad size cost is reported, blank is fine', () => {
  const ok = withRows([sizeRow('S', '5')], { productCost: '900' });
  assert.equal(validateSizes(ok).ok, true);

  const badProduct = { ...ok, productCost: '12a' };
  const r1 = validateSizes(badProduct);
  assert.equal(r1.ok, false);
  assert.ok(r1.errors.productCost);

  const badRow = withRows([sizeRow('S', '5', { cost: '-5' })]);
  const r2 = validateSizes(badRow);
  assert.equal(r2.ok, false);
  assert.ok(r2.errors.rows[badRow.rows[0].key].cost);
});

test('validateSizes: a bad cost on a plain product also blocks the save', () => {
  const r = validateSizes({ ...emptySizes(), plainStock: '3', productCost: 'x' });
  assert.equal(r.ok, false);
  assert.ok(r.errors.productCost);
});

// REAL LIFE: if the server refuses a cost, the message appears under the right box.
test('server errors on costCents land on the size row or the product box', () => {
  const sizes = withRows([sizeRow('S', '5')]);
  const e = serverErrorsToSizes({ 'variants.0.costCents': 'Number must be greater than or equal to 0' }, sizes);
  assert.ok(e.rows[sizes.rows[0].key].cost);
  assert.equal(hasSizeErrors(e), true);

  const plain = { ...emptySizes(), plainStock: '3' };
  const e2 = serverErrorsToSizes({ 'variants.0.costCents': 'bad' }, plain);
  assert.ok(e2.productCost);
});
