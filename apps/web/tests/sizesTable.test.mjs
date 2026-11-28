// =============================================================================
// FILE: apps/web/tests/sizesTable.test.mjs   (Week 30 Day 3, Batch 4c-3b)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   The web app has no test runner yet. These tests use Node's BUILT-IN runner
//   (`node --test`), so they need NO new packages and no setup. They prove the pure
//   logic behind the owner's sizes table: building the API body, checking typing,
//   mapping server errors and the owner-facing wording.
//
// WHY IMPORTANT
//   A wrong body means wrong stock saved. These run in about a second and catch it
//   before the form is ever opened.
//
// DANGER
//   Pure functions only. They do not test how things LOOK (that is checked by eye or
//   by a browser test later). The API still re-checks everything.
//
// WHAT IT SOLVES
//   Pins: the body shape for options and plain products, ids kept for existing rows,
//   untracked products send no rows, validation messages, duplicate detection, mapping of
//   server errors onto rows, totals, preview text, and the "3 is low" rule.
//
// SYSTEM DESIGN PRINCIPLE
//   One rule per test, named in plain words, using small hand-made states.
//
// RULES
//   1. No React, no network, no files other than the lib files under test.
//   2. Run from apps/web:  npm test
//
// PRACTICAL EXAMPLE
//   Rows S/Floral 3 and S/Kitenge 0 give a body with two variants and the right numbers.
//
// WHERE USED
//   `npm test` inside apps/web.
//
// HOW TO USE
//   cd apps/web && npm test        Expect: all tests pass.
//
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  emptySizes, newRow, sizesFromApi, sizesToBody, validateSizes, serverErrorsToSizes,
  sizesTotal, rowStatus, previewStockNote, sameSizes, hasSizeErrors,
} from '../src/lib/sizesTable.js';
import { stockText, labelForStock, ownerStockText, LOW_STOCK_AT } from '../src/lib/stockText.js';
import { validateAbout, STEPS, STATUS_OPTIONS } from '../src/lib/productFields.js';

// A table with options already on and two typed rows.
function optionsState(rows) {
  return { ...emptySizes(), hasOptions: true, option1Name: 'Size', option2Name: 'Pattern', rows };
}
const row = (o1, o2, stock, price = '', extra = {}) =>
  newRow({ option1Value: o1, option2Value: o2, stock, price, ...extra });

// ---------------------------------------------------------------- stockText helpers
test('the low-stock line is 3 (must match the API)', () => {
  assert.equal(LOW_STOCK_AT, 3);
  assert.equal(labelForStock(0), 'sold_out');
  assert.equal(labelForStock(1), 'low');
  assert.equal(labelForStock(3), 'low');
  assert.equal(labelForStock(4), 'in_stock');
});

test('stockText: words for low and sold out, nothing for in stock or unknown', () => {
  assert.deepEqual(stockText('low', 3), { text: 'Only 3 left', tone: 'low' });
  assert.deepEqual(stockText('low', null), { text: 'Few left', tone: 'low' });
  assert.deepEqual(stockText('low', 0), { text: 'Few left', tone: 'low' });
  assert.deepEqual(stockText('sold_out'), { text: 'Sold out', tone: 'out' });
  assert.equal(stockText('in_stock'), null);
  assert.equal(stockText('constructor'), null);
});

test('ownerStockText always has a word, including In stock', () => {
  assert.deepEqual(ownerStockText('in_stock'), { text: 'In stock', tone: 'ok' });
  assert.equal(ownerStockText('sold_out').text, 'Sold out');
});

// ---------------------------------------------------------------- sizesToBody
test('options on: body has names and one row per table row, numbers real, price in cents', () => {
  const body = sizesToBody(optionsState([row('S', 'Floral', '3'), row('S', 'Kitenge', '0', '3,200')]));
  assert.deepEqual(body, {
    option1Name: 'Size',
    option2Name: 'Pattern',
    variants: [
      { option1Value: 'S', option2Value: 'Floral', stock: 3, priceCents: null },
      { option1Value: 'S', option2Value: 'Kitenge', stock: 0, priceCents: 320000 },
    ],
  });
});

test('existing rows keep id and updatedAt; new rows have neither; React key is never sent', () => {
  const body = sizesToBody(optionsState([
    row('S', 'Floral', '3', '', { id: 'id-1', updatedAt: '2026-01-01T00:00:00.000Z' }),
    row('M', 'Floral', '5'),
  ]));
  assert.equal(body.variants[0].id, 'id-1');
  assert.equal(body.variants[0].updatedAt, '2026-01-01T00:00:00.000Z');
  assert.equal('id' in body.variants[1], false);
  assert.equal(JSON.stringify(body).includes('row-'), false);
});

