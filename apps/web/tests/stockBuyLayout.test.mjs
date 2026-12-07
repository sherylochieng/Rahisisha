/**
 * FILE: apps/web/tests/stockBuyLayout.test.mjs   (Week 31 Day 2, Stock report tab C: layout rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/stockBuyLayout.test.md : the guide for this file.
 *  - apps/web/src/app/(authed)/reports/stock/buy/page.js, loading.js : the tab C pages.
 *  - apps/web/src/components/owner/StockBuyRow.js : the row.
 *
 * WHY THIS FILE EXISTS: layout and safety rules that pure functions cannot prove; it reads the source (without comment lines).
 * HOW TO USE: node --test tests/stockBuyLayout.test.mjs
 * WHEN A TEST FAILS: see the guide; tests 1 (loud errors), 5 (one link per row) and 8 (safe share link) matter most.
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

const page = code('src/app/(authed)/reports/stock/buy/page.js');
const loading = code('src/app/(authed)/reports/stock/buy/loading.js');
const row = code('src/components/owner/StockBuyRow.js');
const lib = code('src/lib/stockBuyView.js');
const tile = code('src/components/shared/StatTile.js');

// REAL LIFE: a failed API call must show an error page, never a calm empty list.
test('1. the page reads through serverGet and does not swallow errors', () => {
  assert.match(page, /serverGet\(stockBuyApiPath\(params\)\)/);
  assert.doesNotMatch(page, /catch/);
});

// REAL LIFE: the page is a server page (no client code needed for a plain link).
test('2. the page and row are server components', () => {
  assert.doesNotMatch(page, /'use client'/);
  assert.doesNotMatch(row, /'use client'/);
});

// REAL LIFE: the pills must keep the whole-list counts and light the chosen one.
test('3. the page draws filter pills for the current filter', () => {
  assert.match(page, /<FilterPills/);
  assert.match(page, /current=\{params\.filter\}/);
});

// REAL LIFE: the grey bar and the rows must share one grid or numbers sit under the wrong titles.
test('4. the header bar and the rows use the same grid', () => {
  assert.match(page, /STOCK_BUY_GRID/);
  assert.match(row, /STOCK_BUY_GRID/);
});

// REAL LIFE: a link inside a link is invalid and breaks taps.
test('5. a row is one plain link', () => {
  assert.equal((row.match(/<Link/g) || []).length, 1);
  assert.doesNotMatch(row, /<button/);
});

// REAL LIFE: an empty list shows a calm box and no share button.
test('6. empty state and share button are conditional', () => {
  assert.match(page, /<EmptyState/);
  assert.match(page, /share &&/);
});

// REAL LIFE: a grey placeholder while the numbers load, announced to a screen reader.
test('7. a loading placeholder exists and announces itself', () => {
  assert.match(loading, /role="status" aria-busy="true"/);
});

// REAL LIFE: the share link opens a new tab safely and the message never mentions money.
test('8. the WhatsApp link is safe and the message has no money fields', () => {
  assert.match(page, /target="_blank"/);
  assert.match(page, /rel="noopener noreferrer"/);
  assert.doesNotMatch(lib, /cost|priceCents|retail/i);
});

// REAL LIFE: the tab bar must light What to buy on this page.
test('9. the page uses the shared tab bar with its own key', () => {
  assert.match(page, /<StockReportTabs current="buy" \/>/);
});

// REAL LIFE: tiles that open something show an arrow; read-out tiles do not, and the arrow can be switched off.
test('10. StatTile draws the link arrow only for links and can hide it', () => {
  assert.match(tile, /linkArrow = true/);
  assert.match(tile, /const showArrow = Boolean\(href\) && linkArrow/);
  assert.match(tile, /aria-hidden="true"/);
});

// REAL LIFE: the tiles on What to buy are filters: they pass active and href to StatTile.
test('11. the page passes active and href to the tiles', () => {
  assert.match(page, /active=\{x\.active\} href=\{x\.href\}/);
  assert.match(page, /stockBuyTiles\(data\?\.totals, params\)/);
});
