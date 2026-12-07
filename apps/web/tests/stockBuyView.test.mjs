/**
 * FILE: apps/web/tests/stockBuyView.test.mjs   (Week 31 Day 2, Stock report tab C "What to buy": the plain rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/stockBuyView.test.md : the guide for this file.
 *  - apps/web/src/lib/stockBuyView.js : the rules under test.
 *  - apps/api/src/services/stockBuyParams.js : the API twin the web must equal (test 7).
 *  - apps/web/src/lib/stockReportView.js : STOCK_REPORT_TABS (test 10).
 *
 * WHY THIS FILE EXISTS: proves with no browser that the What to buy words are safe, the WhatsApp message carries only what a supplier needs,
 *      and the filter words equal the API's.
 * HOW TO USE: node --test tests/stockBuyView.test.mjs
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the function in stockBuyView.js.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STOCK_BUY_FILTERS, SHARE_MAX_CHARS, parseStockBuyParams, stockBuyHref, stockBuyApiPath, stockBuyPills, stockBuyTiles, stockBuyRows,
  stockBuyShare, stockBuyEmpty,
} from '../src/lib/stockBuyView.js';
import { STOCK_REPORT_TABS } from '../src/lib/stockReportView.js';

const item = (name, size, left, sold, suggested, status = 'low') => ({
  productId: `p-${name}`, variantId: `v-${name}-${size}`, productName: name, sizeLabel: size, left, sold, suggested, status,
});

// REAL LIFE: a hand-edited address must never break the page.
test('1. the filter word is safe', () => {
  assert.deepEqual(parseStockBuyParams({}), { filter: 'all' });
  assert.deepEqual(parseStockBuyParams({ filter: 'zzz' }), { filter: 'all' });
  assert.equal(parseStockBuyParams({ filter: ['low', 'out'] }).filter, 'low');
  assert.equal(parseStockBuyParams(null).filter, 'all');
});

// REAL LIFE: the default stays out of the page address, but the API always gets the filter.
test('2. page address leaves the default out, API address sends it', () => {
  assert.equal(stockBuyHref({}), '/reports/stock/buy');
  assert.equal(stockBuyHref({ filter: 'out' }), '/reports/stock/buy?filter=out');
  assert.equal(stockBuyApiPath({}), '/reports/stock/buy?filter=all');
  assert.equal(stockBuyApiPath({ filter: 'low' }), '/reports/stock/buy?filter=low');
});

// REAL LIFE: each pill shows how many sizes it holds, counted over the whole list.
test('3. pills carry counts and links', () => {
  const pills = stockBuyPills({ needs: 4, out: 1, low: 3 });
  assert.deepEqual(pills.map((p) => p.label), ['All 4', 'Sold out 1', 'Running low 3']);
  assert.deepEqual(pills.map((p) => p.href), ['/reports/stock/buy', '/reports/stock/buy?filter=out', '/reports/stock/buy?filter=low']);
  assert.deepEqual(stockBuyPills(undefined).map((p) => p.label), ['All 0', 'Sold out 0', 'Running low 0']);
});

// REAL LIFE: the four big numbers in the owner's words; three are filters and the Units tile is a read-out.
test('4. tiles show the four numbers; three filter, one is a read-out', () => {
  const t = stockBuyTiles({ needs: 4, out: 1, low: 3, units: 23 });
  assert.deepEqual(t.map((x) => x.value), ['4', '1', '3', '23']);
  assert.deepEqual(t.map((x) => x.label), ['Items to buy', 'Sold out', 'Running low', 'Units to buy']);
  assert.deepEqual(t.map((x) => x.href), ['/reports/stock/buy', '/reports/stock/buy?filter=out', '/reports/stock/buy?filter=low', null]);
  assert.deepEqual(t.map((x) => x.active), [true, false, false, false]);
  assert.deepEqual(stockBuyTiles(undefined).map((x) => x.value), ['0', '0', '0', '0']);
});

// REAL LIFE: the chosen tile lights up, and tapping it again goes back to All.
test('4b. the chosen tile is lit and links back to All', () => {
  const t = stockBuyTiles({ needs: 4, out: 1, low: 3, units: 23 }, { filter: 'out' });
  assert.deepEqual(t.map((x) => x.active), [false, true, false, false]);
  assert.equal(t[1].href, '/reports/stock/buy');
  assert.equal(t[2].href, '/reports/stock/buy?filter=low');
  assert.equal(stockBuyTiles({}, { filter: 'zzz' })[0].active, true);
});

// REAL LIFE: a row opens the Stock list, a product with no option words reads Single option, sold out is flagged for red.
test('5. rows carry text, a flag and a link', () => {
  const [a, b] = stockBuyRows([item('Floral dress', 'M', 0, 12, 12, 'sold_out'), item('Gamma bag', null, 1, 4, 3)]);
  assert.equal(a.sizeText, 'M');
  assert.equal(a.buyText, '12');
  assert.equal(a.soldOut, true);
  assert.equal(a.href, '/stock?q=Floral+dress');
  assert.equal(b.sizeText, 'Single option');
  assert.equal(b.soldOut, false);
  assert.deepEqual(stockBuyRows(undefined), []);
});

// REAL LIFE: the supplier gets product, size and quantity, and nothing private.
test('6. the WhatsApp message has only product, size and quantity', () => {
  const s = stockBuyShare([item('Floral dress', 'M', 0, 12, 12, 'sold_out'), item('Gamma bag', null, 1, 4, 3)]);
  assert.equal(s.text, 'Restock list\n\n- Floral dress (M): 12\n- Gamma bag: 3');
  assert.equal(s.count, 2);
  assert.equal(s.more, 0);
  assert.equal(s.href, `https://wa.me/?text=${encodeURIComponent(s.text)}`);
  const withMoney = stockBuyShare([{ ...item('A', 'M', 0, 1, 1), costCents: 123456, priceCents: 999999 }]);
  assert.doesNotMatch(withMoney.text, /123456|999999|KES|cost|price/i);
});

// REAL LIFE: if the web and API drift apart a pill silently shows everything.
test('7. filter words equal the API', async () => {
  const api = await import('../../api/src/services/stockBuyParams.js');
  assert.deepEqual(STOCK_BUY_FILTERS.map((f) => f.value), api.STOCK_BUY_FILTERS);
});

// REAL LIFE: a very long list must be cut so the WhatsApp link still opens, and must say how many were left out.
test('8. a long message is cut and says how many more', () => {
  const items = Array.from({ length: 200 }, (_, i) => item(`Product number ${i}`, 'M', 0, 5, 5));
  const s = stockBuyShare(items);
  assert.ok(s.text.length <= SHARE_MAX_CHARS + 40);
  assert.ok(s.more > 0);
  assert.equal(s.count + s.more, 200);
  assert.match(s.text, new RegExp(`\\.\\.\\.and ${s.more} more$`));
});

// REAL LIFE: nothing to buy means no share button.
test('9. no share when the list is empty, and the empty words differ', () => {
  assert.equal(stockBuyShare([]), null);
  assert.equal(stockBuyShare(undefined), null);
  assert.equal(stockBuyEmpty({ filter: 'out' }, { needs: 3 }).title, 'Nothing here');
  assert.equal(stockBuyEmpty({}, { needs: 0 }).title, 'Nothing to buy');
  assert.equal(stockBuyEmpty({ filter: 'out' }, { needs: 0 }).title, 'Nothing to buy');
});

// REAL LIFE: the tab bar must offer What to buy as the third tab.
test('10. the tab list holds What to buy', () => {
  assert.deepEqual(STOCK_REPORT_TABS.map((t) => t.key), ['value', 'moved', 'buy']);
  assert.equal(STOCK_REPORT_TABS[2].href, '/reports/stock/buy');
  assert.equal(STOCK_REPORT_TABS[2].label, 'What to buy');
});
