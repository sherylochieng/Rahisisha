/**
 * FILE: apps/web/tests/stockReportLayout.test.mjs   (Week 31 Day 2, Stock report: layout rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/stockReportLayout.test.md : the guide for this file.
 *  - apps/web/src/app/(authed)/reports/page.js, reports/stock/page.js, reports/stock/loading.js : the pages.
 *  - apps/web/src/components/owner/StockReportToolbar.js, StockReportRow.js, Sidebar.js : the components.
 *  - apps/web/src/app/(authed)/stock/page.js, dashboard/page.js : the two pages that link to the report.
 *
 * WHY THIS FILE EXISTS: layout and safety rules that pure functions cannot prove; it reads the source (without comment lines).
 * HOW TO USE: node --test tests/stockReportLayout.test.mjs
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

const page = code('src/app/(authed)/reports/stock/page.js');
const loading = code('src/app/(authed)/reports/stock/loading.js');
const hub = code('src/app/(authed)/reports/page.js');
const toolbar = code('src/components/owner/StockReportToolbar.js');
const row = code('src/components/owner/StockReportRow.js');
const sidebar = code('src/components/owner/Sidebar.js');
const stockPage = code('src/app/(authed)/stock/page.js');
const dashboard = code('src/app/(authed)/dashboard/page.js');

// REAL LIFE: a failed API call must show an error page, never a calm page of zeros.
test('1. the report reads through serverGet and does not swallow errors', () => {
  assert.match(page, /serverGet\(stockReportApiPath\(params\)\)/);
  assert.doesNotMatch(page, /catch/);
});

// REAL LIFE: the page and hub are server pages; only the toolbar is client code.
test('2. pages are server components and the toolbar is a client component', () => {
  assert.doesNotMatch(page, /'use client'/);
  assert.doesNotMatch(hub, /'use client'/);
  assert.match(toolbar, /^'use client';/);
});

// REAL LIFE: every toolbar change must return to page 1, or page 4 of a new search shows nothing.
test('3. the toolbar goes back to page 1 and uses replace', () => {
  assert.match(toolbar, /page: 1/);
  assert.match(toolbar, /router\.replace\(/);
  assert.doesNotMatch(toolbar, /router\.push\(/);
});

// REAL LIFE: the grey bar and the rows must share one grid or numbers sit under the wrong titles.
test('4. the header bar and the rows use the same grid', () => {
  assert.match(page, /STOCK_REPORT_GRID/);
  assert.match(row, /STOCK_REPORT_GRID/);
});

// REAL LIFE: a link inside a link is invalid and breaks taps.
test('5. a row is one plain link', () => {
  assert.equal((row.match(/<Link/g) || []).length, 1);
  assert.doesNotMatch(row, /<button/);
});

// REAL LIFE: empty shops and empty searches must see a calm box; page numbers only when there are many pages.
test('6. empty state and page numbers are conditional', () => {
  assert.match(page, /<EmptyState/);
  assert.match(page, /list\.pages > 1/);
});

// REAL LIFE: a grey placeholder while the numbers load, announced to a screen reader.
test('7. a loading placeholder exists and announces itself', () => {
  assert.match(loading, /role="status" aria-busy="true"/);
});

// REAL LIFE: the owner must be able to find Reports in the menu.
test('8. Reports is in the menu as a ready item', () => {
  assert.match(sidebar, /label: 'Reports',\s+href: '\/reports',\s+ready: true/);
});

// REAL LIFE: the Stock page and the Dashboard must open the report.
test('9. the Stock page and the Dashboard link to the report', () => {
  assert.match(stockPage, /href="\/reports\/stock"/);
  assert.match(dashboard, /href="\/reports\/stock"/);
});

// REAL LIFE: the hub must list reports from the one shared list.
test('10. the hub is driven by REPORTS_HUB', () => {
  assert.match(hub, /REPORTS_HUB\.map/);
});
