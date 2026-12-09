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
const builder = code('src/components/owner/CustomerMessageBuilder.js');
const shopLib = code('src/lib/ownerShop.js');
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
// (Week 31 Day 2: the row now has one page link, stretched over the row, plus ONE separate WhatsApp link that is not inside it.)
test('4. a row has one page link and one separate WhatsApp link, never nested', () => {
  assert.equal((row.match(/<Link/g) || []).length, 1);
  assert.match(row, /after:absolute after:inset-0/);
  assert.equal((row.match(/<a\s/g) || []).length, 1);
  assert.ok(row.search(/<a\s/) > row.indexOf('</Link>'));
  assert.doesNotMatch(row, /<button/);
  // the WhatsApp link must sit ABOVE the stretched page link, or tapping it would open the customer page instead.
  assert.match(row, /relative z-10/);
  // (clickable rows) every row shows an arrow, and hover lights the row and underlines the name
  assert.match(row, /aria-hidden="true"[^>]*>&rsaquo;/);
  assert.match(row, /hover:border-brand-orange/);
  assert.match(row, /group-hover:underline/);
  assert.match(row, /target="_blank"/);
  assert.match(row, /rel="noopener noreferrer"/);
});

// REAL LIFE: every change of search or sort must go back to page 1.
test('5. the toolbar goes back to page 1 on every change', () => {
  assert.match(bar, /page: 1/);
  assert.match(bar, /router\.replace\(customersHref/);
});

// REAL LIFE: the menu item exists and sits between Orders and Reports.
// (Week 31 Day 3: Wallet left the menu, folded into Payments, so Reports is the next neighbour.)
test('6. Customers is in the menu between Orders and Reports', () => {
  const o = sidebar.indexOf("label: 'Orders'");
  const c = sidebar.indexOf("label: 'Customers'");
  const w = sidebar.indexOf("label: 'Reports'");
  assert.ok(o > 0 && c > o && w > c);
  assert.match(sidebar, /label: 'Customers',\s+href: '\/customers',\s+ready: true/);
});

// REAL LIFE: the button must open WhatsApp safely in a new tab, and only show when there is a number.
// (Week 31 Day 2: the button now lives in the message box component, and the page draws it only when there is a usable number.)
test('7. the WhatsApp button is a safe external link shown only when it can work', () => {
  assert.match(one, /view\.builder \?/);
  assert.match(one, /<CustomerMessageBuilder/);
  assert.match(builder, /target="_blank"/);
  assert.match(builder, /rel="noopener noreferrer"/);
  assert.match(builder, /whatsappHref\(phone, text\)/);
  assert.match(builder, /^'use client'/);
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

// REAL LIFE: the shop name and link in a message to a customer must come from the signed-in session, never from the address bar.
test('10. both pages take the shop name and link from ownerShop, which reads the session', () => {
  assert.match(list, /await ownerShop\(\)/);
  assert.match(one, /await ownerShop\(\)/);
  assert.match(shopLib, /requireSession\(\)/);
  assert.match(shopLib, /tenant\?\.slug/);
  assert.doesNotMatch(shopLib, /searchParams|params\b/);
});
