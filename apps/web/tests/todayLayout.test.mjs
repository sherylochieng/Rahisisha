// =============================================================================
// FILE: apps/web/tests/todayLayout.test.mjs   (Week 31 Day 1, the "Needs you today" page, web part)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/tests/todayLayout.test.md ... this file's guide
//   - apps/web/src/app/(authed)/today/page.js, loading.js ... the page
//   - apps/web/src/components/owner/Sidebar.js, MobileNav.js, NavBadge.js, TodayRow.js ... the menu and the row
//   - apps/web/src/app/(authed)/layout.js, dashboard/page.js ... where the badge and the Overview line are fed
//
// WHY THIS FILE EXISTS   There is no browser test runner. These text checks keep the Today page wired in, in both menus, safe when
//   its request fails, and free of nested links and fetching inside shared pieces. Same idea as overviewLayout.test.mjs.
// WHY IMPORTANT          A later edit could drop the menu item, let a failed badge request crash every page, or nest a link in a link.
// DANGER                 Pins names and words, not looks. Check the page on a phone and a computer by eye.
// HOW TO USE             cd apps/web && node --test tests/todayLayout.test.mjs
// WHEN SOMETHING GOES WRONG   See the guide. If you renamed something on purpose, update the word here and in the guide.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WHAT THIS IS: reads a source file as text without whole-line // comments (and block-comment lines), plain line endings.
const code = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*'))
    .join('\n');

const page = code('src/app/(authed)/today/page.js');
const loading = code('src/app/(authed)/today/loading.js');
const sidebar = code('src/components/owner/Sidebar.js');
const mobile = code('src/components/owner/MobileNav.js');
const badge = code('src/components/owner/NavBadge.js');
const row = code('src/components/owner/TodayRow.js');
const toolbar = code('src/components/owner/TodayToolbar.js');
const layout = code('src/app/(authed)/layout.js');
const dashboard = code('src/app/(authed)/dashboard/page.js');

// REAL LIFE: the owner must be able to find the page in the menu.
test('1. Today is in the menu list as a ready item', () => {
  assert.match(sidebar, /label: 'Today',\s+href: '\/today',\s+ready: true/);
});

// REAL LIFE: the phone menu shares the same list, so Today shows there too, with the same badge.
test('2. both menus draw the badge only on the Today item', () => {
  for (const source of [sidebar, mobile]) {
    assert.match(source, /import NavBadge from '.\/NavBadge'/);
    assert.match(source, /item\.href === '\/today' && <NavBadge text=\{todayBadge\} light=\{isActive\} \/>/);
    assert.match(source, /todayBadge = null/);
  }
});

// REAL LIFE: if the badge request fails, every page must still open (only the badge disappears).
test('3. the layout asks for the count with a catch and passes it to both menus', () => {
  assert.match(layout, /serverGet\(TODAY_API_PATH\)\.catch\(\(\) => null\)/);
  assert.match(layout, /<Sidebar shopName=\{tenant\.name\} todayBadge=\{todayBadge\}( setupNav=\{setupNav\})? \/>/); // (Week 31 Day 2) setupNav added
  assert.match(layout, /<MobileNav todayBadge=\{todayBadge\}( setupNav=\{setupNav\})? \/>/); // (Week 31 Day 2) setupNav added
});

