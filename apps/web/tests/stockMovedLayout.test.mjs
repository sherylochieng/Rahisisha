/**
 * FILE: apps/web/tests/stockMovedLayout.test.mjs   (Week 31 Day 2, Stock report tab B: layout rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/stockMovedLayout.test.md : the guide for this file.
 *  - apps/web/src/app/(authed)/reports/stock/moved/page.js, loading.js : the tab B pages.
 *  - apps/web/src/app/(authed)/reports/stock/page.js : tab A (must use the shared tab bar).
 *  - apps/web/src/components/owner/StockReportTabs.js, StockMovedToolbar.js, StockMovedRow.js : the components.
 *
 * WHY THIS FILE EXISTS: layout and safety rules that pure functions cannot prove; it reads the source (without comment lines).
 * HOW TO USE: node --test tests/stockMovedLayout.test.mjs
 * WHEN A TEST FAILS: see the guide; tests 1 (loud errors) and 5 (one link per row) protect the owner from a calm-looking wrong page.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WHAT THIS IS: reads a source file and drops comment lines, so the checks look at real code only.
const code = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*') && !l.trim().startsWith('{/*'))
    .join('\n');

const page = code('src/app/(authed)/reports/stock/moved/page.js');
const loading = code('src/app/(authed)/reports/stock/moved/loading.js');
const tabA = code('src/app/(authed)/reports/stock/page.js');
const tabs = code('src/components/owner/StockReportTabs.js');
const toolbar = code('src/components/owner/StockMovedToolbar.js');
const row = code('src/components/owner/StockMovedRow.js');

// REAL LIFE: a failed API call must show an error page, never a calm page of zeros.
test('1. the page reads through serverGet and does not swallow errors', () => {
  assert.match(page, /serverGet\(stockMovedApiPath\(params\)\)/);
  assert.doesNotMatch(page, /catch/);
});

// REAL LIFE: the page is a server page; only the toolbar is client code.
test('2. the page is a server component and the toolbar is a client component', () => {
  assert.doesNotMatch(page, /'use client'/);
  assert.match(toolbar, /^'use client';/);
});

// REAL LIFE: every toolbar change must return to page 1 and keep the period you picked.
test('3. the toolbar goes back to page 1, keeps the period and uses replace', () => {
  assert.match(toolbar, /page: 1/);
  assert.match(toolbar, /\.\.\.latest\.current/);
  assert.match(toolbar, /router\.replace\(/);
  assert.doesNotMatch(toolbar, /router\.push\(/);
});

// REAL LIFE: the grey bar and the rows must share one grid or numbers sit under the wrong titles.
test('4. the header bar and the rows use the same grid', () => {
  assert.match(page, /STOCK_MOVED_GRID/);
  assert.match(row, /STOCK_MOVED_GRID/);
});

// REAL LIFE: a link inside a link is invalid and breaks taps.
test('5. a row is one plain link', () => {
  assert.equal((row.match(/<Link/g) || []).length, 1);
  assert.doesNotMatch(row, /<button/);
});

// REAL LIFE: empty periods and empty searches must see a calm box; page numbers only when there are many pages.
test('6. empty state and page numbers are conditional', () => {
  assert.match(page, /<EmptyState/);
  assert.match(page, /list\.pages > 1/);
});

// REAL LIFE: a grey placeholder while the numbers load, announced to a screen reader.
test('7. a loading placeholder exists and announces itself', () => {
  assert.match(loading, /role="status" aria-busy="true"/);
});

// REAL LIFE: both tabs must light the tab you are on, from one shared bar.
test('8. both tabs use the shared tab bar with their own key', () => {
  assert.match(page, /<StockReportTabs current="moved" \/>/);
  assert.match(tabA, /<StockReportTabs current="value" \/>/);
  assert.match(tabs, /STOCK_REPORT_TABS\.map/);
  assert.match(tabs, /aria-current/);
});

// REAL LIFE: the period pills and the reasons card must be on the page.
test('9. the page draws period pills and the reasons card', () => {
  assert.match(page, /<FilterPills/);
  assert.match(page, /stockMovedPills\(params\)/);
  assert.match(page, /reasons\.rows\.map/);
});
