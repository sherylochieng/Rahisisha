/**
 * FILE: apps/web/tests/navLayout.test.mjs   (Week 31 Day 2, Sidebar groups: layout and safety rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/navLayout.test.md : the guide for this file.
 *  - apps/web/src/components/owner/Sidebar.js, MobileNav.js, NavIcon.js : the pieces.
 *  - apps/web/src/app/(authed)/layout.js : passes setupNav to both menus.
 *  - apps/web/src/lib/setupView.js : setupNavView.
 *
 * WHY THIS FILE EXISTS: layout rules that pure functions cannot prove; it reads the source (without comment lines).
 * HOW TO USE: node --test tests/navLayout.test.mjs
 * WHEN A TEST FAILS: see the guide; tests 1 (the flat list is kept) and 4 (icons are decoration only) matter most.
 *
 * UPDATE (Week 31 Day 5, owner menu, Settings and page intros):
 *      Test 4 expects <NavIcon name={item.icon} /> on items and none on headings; test 6 ignores the closed old MobileNav comment. Nothing important was removed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setupNavView } from '../src/lib/setupView.js';

// WHAT THIS IS: reads a source file and drops comment lines, so the checks look at real code only.
const code = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*') && !l.trim().startsWith('{/*'))
    .join('\n');

const sidebar = code('src/components/owner/Sidebar.js');
const mobile = code('src/components/owner/MobileNav.js');
const icon = code('src/components/owner/NavIcon.js');
const layout = code('src/app/(authed)/layout.js');

// REAL LIFE: the phone menu and older checks still read the flat list of pages.
test('1. Sidebar still exports the flat NAV_ITEMS and draws groups from it', () => {
  assert.match(sidebar, /export const NAV_ITEMS = \[/);
  assert.match(sidebar, /groupedNav\(NAV_ITEMS\)/);
  assert.match(mobile, /NAV_ITEMS\.map/);
});

// REAL LIFE: the Today count and the Soon tag survive the regrouping.
test('2. the Today badge and the Soon tag are still drawn', () => {
  assert.match(sidebar, /item\.href === '\/today' && <NavBadge/);
  assert.match(sidebar, /!item\.ready/);
  assert.match(sidebar, /soon/);
});

// REAL LIFE: the setup button shows only while setup is open, and lights up on the setup pages.
test('3. the setup button is conditional and links to the setup page', () => {
  assert.match(sidebar, /setupNav && \(/);
  assert.match(sidebar, /href=\{setupNav\.href\}/);
  assert.match(sidebar, /pathname === '\/setup'/);
  assert.match(mobile, /setupNav && \(/);
});

// REAL LIFE: a screen reader must not read "sun" or "bag" before every heading.
test('4. icons are decoration only', () => {
  assert.match(icon, /aria-hidden="true"/);
  assert.match(icon, /stroke="currentColor"/);
  // (Week 31 Day 5) headings are words only now; every item draws its OWN icon from the one NAV_ITEMS list.
  assert.match(sidebar, /<NavIcon name=\{item\.icon\} \/>/);
  assert.doesNotMatch(sidebar, /<NavIcon name=\{group\.icon\} \/>/);
});

// REAL LIFE: the menu is a named landmark, so a screen reader user can jump to it.
test('5. the menu is a labelled nav', () => {
  assert.match(sidebar, /<nav aria-label="Main menu"/);
});

// REAL LIFE: if the setup request fails the menus still open; the same data feeds both.
test('6. the layout builds setupNav once and gives it to both menus', () => {
  assert.match(layout, /setupNavView\(setupData\)/);
  assert.match(layout, /setupNav=\{setupNav\}/);
  // (Week 31 Day 5) the two menus are now the Sidebar and the phone MobileBottomBar; the old MobileNav line is kept only as a closed comment, so it is not counted.
  const live = layout.split('\n').filter((l) => !l.includes('*/}')).join('\n');
  assert.equal((live.match(/setupNav=\{setupNav\}/g) || []).length, 2);
});

// REAL LIFE: the button shows the same count as the thin line, and says Ready (but stays) once the shop is ready.
test('7. setupNavView', () => {
  const s = (a, b, c, d) => ({ steps: [{ key: 'profile', done: a }, { key: 'product', done: b }, { key: 'payment', done: c }, { key: 'share', done: d }], complete: a && b && c && d });
  assert.deepEqual(setupNavView(s(true, true, false, false)), { text: 'Set up my shop', count: '2 of 4', href: '/setup', complete: false });
  // The button stays when the shop is ready, so owners can still change their setup.
  assert.deepEqual(setupNavView(s(true, true, true, true)), { text: 'Set up my shop', count: 'Ready', href: '/setup', complete: true });
  assert.equal(setupNavView(null), null);
});