test('a blank second name switches the second column off (values are not sent)', () => {
  const s = { ...optionsState([row('S', 'ignored', '2')]), option2Name: '   ' };
  const body = sizesToBody(s);
  assert.equal(body.option2Name, null);
  assert.equal(body.variants[0].option2Value, null);
});

test('plain product with a number: one row with no choices; reuses the existing row id', () => {
  const s = { ...emptySizes(), plainStock: '12', plainRow: { id: 'p-1', updatedAt: 'T' } };
  assert.deepEqual(sizesToBody(s), {
    option1Name: null, option2Name: null,
    variants: [{ id: 'p-1', updatedAt: 'T', option1Value: null, option2Value: null, stock: 12, priceCents: null }],
  });
});

test('plain product with a blank number: NO rows are sent (stock not tracked)', () => {
  assert.deepEqual(sizesToBody(emptySizes()), { option1Name: null, option2Name: null, variants: [] });
});

// ---------------------------------------------------------------- sizesFromApi
test('sizesFromApi: a product with options becomes a table; cents become shillings', () => {
  const s = sizesFromApi({
    option1_name: 'Size', option2_name: null,
    variants: [{ id: 'a', option1_value: 'S', option2_value: null, stock: 3, price_cents: 320000, updated_at: 'T' }],
  });
  assert.equal(s.hasOptions, true);
  assert.equal(s.option2Name, '');
  assert.equal(s.rows[0].stock, '3');
  assert.equal(s.rows[0].price, '3200');
  assert.equal(s.rows[0].id, 'a');
});

test('sizesFromApi: single value-less row is the plain stock; no rows is untracked; null is safe', () => {
  const plain = sizesFromApi({ option1_name: null, option2_name: null,
    variants: [{ id: 'p', option1_value: null, option2_value: null, stock: 7, price_cents: null, updated_at: 'T' }] });
  assert.equal(plain.hasOptions, false);
  assert.equal(plain.plainStock, '7');
  assert.deepEqual(plain.plainRow, { id: 'p', updatedAt: 'T' });
  assert.equal(sizesFromApi({ option1_name: null, option2_name: null, variants: [] }).plainStock, '');
  assert.equal(sizesFromApi(null).hasOptions, false);
});

test('round trip: from the API and straight back gives an identical body (no pointless save)', () => {
  const api = {
    option1_name: 'Size', option2_name: 'Pattern',
    variants: [{ id: 'a', option1_value: 'S', option2_value: 'Floral', stock: 3, price_cents: null, updated_at: 'T' }],
  };
  assert.equal(sameSizes(sizesFromApi(api), sizesFromApi(api)), true);
});

// ---------------------------------------------------------------- validateSizes
test('valid table passes', () => {
  assert.equal(validateSizes(optionsState([row('S', 'Floral', '3'), row('M', 'Floral', '0')])).ok, true);
});

test('options on with no rows is refused', () => {
  const { ok, errors } = validateSizes(optionsState([]));
  assert.equal(ok, false);
  assert.match(errors.general, /Add at least one row/);
});

test('missing first name, missing values and bad stock are all caught per row', () => {
  const r = row('', '', '12a');
  const { ok, errors } = validateSizes({ ...optionsState([r]), option1Name: '  ' });
  assert.equal(ok, false);
  assert.ok(errors.option1Name);
  assert.ok(errors.rows[r.key].option1Value);
  assert.ok(errors.rows[r.key].option2Value);
  assert.ok(errors.rows[r.key].stock);
});

test('stock: digits only, up to 100,000', () => {
  for (const bad of ['', '-1', '1.5', '1e3', '100001', 'abc', '1 2']) {
    assert.equal(validateSizes(optionsState([row('S', 'F', bad)])).ok, false, `"${bad}" should fail`);
  }
  for (const good of ['0', '7', '100000', ' 5 ']) {
    assert.equal(validateSizes(optionsState([row('S', 'F', good)])).ok, true, `"${good}" should pass`);
  }
});

test('price: empty is fine, a real price is fine, nonsense is refused', () => {
  assert.equal(validateSizes(optionsState([row('S', 'F', '1', '')])).ok, true);
  assert.equal(validateSizes(optionsState([row('S', 'F', '1', '3200.50')])).ok, true);
  assert.equal(validateSizes(optionsState([row('S', 'F', '1', 'abc')])).ok, false);
});

