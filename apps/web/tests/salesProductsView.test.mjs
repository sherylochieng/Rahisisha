/**
 * FILE: apps/web/tests/salesProductsView.test.mjs   (Week 31 Day 1, Sales page)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/salesProductsView.test.md : the guide for this file.
 *  - apps/web/src/lib/salesProductsView.js : the file under test.
 *  - apps/web/src/lib/salesView.js : the All time tab and its comparison words.
 *  - apps/api/src/services/salesProductsParams.js : the API's sort words, compared in test 12.
 *
 * WHY THIS FILE EXISTS: money words and safe address rules for the Sales page are pure, so they are proved here with plain node --test.
 * HOW TO USE: node --test tests/salesProductsView.test.mjs
 * WHEN A TEST FAILS: see the guide. Tests 5 to 8 are money words (urgent); 12 means the website and API disagree on the sort words.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SALES_SORT_CHOICES, DEFAULT_SALES_SORT, SALES_TABLE_COLUMNS, parseSalesPageParams, salesPageHref, salesProductsApiPath, salesTabHref,
  hasSalesNarrowing, salesProductRows, salesProfitTile, missingCostNote, barsTitle, salesTableEmpty,
} from '../src/lib/salesProductsView.js';
import { PERIOD_TABS, percentVersusBefore } from '../src/lib/salesView.js';

// REAL LIFE: the address is typed by anyone; it must never break the page.
test('1. parseSalesPageParams keeps good words and replaces bad ones with defaults', () => {
  assert.deepEqual(parseSalesPageParams({ period: '30d', q: ' dress ', sort: 'profit', category: 'shoes', page: '2' }),
    { period: '30d', q: 'dress', sort: 'profit', category: 'shoes', page: 2 });
  assert.deepEqual(parseSalesPageParams({}), { period: '7d', q: '', sort: 'sales', category: '', page: 1 });
  assert.deepEqual(parseSalesPageParams({ period: 'year', sort: 'drop table', page: '-3' }), { period: '7d', q: '', sort: 'sales', category: '', page: 1 });
  assert.equal(parseSalesPageParams(undefined).period, '7d');
});

// REAL LIFE: Next.js gives an array when a word repeats; a long paste must be cut.
test('2. a repeated word uses the first one and a long search is cut to 60', () => {
  assert.equal(parseSalesPageParams({ period: ['today', '30d'] }).period, 'today');
  assert.equal(parseSalesPageParams({ q: 'a'.repeat(200) }).q.length, 60);
  assert.equal(parseSalesPageParams({ page: '1001' }).page, 1);
});

// REAL LIFE: the All time tab exists and is the last one, after the four the owner already knows.
test('3. the tabs end with All time', () => {
  assert.deepEqual(PERIOD_TABS.map((t) => t.value), ['today', '7d', '30d', 'month', 'all']);
  assert.equal(parseSalesPageParams({ period: 'all' }).period, 'all');
});

// REAL LIFE: shared links keep the view; defaults stay out so links stay short.
test('4. salesPageHref keeps the words and leaves defaults out', () => {
  assert.equal(salesPageHref({}), '/sales');
  assert.equal(salesPageHref({ period: '7d' }), '/sales');
  assert.equal(salesPageHref({ period: '30d', q: 'dress', sort: 'profit', category: 'shoes', page: 3 }), '/sales?period=30d&q=dress&sort=profit&category=shoes&page=3');
  assert.equal(salesPageHref({ period: 'all' }), '/sales?period=all');
});

// REAL LIFE: the API always gets the period, so a missing word never depends on a default in two places.
test('5. salesProductsApiPath always carries the period', () => {
  assert.equal(salesProductsApiPath({}), '/sales/products?period=7d');
  assert.equal(salesProductsApiPath({ period: 'all', sort: 'name', page: 2 }), '/sales/products?period=all&sort=name&page=2');
});

// REAL LIFE: switching tab keeps what you typed but starts the sort, category and page again.
test('6. a period tab keeps the search word only', () => {
  assert.equal(salesTabHref('30d', 'dress'), '/sales?period=30d&q=dress');
  assert.equal(salesTabHref('7d', ''), '/sales');
});

// REAL LIFE: the owner reads her money here; a missing cost price must never look like a profit of 0.
test('7. a costed row shows money, profit and margin; an uncosted one says No cost yet', () => {
  const [a, b] = salesProductRows([
    { name: 'Floral dress', sold: 24, salesCents: 6240000, profitCents: 2160000, marginPercent: 35, missingUnits: 0 },
    { name: 'Linen set', sold: 11, salesCents: 2860000, profitCents: null, marginPercent: null, missingUnits: 11 },
  ]);
  assert.deepEqual({ ...a }, { key: 'Floral dress', name: 'Floral dress', href: a.href, soldText: '24', salesText: 'KES 62,400', hasProfit: true,
    profitText: 'KES 21,600', marginText: '35%', isLoss: false, partialText: '' });
  assert.equal(b.profitText, 'No cost yet');
  assert.equal(b.marginText, '-');
  assert.equal(b.hasProfit, false);
  assert.equal(b.partialText, '');
});

// REAL LIFE: a loss must show red and a minus, and a partly costed product says how many units are left out.
test('8. a loss is negative and flagged, and partial cost is explained', () => {
  const [loss, partial] = salesProductRows([
    { name: 'Clearance', sold: 2, salesCents: 100000, profitCents: -20000, marginPercent: -20, missingUnits: 0 },
    { name: 'Alpha', sold: 3, salesCents: 300000, profitCents: 80000, marginPercent: 40, missingUnits: 1 },
  ]);
  assert.equal(loss.profitText, '-KES 200');
  assert.equal(loss.isLoss, true);
  assert.equal(partial.partialText, '1 unit without cost');
});

// REAL LIFE: each row opens the Products list searched for that product.
test('9. a row links to the Products list searched for its name', () => {
  const [row] = salesProductRows([{ name: 'Floral dress', sold: 1, salesCents: 100, profitCents: 10, marginPercent: 10, missingUnits: 0 }]);
  assert.match(row.href, /^\/products\?/);
  assert.match(row.href, /Floral/);
  assert.deepEqual(salesProductRows(undefined), []);
});

// REAL LIFE: the Profit tile.
test('10. the Profit tile shows profit and margin, a dash without costs, and a quiet line when unavailable', () => {
  assert.deepEqual(salesProfitTile({ profitCents: 1540000, marginPercent: 32, missingCost: { products: 0, units: 0 } }),
    { value: 'KES 15,400', hint: '32% margin', hintTone: 'up' });
  assert.equal(salesProfitTile({ profitCents: -5000, marginPercent: -5, missingCost: { products: 0 } }).hintTone, 'down');
  assert.deepEqual(salesProfitTile({ profitCents: 0, marginPercent: null, missingCost: { products: 2, units: 5 } }),
    { value: '-', hint: 'Add cost prices to see profit', hintTone: 'flat' });
  assert.equal(salesProfitTile({ profitCents: 0, marginPercent: null, missingCost: { products: 0, units: 0 } }).hint, 'Appears after your first sale');
  assert.equal(salesProfitTile(undefined).value, '-');
  assert.equal(salesProfitTile(null).hint, 'Profit is not available right now');
});

// REAL LIFE: the orange line under the table, only when needed, with a way to fix it.
test('11. the missing cost note appears only when products lack a cost', () => {
  assert.equal(missingCostNote({ missingCost: { products: 0, units: 0 } }), null);
  assert.equal(missingCostNote(undefined), null);
  const one = missingCostNote({ missingCost: { products: 1, units: 2 } });
  assert.match(one.text, /1 product has no cost price yet, so its profit is left out/);
  assert.match(missingCostNote({ missingCost: { products: 3, units: 4 } }).text, /3 products have no cost price yet, so their profit/);
  assert.equal(one.href, '/costs'); // (Week 31 Day 2) the Add costs quick list
});

// REAL LIFE: the website and the API must agree on the sort words, or a sort would silently fall back to Most sales.
test('12. the web sort words match the API allow-list', async () => {
  const api = await import('../../api/src/services/salesProductsParams.js');
  assert.deepEqual(SALES_SORT_CHOICES.map((c) => c.value), api.SALES_PRODUCT_SORTS);
  assert.equal(DEFAULT_SALES_SORT, api.SALES_PRODUCT_SORTS[0]);
});

// REAL LIFE: All time shows lifetime totals but only 30 bars; the title must say so.
test('13. the bars title says last 30 days on All time only', () => {
  assert.equal(barsTitle('all'), 'Sales each day, last 30 days');
  assert.equal(barsTitle('7d'), 'Sales each day');
});

// REAL LIFE: "No matches" must not be confused with "no sales yet".
test('14. the empty words differ for a narrowed table and a shop with no sales', () => {
  assert.equal(salesTableEmpty({ q: 'zzz' }, true).title, 'No matches');
  assert.equal(salesTableEmpty({ category: 'shoes' }, true).title, 'No matches');
  assert.equal(salesTableEmpty({}, false).title, 'No sales yet');
  assert.equal(salesTableEmpty({ q: 'zzz' }, false).title, 'No sales yet');
  assert.equal(hasSalesNarrowing({ q: 'x' }), true);
  assert.equal(hasSalesNarrowing({}), false);
});

// REAL LIFE: All time has nothing to compare with, so the tile says what the number is.
test('15. All time says Since your first sale instead of a percentage', () => {
  assert.deepEqual(percentVersusBefore('all', 950000, 0), { text: 'Since your first sale', tone: 'flat' });
  assert.deepEqual(percentVersusBefore('all', 0, 0), { text: 'No sales yet', tone: 'flat' });
  assert.equal(percentVersusBefore('7d', 112000, 100000).text, '+12% compared with the 7 days before');
});

// REAL LIFE: five columns, product first.
test('16. the table has five columns starting with Product', () => {
  assert.deepEqual(SALES_TABLE_COLUMNS.map((c) => c.key), ['product', 'sold', 'sales', 'profit', 'margin']);
});
