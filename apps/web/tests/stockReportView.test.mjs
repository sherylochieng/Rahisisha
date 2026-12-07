/**
 * FILE: apps/web/tests/stockReportView.test.mjs   (Week 31 Day 2, Stock report tab A: the plain rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/stockReportView.test.md : the guide for this file.
 *  - apps/web/src/lib/stockReportView.js : the rules under test.
 *  - apps/api/src/services/stockValueParams.js : the API twin the web must equal (test 8).
 *
 * WHY THIS FILE EXISTS: proves with no browser that the report words are safe, honest about missing costs, and equal to the API's.
 * HOW TO USE: node --test tests/stockReportView.test.mjs
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the function in stockReportView.js.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STOCK_REPORT_PAGE_SIZE, STOCK_REPORT_SORTS, parseStockReportParams, stockReportHref, stockReportApiPath, stockReportTiles,
  stockCostNote, stockReportRows, stockReportEmpty, STOCK_REPORT_TABS, REPORTS_HUB,
} from '../src/lib/stockReportView.js';

// REAL LIFE: a hand-edited address must never break the page.
test('1. address words are safe', () => {
  assert.deepEqual(parseStockReportParams({}), { q: '', sort: 'value', category: '', page: 1 });
  assert.deepEqual(parseStockReportParams({ sort: 'zzz', page: 'abc' }), { q: '', sort: 'value', category: '', page: 1 });
  assert.equal(parseStockReportParams({ sort: ['units', 'name'] }).sort, 'units');
  assert.equal(parseStockReportParams({ page: '2000' }).page, 1);
  assert.equal(parseStockReportParams({ q: 'x'.repeat(100) }).q.length, 60);
});

// REAL LIFE: defaults stay out of the page address, but the API always gets sort and page.
test('2. page address leaves defaults out, API address sends them', () => {
  assert.equal(stockReportHref({}), '/reports/stock');
  assert.equal(stockReportHref({ sort: 'units', page: 2, q: 'dress', category: 'none' }), '/reports/stock?q=dress&sort=units&category=none&page=2');
  assert.equal(stockReportApiPath({}), '/reports/stock/value?sort=value&page=1');
  assert.equal(stockReportApiPath({ q: 'a b' }), '/reports/stock/value?q=a+b&sort=value&page=1');
});

// REAL LIFE: the four big numbers must read as money and counts.
test('3. tiles read as money and a count', () => {
  const t = stockReportTiles({ costValueCents: 48230000, retailValueCents: 89100000, units: 346, slowCostValueCents: 3600000 });
  assert.deepEqual(t.map((x) => x.key), ['cost', 'retail', 'units', 'slow']);
  assert.deepEqual(t.map((x) => x.value), ['KES 482,300', 'KES 891,000', '346', 'KES 36,000']);
  assert.equal(stockReportTiles(undefined)[0].value, 'KES 0');
});

// REAL LIFE: a product with no cost must say so, never KES 0.
test('4. a missing cost reads No cost yet, never 0', () => {
  const [r] = stockReportRows([{ name: 'Gamma bag', units: 2, costValueCents: null, retailValueCents: 800000, missingCostUnits: 2 }]);
  assert.equal(r.costText, 'No cost yet');
  assert.equal(r.hasCost, false);
  assert.equal(r.retailText, 'KES 8,000');
  assert.equal(r.partialText, '');
});

// REAL LIFE: part of a product has a cost: show it and say how many items were left out.
test('5. a partly costed product says how many items are not counted', () => {
  const [r] = stockReportRows([{ name: 'Kitenge top', units: 15, costValueCents: 600000, retailValueCents: 1500000, missingCostUnits: 5 }]);
  assert.equal(r.costText, 'KES 6,000');
  assert.equal(r.partialText, '5 items not counted');
  assert.equal(stockReportRows([{ name: 'A', units: 2, costValueCents: 100, retailValueCents: 200, missingCostUnits: 1 }])[0].partialText, '1 item not counted');
});

// REAL LIFE: a row opens the Stock list searched for that product.
test('6. a row links to the Stock list searched by name', () => {
  const [r] = stockReportRows([{ name: 'Floral dress', units: 18, costValueCents: 2160000, retailValueCents: 4680000, missingCostUnits: 0 }]);
  assert.equal(r.href, '/stock?q=Floral+dress');
  assert.deepEqual(stockReportRows(undefined), []);
});

// REAL LIFE: the owner is told honestly when some items have no cost, with a way to fix it.
test('7. the cost note appears only when items lack a cost', () => {
  assert.equal(stockCostNote({ missingCostUnits: 0 }), null);
  assert.equal(stockCostNote(undefined), null);
  const n = stockCostNote({ missingCostUnits: 7 });
  assert.match(n.text, /7 items have no cost price yet, so their cost is left out/);
  assert.equal(n.href, '/costs');
  assert.match(stockCostNote({ missingCostUnits: 1 }).text, /1 item has no cost price yet, so its cost/);
});

// REAL LIFE: if the web and API drift apart a sort silently falls back or page numbers lie.
test('8. sort words and page size equal the API', async () => {
  const api = await import('../../api/src/services/stockValueParams.js');
  assert.deepEqual(STOCK_REPORT_SORTS.map((s) => s.value), api.STOCK_VALUE_SORTS);
  assert.equal(STOCK_REPORT_PAGE_SIZE, api.STOCK_VALUE_PAGE_SIZE);
});

// REAL LIFE: a search with no match must say so; an empty shop must say how to start.
test('9. empty words differ for no matches and no stock', () => {
  assert.equal(stockReportEmpty({ q: 'zzz' }, true).title, 'No matches');
  assert.equal(stockReportEmpty({}, false).title, 'No stock counted yet');
  assert.equal(stockReportEmpty({ q: 'zzz' }, false).title, 'No stock counted yet');
});

// REAL LIFE: the hub and the tabs must open real pages.
test('10. the tabs and the hub point at the report', () => {
  assert.equal(STOCK_REPORT_TABS[0].href, '/reports/stock');
  assert.equal(REPORTS_HUB[0].href, '/reports/stock');
});
