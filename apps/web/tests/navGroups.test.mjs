/**
 * FILE: apps/web/tests/navGroups.test.mjs   (Week 31 Day 2, Sidebar groups: the grouping rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/navGroups.test.md : the guide for this file.
 *  - apps/web/src/lib/navGroups.js : the file under test.
 *  - apps/web/src/components/owner/Sidebar.js : NAV_ITEMS (read as text, so the groups are checked against the real menu).
 *  - apps/web/src/components/owner/NavIcon.js : the icon names (read as text).
 *
 * WHY THIS FILE EXISTS: no page may disappear from the menu, and every group needs an icon that exists.
 * HOW TO USE: node --test tests/navGroups.test.mjs
 * WHEN A TEST FAILS: see the guide; tests 1 (every page listed once) and 3 (a new page is never hidden) matter most.
 *
 * UPDATE (Week 31 Day 4, Interest and visits):
 *      Tests 6 and 7 pin activeHref (apps/web/src/lib/navGroups.js). Nothing was removed.
 *
 * UPDATE (Week 31 Day 5, owner menu, Settings and page intros):
 *      The item pattern accepts icon, test 2 expects the Help group and Costs in money, new test 8 checks icons and the new pages. Nothing important was removed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NAV_GROUPS, groupedNav } from '../src/lib/navGroups.js';

// WHAT THIS IS: reads the real list of pages out of Sidebar.js (label and href), so this test follows the real menu.
const sidebar = readFileSync(new URL('../src/components/owner/Sidebar.js', import.meta.url), 'utf8');
// (Week 31 Day 5) every menu item now also carries icon: '...', so the pattern accepts it and keeps it.
const items = [...sidebar.matchAll(/\{\s*label:\s*'([^']+)',\s*href:\s*'([^']+)',\s*ready:\s*(true|false)(?:,\s*icon:\s*'(\w+)')?\s*\}/g)]
  .map((m) => ({ label: m[1], href: m[2], ready: m[3] === 'true', icon: m[4] }));

// REAL LIFE: a page missing from the menu is a page owners cannot find.
test('1. every page in the menu sits in exactly one group', () => {
  assert.ok(items.length >= 13);
  const listed = NAV_GROUPS.flatMap((g) => g.hrefs);
  assert.equal(new Set(listed).size, listed.length, 'a link is in two groups');
  for (const i of items) assert.ok(listed.includes(i.href), `${i.href} is in no group`);
  for (const h of listed) assert.ok(items.some((i) => i.href === h), `${h} is not a page`);
});

// REAL LIFE: the order owners see is the order we agreed.
test('2. the groups and their order', () => {
  const g = groupedNav(items);
  assert.deepEqual(g.map((x) => x.label), ['Your day', 'Sell to customers', 'Your products', 'Track your money', 'Grow your business', 'My shop', 'Help']);   // (Week 31 Day 5) Help added
  assert.deepEqual(g[3].items.map((i) => i.label), ['Sales', 'Payments', 'Costs']);   // (Week 31 Day 5) Costs added
  assert.deepEqual(g[0].items.map((i) => i.href), ['/dashboard', '/today']);
});

// REAL LIFE: tomorrow we add a page and forget the group list; it must still show.
test('3. an unlisted page goes under More, and empty groups are dropped', () => {
  const g = groupedNav([...items, { label: 'Offers', href: '/offers', ready: true }]);
  const last = g[g.length - 1];
  assert.equal(last.label, 'More');
  assert.deepEqual(last.items.map((i) => i.href), ['/offers']);
  assert.equal(groupedNav([{ label: 'Orders', href: '/orders', ready: true }]).length, 1);
  assert.deepEqual(groupedNav(null), []);
});

// REAL LIFE: a group whose icon does not exist would show three dots by mistake.
test('4. every group icon exists in NavIcon', () => {
  const icons = readFileSync(new URL('../src/components/owner/NavIcon.js', import.meta.url), 'utf8');
  const names = [...icons.matchAll(/^\s{2}(\w+): <>/gm)].map((m) => m[1]);
  for (const g of NAV_GROUPS) assert.ok(names.includes(g.icon), `${g.icon} missing`);
  assert.ok(names.includes('rocket') && names.includes('dots'));
});

// REAL LIFE: a page is never copied into the group list (labels would drift).
test('5. groupedNav returns the real items, not copies of labels', () => {
  const g = groupedNav(items);
  assert.equal(g[1].items[0], items.find((i) => i.href === '/orders'));
});

// ---------------------------------------------------------------------------
// (Week 31 Day 4, Interest and visits) activeHref: only the best-matching menu line lights up.
// ---------------------------------------------------------------------------
import { activeHref } from '../src/lib/navGroups.js';

// REAL LIFE: on /reports/interest both Reports and Interest and visits match; only the longer one may light up.
test('6. activeHref picks the longest matching menu address', () => {
  assert.equal(activeHref('/reports/interest', items), '/reports/interest');
  assert.equal(activeHref('/reports/stock', items), '/reports');
  assert.equal(activeHref('/reports', items), '/reports');
  assert.equal(activeHref('/orders/123', items), '/orders');
});

// REAL LIFE: a page that is not in the menu lights nothing, and bad input never crashes the menu.
test('7. activeHref returns null when nothing matches or the input is damaged', () => {
  assert.equal(activeHref('/nowhere', items), null);
  assert.equal(activeHref('/reports/interesting', items), '/reports', 'a longer word is not a sub-page');
  assert.equal(activeHref(undefined, items), null);
  assert.equal(activeHref('/orders', null), null);
});

// (Week 31 Day 5) every menu item has an icon that really exists in NavIcon, and the new pages are in the menu.
// REAL LIFE: an item with a missing icon would show the three-dots fallback in the sidebar and the phone sheet.
test('8. every menu item has a real icon, and Costs, Setup, Guide and Settings are in the menu', () => {
  const icons = readFileSync(new URL('../src/components/owner/NavIcon.js', import.meta.url), 'utf8');
  const names = [...icons.matchAll(/^\s{2}(\w+): </gm)].map((m) => m[1]);
  for (const i of items) assert.ok(i.icon && names.includes(i.icon), `${i.label} has no real icon`);
  for (const h of ['/costs', '/setup', '/guide', '/settings']) assert.ok(items.some((i) => i.href === h && i.ready), `${h} missing or not ready`);
});
