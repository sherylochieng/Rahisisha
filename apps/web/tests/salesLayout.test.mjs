/**
 * FILE: apps/web/tests/salesLayout.test.mjs   (Week 31 Day 1, Sales page)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/salesLayout.test.md : the guide for this file.
 *  - apps/web/src/app/(authed)/sales/page.js, loading.js : the page and its placeholder.
 *  - apps/web/src/components/owner/SalesToolbar.js, SalesProductRow.js : the two new components.
 *
 * WHY THIS FILE EXISTS: layout rules cannot be proved by looking at pure functions: this reads the source files (without comment lines)
 *      and checks the rules that keep the Sales page safe and consistent.
 * HOW TO USE: node --test tests/salesLayout.test.mjs
 * WHEN A TEST FAILS: see the guide; test 1 (loud page errors) and 4 (one link per row) protect the owner from a calm-looking wrong page.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WHAT THIS IS: reads a source file as text without whole-line // comments, block-comment lines and JSX comment lines.
const code = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => !/^\s*(\/\/|\/\*|\*|\{\/\*)/.test(line))
    .join('\n');

const page = code('src/app/(authed)/sales/page.js');
const loading = code('src/app/(authed)/sales/loading.js');
const toolbar = code('src/components/owner/SalesToolbar.js');
const row = code('src/components/owner/SalesProductRow.js');

// REAL LIFE: the Sales page must be loud if the API fails (she must never think she sold nothing).
test('1. the page asks the API for both answers, does not swallow errors, and is a server page', () => {
  assert.match(page, /serverGet\(`\/sales\?period=\$\{period\}`\)/);
  assert.match(page, /serverGet\(salesProductsApiPath\(params\)\)/);
  assert.match(page, /Promise\.all\(/);
  assert.doesNotMatch(page, /\.catch\(/);
  assert.doesNotMatch(page, /'use client'/);
});

// REAL LIFE: every address word is made safe before it is used.
test('2. the page reads every address word with parseSalesPageParams', () => {
  assert.match(page, /parseSalesPageParams\(await searchParams\)/);
});

// REAL LIFE: the page uses the shared look so it matches Today, Stock and the Overview.
test('3. the page is built from the shared kit and has four tiles', () => {
  for (const name of ['PageHeader', 'StatTile', 'SectionCard', 'ColumnHeaderBar', 'EmptyState', 'Pagination', 'SalesToolbar', 'SalesProductRow', 'SalesBars', 'SlowSellers', 'BestSellers']) {
    assert.ok(page.includes(`<${name}`), `missing <${name}`);
  }
  assert.equal((page.match(/<StatTile/g) || []).length, 4);
  assert.match(page, /label="Profit"/);
});

// REAL LIFE: a link inside a link breaks taps on phones.
test('4. a row is one link and never holds a second link or button', () => {
  assert.equal((row.match(/<Link/g) || []).length, 1);
  assert.doesNotMatch(row, /<button|<a /);
  assert.doesNotMatch(row, /fetch\(|useState|useEffect/);
});

// REAL LIFE: the toolbar only changes the address; it never fetches or decides rules.
test('5. the toolbar is a client component that replaces the address and goes back to page 1', () => {
  const raw = readFileSync(new URL('../src/components/owner/SalesToolbar.js', import.meta.url), 'utf8');
  assert.match(raw, /^'use client'/);
  assert.match(toolbar, /router\.replace\(salesPageHref\(\{ \.\.\.latest\.current, \.\.\.change, page: 1 \}\), \{ scroll: false \}\)/);
  assert.doesNotMatch(toolbar, /fetch\(|serverGet/);
});

// REAL LIFE: search, category and sort are the same shared controls as Stock and Today.
test('6. the toolbar uses the shared search box, category picker and sort select', () => {
  for (const name of ['SearchBox', 'CategoryPicker', 'SortSelect']) assert.ok(toolbar.includes(`<${name}`), `missing <${name}`);
});

// REAL LIFE: the tabs keep the search word and are real links.
test('7. the period tabs are links that keep the search word', () => {
  assert.match(page, /salesTabHref\(tab\.value, params\.q\)/);
  assert.match(page, /aria-current=\{tab\.value === period \? 'page' : undefined\}/);
});

// REAL LIFE: page numbers use the shared Pagination with the search and sort carried in the links.
test('8. page numbers keep the words', () => {
  assert.match(page, /hrefFor=\{\(page\) => salesPageHref\(\{ \.\.\.params, page \}\)\}/);
});

// REAL LIFE: the page must stay honest about missing cost prices.
test('9. the missing cost note is drawn from the lib, with its link', () => {
  assert.match(page, /costNote && \(/);
  assert.match(page, /costNote\.linkText/);
});

// REAL LIFE: the What to do box and Selling slowly (and its jump link) must survive the redesign.
test('10. Selling slowly keeps its id and What to do is still drawn only when needed', () => {
  assert.match(page, /id="selling-slowly"/);
  assert.match(page, /advice\.length > 0 && \(/);
});

// REAL LIFE: a blank white screen while the API answers looks broken; four tiles to match the page.
test('11. the loading placeholder announces itself and shows four tiles', () => {
  assert.match(loading, /role="status" aria-busy="true"/);
  assert.equal((loading.match(/h-20 rounded-2xl/g) || []).length, 4);
});

// REAL LIFE (Week 31 Day 1): the owner wants both lists, Best sellers and Selling slowly, on the page.
test('12. Best sellers is on the page with its money, beside Selling slowly', () => {
  assert.match(page, /<BestSellers items=\{sales\.bestSellers\} showMoney \/>/);
  assert.match(page, /title="Best sellers"/);
});

// REAL LIFE: the "See the list" button must always jump to Selling slowly; a plain anchor is scrolled by the browser itself.
test('13. a button that points to a place on this page is a plain anchor, and the target shows a ring', () => {
  assert.match(page, /item\.href\.startsWith\('#'\)/);
  assert.match(page, /<a href=\{item\.href\} className=\{ADVICE_BUTTON\}>/);
  assert.match(page, /target:ring-2/);
});