test('the same choice twice is refused (capitals do not matter) on the LATER row', () => {
  const a = row('S', 'Floral', '1');
  const b = row('s', 'FLORAL', '2');
  const { ok, errors } = validateSizes(optionsState([a, b]));
  assert.equal(ok, false);
  assert.equal(errors.rows[a.key], undefined);
  assert.match(errors.rows[b.key].option1Value, /already in the list/);
});

test('the second column off: its values are not required and not compared', () => {
  const s = { ...optionsState([row('S', '', '1'), row('M', '', '2')]), option2Name: '' };
  assert.equal(validateSizes(s).ok, true);
});

test('more than 30 rows is refused', () => {
  const many = Array.from({ length: 31 }, (_, i) => row(`S${i}`, 'F', '1'));
  assert.equal(validateSizes(optionsState(many)).ok, false);
});

test('plain stock: blank is fine, a number is fine, junk is refused', () => {
  assert.equal(validateSizes({ ...emptySizes(), plainStock: '' }).ok, true);
  assert.equal(validateSizes({ ...emptySizes(), plainStock: '12' }).ok, true);
  assert.equal(validateSizes({ ...emptySizes(), plainStock: 'x' }).ok, false);
});

// ---------------------------------------------------------------- serverErrorsToSizes
test('server errors land on the right row and field', () => {
  const rows = [row('S', 'F', '1'), row('M', 'F', '2')];
  const errors = serverErrorsToSizes(
    { 'variants.1.stock': 'bad', 'variants.0.option1Value': 'This choice is already in the list', option1Name: 'Name option 1 first' },
    optionsState(rows));
  assert.ok(errors.rows[rows[1].key].stock);
  assert.equal(errors.rows[rows[0].key].option1Value, 'This choice is already in the list');
  assert.equal(errors.option1Name, 'Name option 1 first');
  assert.equal(hasSizeErrors(errors), true);
  assert.equal(hasSizeErrors({ rows: {} }), false);
});

test('server errors in plain mode land on the single stock box', () => {
  const errors = serverErrorsToSizes({ 'variants.0.stock': 'bad' }, { ...emptySizes(), plainStock: '5' });
  assert.ok(errors.plainStock);
});

// ---------------------------------------------------------------- words and totals
test('sizesTotal adds only real numbers', () => {
  assert.equal(sizesTotal(optionsState([row('S', 'F', '4'), row('M', 'F', '6'), row('L', 'F', 'x'), row('XL', 'F', '2')])), 12);
  assert.equal(sizesTotal({ ...emptySizes(), plainStock: '9' }), 9);
  assert.equal(sizesTotal(emptySizes()), 0);
});

test('rowStatus: the words buyers will see, or null while typing', () => {
  assert.equal(rowStatus(row('S', 'F', '6')).text, 'In stock');
  assert.equal(rowStatus(row('S', 'F', '2')).text, 'Only 2 left');
  assert.equal(rowStatus(row('S', 'F', '0')).text, 'Sold out');
  assert.equal(rowStatus(row('S', 'F', '')), null);
  assert.equal(rowStatus(row('S', 'F', 'abc')), null);
});

test('previewStockNote: sold out, only N left in <choice>, or nothing', () => {
  assert.equal(previewStockNote(optionsState([row('S', 'F', '0'), row('M', 'F', '0')])), 'Sold out');
  assert.equal(previewStockNote(optionsState([row('S', 'Blue', '6'), row('L', 'Blue', '2')])), 'Only 2 left in L Blue');
  assert.equal(previewStockNote(optionsState([row('S', 'F', '6'), row('M', 'F', '9')])), null);
  assert.equal(previewStockNote(emptySizes()), null);
  assert.equal(previewStockNote({ ...emptySizes(), plainStock: '2' }), 'Only 2 left');
  assert.equal(previewStockNote({ ...emptySizes(), plainStock: '0' }), 'Sold out');
  assert.equal(previewStockNote({ ...emptySizes(), plainStock: '20' }), null);
});

// ---------------------------------------------------------------- productFields
test('validateAbout: name and price', () => {
  assert.deepEqual(validateAbout({ name: 'Dress', price: '2800' }), {});
  assert.ok(validateAbout({ name: '  ', price: '2800' }).name);
  assert.ok(validateAbout({ name: 'Dress', price: '' }).price);
  assert.ok(validateAbout({ name: 'Dress', price: '99999999999' }).price);
  assert.deepEqual(validateAbout({ name: 'Dress', price: '2,800.50' }), {});
});

test('five phone steps and three status choices', () => {
  assert.deepEqual(STEPS.map((s) => s.n), [1, 2, 3, 4, 5]);
  assert.deepEqual(STATUS_OPTIONS.map((o) => o.value), ['active', 'draft', 'archived']);
});
