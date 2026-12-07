/**
 * FILE: apps/web/tests/stockMovedView.test.mjs   (Week 31 Day 2, Stock report tab B: the plain rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/stockMovedView.test.md : the guide for this file.
 *  - apps/web/src/lib/stockMovedView.js : the rules under test.
 *  - apps/api/src/services/stockMovedParams.js : the API twin the web must equal (test 7).
 *  - apps/web/src/lib/stockReportView.js : STOCK_REPORT_TABS (test 10).
 *
 * WHY THIS FILE EXISTS: proves with no browser that the What moved words are safe, show signs honestly, and equal the API's.
 * HOW TO USE: node --test tests/stockMovedView.test.mjs
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the function in stockMovedView.js.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STOCK_MOVED_PAGE_SIZE, STOCK_MOVED_PERIODS, STOCK_MOVED_SORTS, parseStockMovedParams, stockMovedHref, stockMovedApiPath,
  stockMovedPills, signed, stockMovedTiles, stockMovedReasons, stockMovedRows, stockMovedEmpty,
} from '../src/lib/stockMovedView.js';
import { STOCK_REPORT_TABS } from '../src/lib/stockReportView.js';

// REAL LIFE: a hand-edited address must never break the page.
test('1. address words are safe', () => {
  assert.deepEqual(parseStockMovedParams({}), { period: '30d', q: '', sort: 'moved', category: '', page: 1 });
  assert.deepEqual(parseStockMovedParams({ period: 'forever', sort: 'zzz', page: 'abc' }), { period: '30d', q: '', sort: 'moved', category: '', page: 1 });
  assert.equal(parseStockMovedParams({ period: ['7d', 'month'] }).period, '7d');
  assert.equal(parseStockMovedParams({ page: '2000' }).page, 1);
  assert.equal(parseStockMovedParams({ q: 'x'.repeat(100) }).q.length, 60);
  assert.equal(parseStockMovedParams(null).period, '30d');
});

// REAL LIFE: defaults stay out of the page address, but the API always gets period, sort and page.
test('2. page address leaves defaults out, API address sends them', () => {
  assert.equal(stockMovedHref({}), '/reports/stock/moved');
  assert.equal(stockMovedHref({ period: '7d', page: 2 }), '/reports/stock/moved?period=7d&page=2');
  assert.equal(stockMovedHref({ q: 'dress', sort: 'sold' }), '/reports/stock/moved?q=dress&sort=sold');
  assert.equal(stockMovedApiPath({}), '/reports/stock/moved?period=30d&sort=moved&page=1');
  assert.equal(stockMovedApiPath({ period: 'month', q: 'a b', category: 'dresses' }), '/reports/stock/moved?period=month&q=a+b&sort=moved&category=dresses&page=1');
});

// REAL LIFE: tapping another period keeps your search but goes back to page 1, and the lit pill is the one you are on.
test('3. period pills keep the search and reset the page', () => {
  const pills = stockMovedPills({ period: '30d', q: 'dress', sort: 'sold', page: 3 });
  assert.deepEqual(pills.map((p) => p.key), ['7d', '30d', 'month']);
  assert.equal(pills[0].href, '/reports/stock/moved?period=7d&q=dress&sort=sold');
  assert.equal(pills[1].href, '/reports/stock/moved?q=dress&sort=sold');
});

// REAL LIFE: a shelf count that went DOWN must never look like a gain.
test('4. signed shows plus, minus and zero', () => {
  assert.equal(signed(3), '+3');
  assert.equal(signed(-2), '-2');
  assert.equal(signed(0), '0');
  assert.equal(signed(undefined), '0');
});

// REAL LIFE: the four big numbers for the whole shop, in the owner's words.
test('5. tiles show the four numbers with a signed count', () => {
  const t = stockMovedTiles({ added: 64, sold: 55, lost: 2, counted: -3 });
  assert.deepEqual(t.map((x) => x.value), ['64', '55', '2', '-3']);
  assert.deepEqual(t.map((x) => x.label), ['Added', 'Sold', 'Lost or damaged', 'Count changes']);
  assert.deepEqual(stockMovedTiles(undefined).map((x) => x.value), ['0', '0', '0', '0']);
});

// REAL LIFE: "Where the 6 went" lists each reason with a bar relative to the biggest one.
test('6. the reasons card names reasons and sizes the bars', () => {
  const r = stockMovedReasons([{ reason: 'damaged', units: 4 }, { reason: 'returned_to_supplier', units: 2 }], 6);
  assert.equal(r.title, 'Where the 6 went');
  assert.deepEqual(r.rows.map((x) => x.label), ['Damaged', 'Returned to supplier']);
  assert.deepEqual(r.rows.map((x) => x.widthPct), [100, 50]);
  assert.equal(r.empty, '');
  const none = stockMovedReasons([], 0);
  assert.equal(none.title, 'Where the 0 went');
  assert.match(none.empty, /Nothing was lost or damaged/);
  assert.equal(stockMovedReasons([{ reason: 'mystery', units: 1 }], 1).rows[0].label, 'Other');
});

// REAL LIFE: if the web and API drift apart a pill silently shows 30 days or page numbers lie.
test('7. period and sort words and page size equal the API', async () => {
  const api = await import('../../api/src/services/stockMovedParams.js');
  assert.deepEqual(STOCK_MOVED_PERIODS.map((p) => p.value), api.STOCK_MOVED_PERIODS);
  assert.deepEqual(STOCK_MOVED_SORTS.map((s) => s.value), api.STOCK_MOVED_SORTS);
  assert.equal(STOCK_MOVED_PAGE_SIZE, api.STOCK_MOVED_PAGE_SIZE);
});

// REAL LIFE: a row opens the Stock list searched for that product, and zeros and losses are marked for colouring.
test('8. rows carry text, signs, flags and a link', () => {
  const [r] = stockMovedRows([{ name: 'Floral dress', added: 24, sold: 31, lost: 1, counted: -2 }]);
  assert.equal(r.addedText, '24');
  assert.equal(r.countText, '-2');
  assert.equal(r.href, '/stock?q=Floral+dress');
  assert.equal(r.lostWarn, true);
  assert.equal(r.countDown, true);
  assert.deepEqual(r.zero, { added: false, sold: false, lost: false, count: false });
  const [z] = stockMovedRows([{ name: 'Quiet', added: 0, sold: 0, lost: 0, counted: 0 }]);
  assert.deepEqual(z.zero, { added: true, sold: true, lost: true, count: true });
  assert.deepEqual(stockMovedRows(undefined), []);
});

// REAL LIFE: a search with no match must say so; a quiet period must say nothing moved.
test('9. empty words differ for no matches and a quiet period', () => {
  assert.equal(stockMovedEmpty({ q: 'zzz' }, true).title, 'No matches');
  assert.equal(stockMovedEmpty({}, false).title, 'Nothing moved');
  assert.equal(stockMovedEmpty({ q: 'zzz' }, false).title, 'Nothing moved');
  assert.match(stockMovedEmpty({ period: 'month' }, false).message, /this month/);
});

// REAL LIFE: the tab bar must offer What moved and open the right page.
test('10. the tab list holds What moved', () => {
  const t = STOCK_REPORT_TABS.find((x) => x.key === 'moved');
  assert.equal(t.href, '/reports/stock/moved');
  assert.equal(t.label, 'What moved');
  assert.equal(STOCK_REPORT_TABS[0].key, 'value');
});
