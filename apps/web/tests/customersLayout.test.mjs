/**
 * FILE: apps/web/tests/customersLayout.test.mjs   (Week 31 Day 2, Customers page: layout rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/customersLayout.test.md : the guide for this file.
 *  - apps/web/src/app/(authed)/customers/page.js, loading.js, [id]/page.js, [id]/loading.js : the pages.
 *  - apps/web/src/components/owner/CustomerRow.js, CustomersToolbar.js, Sidebar.js : the pieces.
 *
 * WHY THIS FILE EXISTS: layout and safety rules that pure functions cannot prove; it reads the source (without comment lines).
 * HOW TO USE: node --test tests/customersLayout.test.mjs
 * WHEN A TEST FAILS: see the guide; tests 1 (loud errors), 4 (one link per row) and 7 (safe WhatsApp link) matter most.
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

const list = code('src/app/(authed)/customers/page.js');
const one = code('src/app/(authed)/customers/[id]/page.js');
const row = code('src/components/owner/CustomerRow.js');
const bar = code('src/components/owner/CustomersToolbar.js');
const sidebar = code('src/components/owner/Sidebar.js');
const loadings = [code('src/app/(authed)/customers/loading.js'), code('src/app/(authed)/customers/[id]/loading.js')];

// REAL LIFE: a failed API call must show an error page, never a calm empty list.
test('1. the list reads through serverGet and does not swallow errors', () => {
  assert.match(list, /serverGet\(customersApiPath\(params\)\)/);
  assert.doesNotMatch(list, /catch/);
});

// REAL LIFE: a missing customer shows Not found, not a crash.
test('2. the customer page uses serverGetOptional and notFound', () => {
  assert.match(one, /serverGetOptional\(customerApiPath\(id\)\)/);
  assert.match(one, /notFound\(\)/);
});

// REAL LIFE: server pages stay light; only the toolbar needs the browser.
test('3. pages and row are server components, the toolbar is the client piece', () => {
  for (const c of [list, one, row]) assert.doesNotMatch(c, /'use client'/);
  assert.match(bar, /^'use client'/);
});

// REAL LIFE: a link inside a link is invalid HTML and breaks taps on phones.
test('4. a row is one plain link with no other link or button inside', () => {
  assert.equal((row.match(/<Link/g) || []).length, 1);
  assert.doesNotMatch(row, /<a\s|<button/);
});

// REAL LIFE: every change of search or sort must go back to page 1.
test('5. the toolbar goes back to page 1 on every change', () => {
  assert.match(bar, /page: 1/);
  assert.match(bar, /router\.replace\(customersHref/);
});

// REAL LIFE: the menu item exists and sits between Orders and Wallet.
test('6. Customers is in the menu between Orders and Wallet', () => {
  const o = sidebar.indexOf("label: 'Orders'");
  const c = sidebar.indexOf("label: 'Customers'");
  const w = sidebar.indexOf("label: 'Wallet'");
  assert.ok(o > 0 && c > o && w > c);
  assert.match(sidebar, /label: 'Customers',\s+href: '\/customers',\s+ready: true/);
});

// REAL LIFE: the button must open WhatsApp safely in a new tab, and only show when there is a link.
test('7. the WhatsApp button is a safe external link shown only when it exists', () => {
  assert.match(one, /view\.whatsapp &&/);
  assert.match(one, /target="_blank"/);
  assert.match(one, /rel="noopener noreferrer"/);
});

// REAL LIFE: the four tiles are filters and the table header uses the same grid as the rows.
test('8. tiles link, and header and rows share one grid', () => {
  assert.match(list, /href=\{x\.href\}/);
  assert.match(list, /CUSTOMERS_GRID/);
  assert.match(row, /CUSTOMERS_GRID/);
});

// REAL LIFE: slow phones must never see a blank screen.
test('9. both pages have a loading screen that announces itself', () => {
  for (const l of loadings) {
    assert.match(l, /role="status"/);
    assert.match(l, /aria-busy="true"/);
  }
});