// REAL LIFE: the Overview line is a convenience; its failure must never take the Overview down.
test('4. the Overview asks with a catch and draws the line only when needed', () => {
  assert.match(dashboard, /serverGet\(TODAY_API_PATH\)\.catch\(\(\) => null\)/);
  assert.match(dashboard, /needYou && \(/);
  assert.match(dashboard, /href=\{needYou\.href\}/);
});

// REAL LIFE: unlike the badge, the Today page itself must be loud if the API fails (she must not think nothing is waiting).
test('5. the Today page does not swallow its own request error and is a server page', () => {
  // (Week 31 Day 1) The page now asks with its words: todayApiPath(params).
  assert.match(page, /await serverGet\(todayApiPath\(params\)\)/);
  assert.doesNotMatch(page, /\.catch\(/);
  assert.doesNotMatch(page, /'use client'/);
});

// REAL LIFE: the page is built from the shared kit, so it looks like Stock.
test('6. the page uses the shared header, tiles, box, grey bar and empty state', () => {
  for (const name of ['PageHeader', 'StatTile', 'SectionCard', 'ColumnHeaderBar', 'EmptyState', 'TodayRow']) {
    assert.ok(page.includes(`<${name}`), `missing <${name}`);
  }
});

// REAL LIFE: tiles are links that light up, like the Stock filters.
test('7. every tile links to its own filter and lights when active', () => {
  assert.match(page, /active=\{tile\.active\} href=\{tile\.href\}/);
});

// REAL LIFE: the filter comes from the address, and a bad one falls back to all.
test('8. the page reads every address word with parseTodayParams', () => {
  assert.match(page, /parseTodayParams\(await searchParams\)/);
});

// REAL LIFE: a link inside a link breaks taps on phones.
test('9. a row is one link and its button is a span, never a second link or button', () => {
  assert.equal((row.match(/<Link/g) || []).length, 1);
  assert.doesNotMatch(row, /<button|<a /);
  assert.match(row, /<span className=\{`shrink-0 \$\{BTN\.row\}`\}>/);
});

// REAL LIFE: a fetching or stateful shared piece would flash or freeze a menu that sits on every page.
test('10. the badge and the row fetch nothing and keep no state', () => {
  for (const source of [badge, row, loading]) {
    assert.doesNotMatch(source, /fetch\(|serverGet|useEffect|useState/);
    assert.doesNotMatch(source, /dangerouslySetInnerHTML/);
  }
});

// REAL LIFE: screen reader users must hear "9 waiting", not just "9".
test('11. the badge says what the number means for screen readers and draws nothing without text', () => {
  assert.match(badge, /if \(!text\) return null/);
  assert.match(badge, /sr-only"> waiting/);
});

// REAL LIFE: (Week 31 Day 2) the page must be honest that costs help future sales and, if chosen, past ones, and link to Add costs.
test('12. the page explains that missing costs help future sales and links to Add costs', () => {
  assert.match(page, /profit shows, for your next sales and, if you/);
  assert.match(page, /href="\/costs"/);
});

// REAL LIFE: a blank white screen while the API answers looks broken.
test('13. a loading placeholder exists and announces itself', () => {
  assert.match(loading, /role="status" aria-busy="true"/);
});

// REAL LIFE (Week 31 Day 1): the toolbar must be a client shell that changes only the address, never fetches.
test('14. the toolbar is a client component that replaces the address and goes back to page 1', () => {
  const raw = readFileSync(new URL('../src/components/owner/TodayToolbar.js', import.meta.url), 'utf8');
  assert.match(raw, /^'use client'/);
  assert.match(toolbar, /router\.replace\(todayHref\(\{ \.\.\.latest\.current, \.\.\.change, page: 1 \}\), \{ scroll: false \}\)/);
  assert.doesNotMatch(toolbar, /fetch\(|serverGet/);
});

// REAL LIFE: search, category and sort must be the same shared controls as Stock, not copies.
test('15. the toolbar uses the shared search box, category picker and sort select', () => {
  for (const name of ['SearchBox', 'CategoryPicker', 'SortSelect']) assert.ok(toolbar.includes(`<${name}`), `missing <${name}`);
});

// REAL LIFE: the category menu and sort box must only appear when the lib says they make sense.
test('16. the toolbar shows category and sort only when todayToolbar says so', () => {
  assert.match(toolbar, /show\.showCategory && \(/);
  assert.match(toolbar, /show\.showSort && \(/);
});

// REAL LIFE: pills are plain links, and page numbers use the shared Pagination with the word "jobs".
test('17. the page draws pills with FilterPills and pages with Pagination for a tile only', () => {
  assert.ok(page.includes('<FilterPills') && page.includes('<Pagination'));
  assert.match(page, /noun="jobs"/);
  assert.match(page, /filter !== 'all' && list\.total > 0/);
});

// REAL LIFE: the badge and the Overview line must keep calling /today with no words (cheap, always the same).
test('18. the layout and the Overview still call the plain /today path', () => {
  assert.match(layout, /serverGet\(TODAY_API_PATH\)/);
  assert.match(dashboard, /serverGet\(TODAY_API_PATH\)/);
});
