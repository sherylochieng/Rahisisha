// =============================================================================
// FILE: apps/web/tests/stockView.test.mjs   (Week 30 Day 5, Batch C1: the Stock page)
// RELATED FILES: apps/web/src/lib/stockView.js (what it tests), apps/web/docs/tests/stockView.test.md (guide),
//                apps/web/tests/quickStock.test.mjs (the digits-only rule it builds on)
// WHY THIS FILE EXISTS: the Stock page's words and gates are plain functions; these tests pin them without a browser.
// WHERE USED: cd apps/web && node --test tests/stockView.test.mjs   Expect: 19 passed (11 from Batch C1, 8 added in Batch C1b).
// WHEN SOMETHING GOES WRONG: read the REAL LIFE line above the failing test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STOCK_PILLS, parseStockParams, stockHref, pillText, stockWords, sizesSummary, variantChoices,
  checkAddQuantity, afterAddText, historyView,
  STOCK_SORTS, DEFAULT_SORT, checkCountQuantity, inStockCount, stockNumberText, lastAddedText, initialOf, recentView, recentSummary,
} from '../src/lib/stockView.js';

// REAL LIFE: a hand-typed odd address never gives an error page.
test('1. parseStockParams keeps a good pill, ignores a bad one, trims and cuts the search', () => {
  // (Batch C1b) the answer also carries category, sort and page; their defaults are '', 'lowest' and 1.
  const rest = { category: '', sort: 'lowest', page: 1 };
  assert.deepEqual(parseStockParams({ filter: 'low', q: '  dress ' }), { filter: 'low', q: 'dress', ...rest });
  assert.deepEqual(parseStockParams({ filter: 'everything' }), { filter: 'all', q: '', ...rest });
  assert.deepEqual(parseStockParams({}), { filter: 'all', q: '', ...rest });
  assert.equal(parseStockParams({ q: 'a'.repeat(300) }).q.length, 100);
  assert.deepEqual(parseStockParams({ filter: ['out', 'low'] }), { filter: 'out', q: '', ...rest });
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
  assert.deepEqual(STOCK_PILLS.map((p) => p.value), ['all', 'low', 'out', 'uncounted']);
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

// REAL LIFE (Batch C1b): a link a friend sends, with a category, a sort and a page, still works; nonsense is ignored, never an error.
test('12. parseStockParams reads category, sort and page and ignores nonsense', () => {
  const got = parseStockParams({ category: 'womens-fashion', sort: 'name', page: '3' });
  assert.deepEqual(got, { filter: 'all', q: '', category: 'womens-fashion', sort: 'name', page: 3 });
  assert.equal(parseStockParams({ category: 'none' }).category, 'none');
  assert.equal(parseStockParams({ category: 'Not A Slug!' }).category, '');
  assert.equal(parseStockParams({ sort: 'sideways' }).sort, DEFAULT_SORT);
  for (const bad of ['0', '-4', '2.5', 'abc', '', '999999']) assert.equal(parseStockParams({ page: bad }).page, 1);
  assert.deepEqual(STOCK_SORTS.map((c) => c.value), ['lowest', 'newest', 'oldest', 'name', 'added']);
});

// REAL LIFE (Batch C1b): going to page 2 or picking a category keeps the pill, the search and the sort.
test('13. stockHref keeps every choice and leaves out the defaults', () => {
  assert.equal(stockHref({ category: 'none' }), '/stock?category=none');
  assert.equal(stockHref({ sort: 'lowest', page: 1 }), '/stock');
  assert.equal(stockHref({ sort: 'name' }), '/stock?sort=name');
  assert.equal(stockHref({ page: 2 }), '/stock?page=2');
  assert.equal(
    stockHref({ filter: 'uncounted', q: 'oil', category: 'food-and-groceries', sort: 'newest', page: 3 }),
    '/stock?filter=uncounted&q=oil&category=food-and-groceries&sort=newest&page=3'
  );
});

// REAL LIFE (Batch C1b): the Not counted pill reads its number from the API's notCounted; Not counted is grey, never "Sold out".
test('14. the Not counted pill and words', () => {
  const pill = STOCK_PILLS.find((p) => p.value === 'uncounted');
  assert.equal(pillText(pill, { all: 17, notCounted: 14 }), 'Not counted 14');
  assert.equal(pillText(pill, {}), 'Not counted 0');
  assert.deepEqual(stockWords('not_counted'), { text: 'Not counted', tone: 'none' });
});

// REAL LIFE (Batch C1b): the first summary card and the stock column for a product that was never counted.
test('15. inStockCount and stockNumberText', () => {
  assert.equal(inStockCount({ all: 17, low: 1, out: 1, notCounted: 14 }), 1);
  assert.equal(inStockCount({ all: 2, low: 5 }), 0);
  assert.equal(inStockCount(), 0);
  assert.equal(stockNumberText(12), '12');
  assert.equal(stockNumberText(0), '0');
  assert.equal(stockNumberText(null), '-');
});

// REAL LIFE (Batch C1b): the Last added column and the photo-less tile.
test('16. lastAddedText and initialOf', () => {
  assert.equal(lastAddedText(null), 'Never');
  assert.equal(lastAddedText(''), 'Never');
  assert.match(lastAddedText('2026-12-03T08:00:00Z'), /3 Dec/);
  assert.equal(initialOf('handbag'), 'H');
  assert.equal(initialOf('  kitenge'), 'K');
  assert.equal(initialOf(''), '?');
  assert.equal(initialOf(null), '?');
});

// REAL LIFE (Batch C1b): the Recent changes strip shows the product name with the signed words.
test('17. recentView adds the product name to the history words', () => {
  const v = recentView({ id: 'a', type: 'import', quantity: 10, note: 'From Gikomba', productName: 'Handbag', sizeLabel: null, createdAt: '2026-12-03T14:20:00Z' });
  assert.equal(v.productName, 'Handbag');
  assert.equal(v.quantityText, '+10');
  assert.equal(v.title, 'Added by you');
  assert.equal(v.detail, 'From Gikomba');
  assert.equal(recentView({ id: 'b', type: 'sale', quantity: -1, createdAt: '2026-12-03T14:20:00Z' }).productName, 'A product');
});

// REAL LIFE (Batch C1b): the first count may be 0 ("I counted: none"), never blank, never past the shelf limit.
test('18. checkCountQuantity allows 0 to 100,000 and explains everything else', () => {
  assert.deepEqual(checkCountQuantity('12'), { ok: true, quantity: 12 });
  assert.deepEqual(checkCountQuantity('0'), { ok: true, quantity: 0 });
  assert.deepEqual(checkCountQuantity('a7b'), { ok: true, quantity: 7 });
  assert.equal(checkCountQuantity('').ok, false);
  assert.equal(checkCountQuantity('').message, 'Enter how many you have');
  assert.equal(checkCountQuantity('100001').ok, false);
});

// REAL LIFE (Batch C1b): the closed Recent changes bar must count only TODAY's changes (Nairobi day) and name the latest one.
test('19. recentSummary counts today in Nairobi time and names the newest change', () => {
  const now = new Date('2026-12-04T17:00:00Z'); // 20:00 in Nairobi on 4 Dec
  const line = (id, iso, quantity) => ({ id, type: 'import', quantity, note: null, productId: 'p', productName: 'JEZI', sizeLabel: null, createdAt: iso });
  const items = [
    line('1', '2026-12-04T16:11:00Z', 6),
    line('2', '2026-12-04T13:23:00Z', 11),
    line('3', '2026-12-03T11:00:00Z', 4),
  ];
  const s = recentSummary(items, now);
  assert.equal(s.todayCount, 2);
  assert.equal(s.countText, '2 today');
  assert.ok(s.lastText.startsWith('+6 JEZI'));
  assert.equal(recentSummary([], now).countText, 'None today');
  assert.equal(recentSummary([], now).lastText, '');
  assert.equal(recentSummary(items.slice(0, 2), now, 2).countText, '2+ today');
  // 21:30 UTC is already the next day in Nairobi (00:30 on 5 Dec).
  assert.equal(recentSummary([line('4', '2026-12-04T21:30:00Z', 1)], new Date('2026-12-04T22:00:00Z')).todayCount, 1);
});
