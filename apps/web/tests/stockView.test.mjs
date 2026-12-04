// =============================================================================
// FILE: apps/web/tests/stockView.test.mjs   (Week 30 Day 5, Batch C1: the Stock page)
// RELATED FILES: apps/web/src/lib/stockView.js (what it tests), apps/web/docs/tests/stockView.test.md (guide),
//                apps/web/tests/quickStock.test.mjs (the digits-only rule it builds on)
// WHY THIS FILE EXISTS: the Stock page's words and gates are plain functions; these tests pin them without a browser.
// WHERE USED: cd apps/web && node --test tests/stockView.test.mjs   Expect: 11 passed.
// WHEN SOMETHING GOES WRONG: read the REAL LIFE line above the failing test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STOCK_PILLS, parseStockParams, stockHref, pillText, stockWords, sizesSummary, variantChoices,
  checkAddQuantity, afterAddText, historyView,
} from '../src/lib/stockView.js';

// REAL LIFE: a hand-typed odd address never gives an error page.
test('1. parseStockParams keeps a good pill, ignores a bad one, trims and cuts the search', () => {
  assert.deepEqual(parseStockParams({ filter: 'low', q: '  dress ' }), { filter: 'low', q: 'dress' });
  assert.deepEqual(parseStockParams({ filter: 'everything' }), { filter: 'all', q: '' });
  assert.deepEqual(parseStockParams({}), { filter: 'all', q: '' });
  assert.equal(parseStockParams({ q: 'a'.repeat(300) }).q.length, 100);
  assert.deepEqual(parseStockParams({ filter: ['out', 'low'] }), { filter: 'out', q: '' });
});

// REAL LIFE: the pill and the search keep each other; All with nothing is the short address.
test('2. stockHref builds short, clean addresses', () => {
  assert.equal(stockHref(), '/stock');
  assert.equal(stockHref({ filter: 'low' }), '/stock?filter=low');
  assert.equal(stockHref({ filter: 'out', q: 'red dress' }), '/stock?filter=out&q=red+dress');
  assert.equal(stockHref({ q: 'A&B' }), '/stock?q=A%26B');
});

// REAL LIFE: the pills read "All 24", "Running low 3", "Sold out 1"; a missing number is 0.
test('3. pillText shows the number and never NaN', () => {
  assert.deepEqual(STOCK_PILLS.map((p) => p.value), ['all', 'low', 'out']);
  assert.equal(pillText(STOCK_PILLS[1], { all: 24, low: 3, out: 1 }), 'Running low 3');
  assert.equal(pillText(STOCK_PILLS[2], {}), 'Sold out 0');
  assert.equal(pillText(STOCK_PILLS[0], undefined), 'All 0');
});

// REAL LIFE: the colour of the number on each row: red when sold out, amber when low, green otherwise.
test('4. stockWords maps the API labels to words and tones', () => {
  assert.deepEqual(stockWords('sold_out'), { text: 'Sold out', tone: 'out' });
  assert.deepEqual(stockWords('low'), { text: 'Running low', tone: 'low' });
  assert.deepEqual(stockWords('in_stock'), { text: 'In stock', tone: 'ok' });
  assert.deepEqual(stockWords('something new'), { text: 'In stock', tone: 'ok' });
});

// REAL LIFE: the small grey line "M 3, L 5"; a product with one stock number has none.
test('5. sizesSummary lists named sizes and is empty for one stock number', () => {
  assert.equal(sizesSummary([{ label: 'M', stock: 3 }, { label: 'L', stock: 5 }]), 'M 3, L 5');
  assert.equal(sizesSummary([{ label: null, stock: 2 }]), '');
  assert.equal(sizesSummary(), '');
});

// REAL LIFE: the "which size?" box reads "M (3)" or "Stock (2)".
test('6. variantChoices words each size, and a plain product has one "Stock" choice', () => {
  assert.deepEqual(variantChoices([{ id: 'a', label: 'M', stock: 3 }]), [{ id: 'a', text: 'M (3)', stock: 3 }]);
  assert.equal(variantChoices([{ id: 'b', label: null, stock: 2 }])[0].text, 'Stock (2)');
});

// REAL LIFE: a typo such as nothing, 0, 10 or 1o must be handled before it ever reaches the stock number.
test('7. checkAddQuantity accepts 1 to 100,000 and explains everything else', () => {
  assert.deepEqual(checkAddQuantity('10'), { ok: true, quantity: 10 });
  assert.deepEqual(checkAddQuantity(' 7 '), { ok: true, quantity: 7 });
  assert.equal(checkAddQuantity('').ok, false);
  assert.equal(checkAddQuantity('').message, 'Enter how many arrived');
  assert.equal(checkAddQuantity('0').message, 'Enter 1 or more');
  assert.equal(checkAddQuantity('1o').quantity, 1); // letters are dropped while typing, so 1o means 1
  assert.equal(checkAddQuantity('100000').ok, true);
  assert.equal(checkAddQuantity('100001').ok, false);
});

// REAL LIFE: the sentence under the box.
test('8. afterAddText says where the stock goes, and warns past the limit', () => {
  assert.equal(afterAddText(2, 10), 'Stock goes from 2 to 12.');
  assert.equal(afterAddText(99999, 5).startsWith('That would pass'), true);
  assert.equal(afterAddText(undefined, 3), 'Stock goes from 0 to 3.');
});

// REAL LIFE: "+10 Added by you", "-1 Sold", with a plus or minus every time.
test('9. historyView signs the number and names each kind of line', () => {
  const a = historyView({ id: '1', type: 'import', quantity: 10, note: 'From Gikomba', sizeLabel: null, createdAt: '2026-12-03T14:20:00.000Z' });
  assert.equal(a.quantityText, '+10');
  assert.equal(a.tone, 'up');
  assert.equal(a.title, 'Added by you');
  assert.equal(a.detail, 'From Gikomba');
  const b = historyView({ id: '2', type: 'sale', quantity: -1, note: null, orderId: 'o1', sizeLabel: 'M', createdAt: '2026-12-03T11:05:00.000Z' });
  assert.equal(b.quantityText, '-1');
  assert.equal(b.tone, 'down');
  assert.equal(b.title, 'Sold');
  assert.equal(b.detail, 'Paid order');
  assert.equal(b.sizeLabel, 'M');
});

// REAL LIFE: the time is shown in Nairobi time (17:20), not the server's.
test('10. historyView shows the Nairobi time', () => {
  const v = historyView({ id: '3', type: 'adjustment', quantity: 4, note: 'x', createdAt: '2026-12-03T14:20:00.000Z' });
  assert.match(v.when, /17:20/);
});

// REAL LIFE: an odd line from a future API never shows NaN, undefined or a blank title.
test('11. historyView copes with missing and unknown values', () => {
  const v = historyView({ id: '4', type: 'mystery' });
  assert.equal(v.quantityText, '0');
  assert.equal(v.title, 'Stock changed');
  assert.equal(v.detail, '');
  assert.equal(v.when, '');
});
