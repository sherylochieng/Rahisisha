/**
 * FILE: apps/web/tests/costsView.test.mjs   (Week 31 Day 2, Add costs quick list: the plain rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/costsView.test.md : the guide for this file.
 *  - apps/web/src/lib/costsView.js : the rules under test.
 *  - apps/api/src/services/costsParams.js : the API limits the web must equal (test 9).
 *
 * WHY THIS FILE EXISTS: proves with no browser that blank boxes are never sent, bad numbers are caught, the sentences are right and the
 *      web and API agree on page size and the biggest cost.
 * HOW TO USE: node --test tests/costsView.test.mjs
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the matching function in costsView.js.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COSTS_PAGE_SIZE, parseCostsPageParams, costsHref, costsApiPath, costRows, draftsToItems, fillLines, saveSummary,
} from '../src/lib/costsView.js';
import { MAX_COST_CENTS } from '../src/lib/costPrice.js';

// WHAT THIS IS: two API rows as the page receives them.
const api = [
  { name: 'Floral dress', units: 24, priceCents: 260000, futureReady: true },
  { name: 'Gamma bag', units: 1, priceCents: 400000, futureReady: false },
];
const rows = costRows(api);

// REAL LIFE: a hand-typed ?page=abc must show page 1.
test('1. page words are safe and page 1 has no ?page', () => {
  assert.deepEqual(parseCostsPageParams({}), { page: 1 });
  assert.deepEqual(parseCostsPageParams({ page: 'abc' }), { page: 1 });
  assert.deepEqual(parseCostsPageParams({ page: ['3', '4'] }), { page: 3 });
  assert.deepEqual(parseCostsPageParams({ page: '2000' }), { page: 1 });
  assert.equal(costsHref({ page: 1 }), '/costs');
  assert.equal(costsHref({ page: 3 }), '/costs?page=3');
  assert.equal(costsApiPath({ page: 2 }), '/costs?page=2');
  assert.equal(costsApiPath(), '/costs');
});

// REAL LIFE: the owner reads "24 sold · last price KES 2,600" to decide what the product cost.
test('2. a row shows units and the last price', () => {
  assert.equal(rows[0].detail, '24 sold · last price KES 2,600');
  assert.equal(rows[1].futureReady, false);
  assert.deepEqual(costRows(undefined), []);
  assert.deepEqual(costRows('nope'), []);
});

// REAL LIFE: an empty box must never become a cost of 0 (profit would look perfect and be wrong).
test('3. blank boxes are skipped, never 0', () => {
  const r = draftsToItems(rows, { 'Floral dress': '   ', 'Gamma bag': '' });
  assert.deepEqual(r, { items: [], errors: {} });
});

// REAL LIFE: "1200" shillings must travel as 120000 cents.
test('4. a good amount becomes whole cents', () => {
  assert.deepEqual(draftsToItems(rows, { 'Floral dress': '1200' }).items, [{ name: 'Floral dress', costCents: 120000 }]);
  assert.deepEqual(draftsToItems(rows, { 'Gamma bag': '99.50' }).items, [{ name: 'Gamma bag', costCents: 9950 }]);
});

// REAL LIFE: a typo like "12x" is marked under its box and nothing is sent for it.
test('5. a bad amount is an error for that product only', () => {
  const r = draftsToItems(rows, { 'Floral dress': '12x', 'Gamma bag': '300' });
  assert.equal(r.errors['Floral dress'], 'Type a number like 900');
  assert.deepEqual(r.items, [{ name: 'Gamma bag', costCents: 30000 }]);
  assert.equal(draftsToItems(rows, { 'Gamma bag': '-5' }).errors['Gamma bag'], 'Type a number like 900');
});

// REAL LIFE: before saving, the owner sees exactly how many past sales will change.
test('6. the will-get-a-cost sentence follows the switch', () => {
  assert.deepEqual(fillLines(rows, { 'Floral dress': '1200' }, true), ['Floral dress: 24 past sales will get a cost']);
  assert.deepEqual(fillLines(rows, { 'Gamma bag': '300' }, true), ['Gamma bag: 1 past sale will get a cost']);
  assert.deepEqual(fillLines(rows, { 'Floral dress': '1200' }, false), ['Floral dress: past sales stay as they are']);
  assert.deepEqual(fillLines(rows, {}, true), []);
});

// REAL LIFE: after saving, the owner hears what changed and which products need opening.
test('7. the save summary counts lines and warns about products with no sizes', () => {
  const s = saveSummary([
    { name: 'Floral dress', linesFilled: 24, futureReady: true },
    { name: 'Gamma bag', linesFilled: 1, futureReady: false },
  ]);
  assert.equal(s.headline, 'Saved 2 products. 25 past sales now have a cost.');
  assert.equal(s.notes.length, 1);
  assert.match(s.notes[0].text, /Gamma bag has no sizes yet/);
  assert.equal(s.notes[0].href, '/products?q=Gamma+bag');
  assert.equal(saveSummary([{ name: 'A', linesFilled: 0, futureReady: true }]).headline, 'Saved 1 product.');
  assert.equal(saveSummary(undefined).headline, 'Saved 0 products.');
});

// REAL LIFE: if the web and API limits drift apart, page numbers lie or a valid cost is refused.
test('8. page size and the biggest cost equal the API', async () => {
  const apiSide = await import('../../api/src/services/costsParams.js');
  assert.equal(COSTS_PAGE_SIZE, apiSide.COSTS_PAGE_SIZE);
  assert.equal(MAX_COST_CENTS, apiSide.MAX_COST_CENTS);
});

// REAL LIFE: the Sales note and the Today rows must open the same page.
test('9. the Sales note and the Today cost row point at /costs', async () => {
  const { missingCostNote } = await import('../src/lib/salesProductsView.js');
  const { todayRows } = await import('../src/lib/todayView.js');
  assert.equal(missingCostNote({ missingCost: { products: 2, units: 3 } }).href, '/costs');
  assert.equal(todayRows([{ kind: 'cost', id: null, name: 'X', units: 1 }])[0].href, '/costs');
});
