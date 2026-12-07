// =============================================================================
// FILE: apps/web/tests/todayView.test.mjs   (Week 31 Day 1, the "Needs you today" page, web part)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/tests/todayView.test.md ... this file's guide
//   - apps/web/src/lib/todayView.js ........... the rules tested here
//   - apps/api/src/services/today.service.js .. the API answer these rules read (item shapes are copied from it)
//   - apps/web/src/lib/theme.js ............... TONES: every tag tone must exist there
//
// WHY THIS FILE EXISTS   The words, tags and links of the Today page are rules. A plain `node --test` checks them without a browser.
// WHY IMPORTANT          A wrong link opens the wrong order; a wrong badge makes the owner ignore the menu.
// DANGER                 Pins words, tones and links, not looks. Look at the page by eye on a phone and a computer.
// HOW TO USE             cd apps/web && node --test tests/todayView.test.mjs
// WHEN SOMETHING GOES WRONG   See the guide: read the test name as a sentence, find who is hurt, fix the lib unless you changed a word on purpose.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { TONES } from '../src/lib/theme.js';
import {
  FILTERS, LABELS, parseFilter, todayHref, todayTiles, todayRows, todaySubtitle, todayEmpty, shownNote, needYouLine, navBadge,
  parseTodayParams, todayApiPath, todayPills, todayToolbar, todaySortChoices, todayPlaceholder, hasNarrowing, allCappedNote,
  SORT_CHOICES, PILL_CHOICES,
} from '../src/lib/todayView.js';

// WHAT THIS IS: one item of each kind, shaped exactly like the API sends them.
const pack = { kind: 'pack', id: 'ord-1', customerName: 'Mary', totalCents: 320000, itemCount: 2, createdAt: 'x' };
const reply = { kind: 'reply', id: 'chat-1', customerName: 'Brian', lastMessage: 'Is the red dress still there?', at: 'x' };
const low = { kind: 'low', id: 'p-1', name: 'Floral dress', stock: 2, state: 'low' };
const out = { kind: 'low', id: 'p-2', name: 'Kitenge top', stock: 0, state: 'out' };
const cost = { kind: 'cost', id: null, name: 'Linen set', units: 4 };
const counts = { all: 9, pack: 2, reply: 1, low: 2, cost: 4 };

// REAL LIFE: a mistyped address (?filter=hack) must show the normal page, not an error.
test('1. parseFilter accepts the five filters and turns anything else into all', () => {
  for (const f of FILTERS) assert.equal(parseFilter(f), f);
  assert.equal(parseFilter('hack'), 'all');
  assert.equal(parseFilter(undefined), 'all');
  assert.equal(parseFilter(['pack', 'low']), 'pack');
});

// REAL LIFE: tapping a tile must open the address that lights that tile.
test('2. todayHref is /today for all and /today?filter=x for the rest', () => {
  assert.equal(todayHref('all'), '/today');
  assert.equal(todayHref('pack'), '/today?filter=pack');
});

// REAL LIFE: the tiles show the EXACT counts, with the chosen one lit.
test('3. todayTiles gives five tiles with exact counts, one lit, and a missing count shows 0', () => {
  const tiles = todayTiles(counts, 'pack');
  assert.deepEqual(tiles.map((t) => t.label), ['All', 'Orders to pack', 'Messages', 'Low on stock', 'Missing costs']);
  assert.deepEqual(tiles.map((t) => t.value), [9, 2, 1, 2, 4]);
  assert.deepEqual(tiles.map((t) => t.active), [false, true, false, false, false]);
  assert.deepEqual(todayTiles(undefined).map((t) => t.value), [0, 0, 0, 0, 0]);
  assert.equal(LABELS.low, 'Low on stock');
});

// REAL LIFE: tapping "Open" on Mary's row must open Mary's order.
test('4. a pack row opens that order and shows the money and item count', () => {
  const [row] = todayRows([pack]);
  assert.equal(row.href, '/orders/ord-1');
  assert.equal(row.title, 'Mary');
  assert.equal(row.detail, 'KES 3,200 · 2 items');
  assert.equal(row.button, 'Open');
  assert.deepEqual(row.tag, { text: 'Pack', tone: 'amber' });
  assert.equal(todayRows([{ ...pack, itemCount: 1 }])[0].detail, 'KES 3,200 · 1 item');
});

// REAL LIFE: a customer with no saved name must not read "null".
test('5. a missing customer name reads Customer', () => {
  assert.equal(todayRows([{ ...pack, customerName: null }])[0].title, 'Customer');
  assert.equal(todayRows([{ ...reply, customerName: null }])[0].title, 'Customer');
});

// REAL LIFE: the Inbox is where replies are typed.
test('6. a reply row shows the message in quotes and opens the Inbox', () => {
  const [row] = todayRows([reply]);
  assert.equal(row.detail, '"Is the red dress still there?"');
  assert.equal(row.href, '/inbox');
  assert.deepEqual(row.tag, { text: 'Reply', tone: 'blue' });
});

// REAL LIFE: low is amber with how many are left; sold out is red; both open Stock searched for the product.
test('7. low rows say Low or Sold out and open Stock searched for the name', () => {
  const [a, b] = todayRows([low, out]);
  assert.deepEqual(a.tag, { text: 'Low', tone: 'amber' });
  assert.equal(a.detail, '2 left');
  assert.equal(a.href, '/stock?q=Floral+dress');
  assert.deepEqual(b.tag, { text: 'Sold out', tone: 'red' });
  assert.equal(b.detail, 'Nothing left');
  assert.equal(a.button, 'Restock');
});

// REAL LIFE: the cost price is typed on the product, so the row opens Products searched for the name.
test('8. a cost row says profit is unknown and opens Products searched for the name', () => {
  const [row] = todayRows([cost]);
  assert.equal(row.detail, '4 sold, profit unknown');
  assert.equal(row.button, 'Add cost');
  assert.ok(row.href.startsWith('/products?'));
  assert.ok(row.href.includes('Linen'));
});

// REAL LIFE: tapping the Messages tile keeps only chats; the order from the API is kept for All.
test('9. a filter keeps only that kind and All keeps the API order', () => {
  const items = [pack, reply, low, cost];
  assert.deepEqual(todayRows(items, 'all').map((r) => r.kind), ['pack', 'reply', 'low', 'cost']);
  assert.deepEqual(todayRows(items, 'reply').map((r) => r.kind), ['reply']);
  assert.deepEqual(todayRows(items, 'cost').map((r) => r.kind), ['cost']);
});

// REAL LIFE: a newer API with a new kind of job must not crash an older page.
test('10. an unknown kind is skipped and missing items give no rows', () => {
  assert.deepEqual(todayRows([{ kind: 'mystery', id: 1 }, pack]).map((r) => r.kind), ['pack']);
  assert.deepEqual(todayRows(undefined), []);
});

// REAL LIFE: React needs a steady key; two rows must never share one.
test('11. every row has a unique key (cost rows use the name)', () => {
  const keys = todayRows([pack, reply, low, out, cost, { ...cost, name: 'Bag set' }]).map((r) => r.key);
  assert.equal(new Set(keys).size, keys.length);
});

// REAL LIFE: the line under the title should read like a person.
test('12. the subtitle is calm for zero and counts for the rest', () => {
  assert.equal(todaySubtitle({ all: 0 }), 'Nothing needs you right now');
  assert.equal(todaySubtitle({ all: 1 }), '1 thing is waiting for you');
  assert.equal(todaySubtitle(counts), '9 things are waiting for you');
  assert.equal(todaySubtitle(undefined), 'Nothing needs you right now');
});

// REAL LIFE: an empty list says why it is empty.
test('13. the empty message is caught up for All and specific for a filter', () => {
  assert.equal(todayEmpty('all', { all: 0 }).title, 'You are all caught up');
  assert.equal(todayEmpty('pack', { all: 5, pack: 0 }).message, 'No orders waiting to be packed.');
  assert.equal(todayEmpty('low', { all: 5, low: 0 }).message, 'Nothing is low or sold out.');
  assert.equal(todayEmpty('cost', { all: 5, cost: 0 }).message, 'Every recent sale has a cost price.');
  assert.equal(todayEmpty('pack', { all: 0 }).title, 'You are all caught up');
});

// REAL LIFE: 50 orders waiting but 20 shown: say so, so she goes to Orders for the rest.
test('14. shownNote appears only when a filtered list is capped', () => {
  assert.equal(shownNote('pack', { pack: 50 }, 20), 'Showing the first 20 of 50.');
  assert.equal(shownNote('pack', { pack: 20 }, 20), null);
  assert.equal(shownNote('all', { all: 90 }, 20), null);
});

// REAL LIFE: the Overview line appears only when something needs her.
test('15. needYouLine is null for zero and says how many otherwise', () => {
  assert.equal(needYouLine({ all: 0 }), null);
  assert.equal(needYouLine(undefined), null);
  assert.deepEqual(needYouLine({ all: 1 }), { text: '1 thing needs you today', linkText: 'Open Today', href: '/today' });
  assert.equal(needYouLine({ all: 9 }).text, '9 things need you today');
});

// REAL LIFE: a badge of 0 teaches her to ignore it; a huge number would break the menu.
test('16. navBadge is null for zero, the number, or 99+', () => {
  assert.equal(navBadge({ all: 0 }), null);
  assert.equal(navBadge(undefined), null);
  assert.equal(navBadge({ all: 9 }), '9');
  assert.equal(navBadge({ all: 99 }), '99');
  assert.equal(navBadge({ all: 100 }), '99+');
});

// REAL LIFE: a tone that is not in the theme draws a grey tag and hides the meaning.
test('17. every tag tone exists in the theme', () => {
  for (const row of todayRows([pack, reply, low, out, cost])) assert.ok(TONES[row.tag.tone], `no colours for ${row.tag.tone}`);
});

// REAL LIFE: the API never sends a phone number; the page must not invent a place for one.
test('18. no row text or link carries a phone number', () => {
  const text = JSON.stringify(todayRows([{ ...pack, phone: '254712345678' }, { ...reply, phone: '254712345678' }]));
  assert.ok(!text.includes('254712345678'));
});

// REAL LIFE (Week 31 Day 1): the address is typed by anyone; it must never break the page.
test('19. parseTodayParams keeps good words and replaces bad ones with defaults', () => {
  assert.deepEqual(parseTodayParams({ filter: 'pack', q: ' mary ', sort: 'newest', pill: 'big', page: '2' }),
    { filter: 'pack', q: 'mary', sort: 'newest', pill: 'big', category: '', page: 2 });
  assert.deepEqual(parseTodayParams({ filter: 'low', sort: 'drop table', pill: 'x', page: '-4', category: 'dresses' }),
    { filter: 'low', q: '', sort: 'emptiest', pill: 'all', category: 'dresses', page: 1 });
  assert.deepEqual(parseTodayParams({ filter: 'nonsense' }), { filter: 'all', q: '', sort: 'kind', pill: 'all', category: '', page: 1 });
  assert.equal(parseTodayParams(undefined).filter, 'all');
});

// REAL LIFE: Next.js gives an array when a word repeats; the page must not crash.
test('20. a repeated word uses the first one and a long search is cut', () => {
  assert.equal(parseTodayParams({ filter: ['pack', 'low'] }).filter, 'pack');
  assert.equal(parseTodayParams({ q: 'a'.repeat(200) }).q.length, 60);
});

// REAL LIFE: a reply chat has no product, so a category in the address must be ignored there.
test('21. category counts only on pack, low and cost', () => {
  assert.equal(parseTodayParams({ filter: 'reply', category: 'dresses' }).category, '');
  assert.equal(parseTodayParams({ filter: 'cost', category: 'dresses' }).category, 'dresses');
});

// REAL LIFE: "all" has no sort, pill, category or page, even if someone types them.
test('22. all ignores category and page, and a kind\'s own sort or pill word (Week 31 Day 1: All has its own words)', () => {
  assert.deepEqual(parseTodayParams({ q: 'x', sort: 'name', pill: 'old', page: '3', category: 'a' }),
    { filter: 'all', q: 'x', sort: 'kind', pill: 'all', category: '', page: 1 });
  assert.deepEqual(parseTodayParams({ sort: 'newest', pill: 'overdue' }),
    { filter: 'all', q: '', sort: 'newest', pill: 'overdue', category: '', page: 1 });
});

// REAL LIFE: shared links keep your view; defaults stay out so links stay short.
test('23. todayHref keeps search, sort, pill, category and page and leaves defaults out', () => {
  assert.equal(todayHref({ filter: 'pack', q: 'mary', sort: 'newest', pill: 'big', page: 3 }), '/today?filter=pack&q=mary&sort=newest&pill=big&page=3');
  assert.equal(todayHref({ filter: 'pack', sort: 'oldest', pill: 'all', page: 1 }), '/today?filter=pack');
  assert.equal(todayHref({ q: 'oil' }), '/today?q=oil');
  assert.equal(todayHref({ filter: 'low', category: 'oils' }), '/today?filter=low&category=oils');
});

// REAL LIFE: the page asks the API with the same words the address has.
test('24. todayApiPath is /today for nothing and carries the words otherwise', () => {
  assert.equal(todayApiPath({}), '/today');
  assert.equal(todayApiPath({ filter: 'low', pill: 'out', page: 2 }), '/today?filter=low&pill=out&page=2');
});

// REAL LIFE: switching tile keeps what you typed but starts that tile fresh.
test('25. tiles keep the search word but drop sort, pill, category and page', () => {
  const tiles = todayTiles(counts, 'pack', 'mary');
  assert.equal(tiles[0].href, '/today?q=mary');
  assert.equal(tiles[2].href, '/today?filter=reply&q=mary');
});

// REAL LIFE: each tile offers its own sort and pill words, first is the default.
test('26. every tile has sort choices and pills starting with the defaults', () => {
  for (const kind of ['pack', 'reply', 'low', 'cost']) {
    assert.ok(SORT_CHOICES[kind].length >= 2);
    assert.equal(PILL_CHOICES[kind][0].value, 'all');
  }
  assert.equal(SORT_CHOICES.pack[0].value, 'oldest');
  assert.equal(SORT_CHOICES.low[0].value, 'emptiest');
  assert.equal(SORT_CHOICES.cost[0].value, 'units');
  assert.deepEqual(todaySortChoices('all').map((c) => c.value), ['kind', 'newest', 'oldest']);
  assert.deepEqual(PILL_CHOICES.all.map((c) => c.value), ['all', 'today', 'overdue', 'big']);
});

// REAL LIFE: choosing a pill returns to page 1 and keeps the search.
test('27. todayPills builds links that keep the search and go to page 1', () => {
  const pills = todayPills({ filter: 'pack', q: 'mary', page: 4 });
  assert.equal(pills.length, 4);
  assert.equal(pills[0].href, '/today?filter=pack&q=mary');
  assert.equal(pills[3].href, '/today?filter=pack&q=mary&pill=big');
  const allPills = todayPills({ filter: 'all', q: 'x' });
  assert.equal(allPills[0].href, '/today?q=x');
  assert.equal(allPills[2].href, '/today?q=x&pill=overdue');
});

// REAL LIFE: no empty or pointless controls.
test('28. the toolbar shows sort and pills on a tile, and category only when there are categories', () => {
  assert.deepEqual(todayToolbar({ filter: 'all' }, []), { showSearch: true, showSort: true, showPills: true, showCategory: false });
  assert.equal(todayToolbar({ filter: 'low' }, [{ slug: 'a', name: 'A', count: 1 }]).showCategory, true);
  assert.equal(todayToolbar({ filter: 'low' }, []).showCategory, false);
  assert.equal(todayToolbar({ filter: 'reply' }, [{ slug: 'a', name: 'A', count: 1 }]).showCategory, false);
});

// REAL LIFE: the search box tells you what it looks through.
test('29. each tile has its own search placeholder', () => {
  const words = ['all', 'pack', 'reply', 'low', 'cost'].map(todayPlaceholder);
  assert.equal(new Set(words).size, 5);
});

// REAL LIFE: "No matches" must not be confused with "all caught up".
test('30. todayEmpty says No matches when filters hide real jobs, and keeps the old words otherwise', () => {
  assert.equal(todayEmpty('pack', { all: 5, pack: 3 }, true).title, 'No matches');
  assert.notEqual(todayEmpty('pack', { all: 5, pack: 3 }, false).title, 'No matches');
  assert.notEqual(todayEmpty('pack', { all: 0, pack: 0 }, true).title, 'No matches');
});

// REAL LIFE: the Clear/narrowed state is detected from the address.
test('31. hasNarrowing is true for a search, pill or category', () => {
  assert.equal(hasNarrowing({ filter: 'pack' }), false);
  assert.equal(hasNarrowing({ filter: 'pack', q: 'x' }), true);
  assert.equal(hasNarrowing({ filter: 'pack', pill: 'old' }), true);
  assert.equal(hasNarrowing({ filter: 'low', category: 'a' }), true);
});

// REAL LIFE: on All each kind is capped at one page; she must be told to pick a tile.
test('32. allCappedNote appears only when some kind has more than a page', () => {
  assert.match(allCappedNote({ pack: 21, reply: 0, low: 0, cost: 0 }, 20), /Pick a tile/);
  assert.equal(allCappedNote({ pack: 20, reply: 3, low: 1, cost: 2 }, 20), null);
});

// REAL LIFE: the website and the API must agree on the words, or a sort would silently fall back to the default.
test('33. the web sort and pill words match the API allow-lists', async () => {
  const api = await import('../../api/src/services/todayParams.js');
  for (const kind of ['pack', 'reply', 'low', 'cost']) {
    assert.deepEqual(SORT_CHOICES[kind].map((c) => c.value), api.SORTS[kind]);
    assert.deepEqual(PILL_CHOICES[kind].map((c) => c.value), api.PILLS[kind]);
  }
  assert.deepEqual(['pack', 'low', 'cost'], api.CATEGORY_KINDS);
  // (Week 31 Day 1) The All tile's words too.
  assert.deepEqual(SORT_CHOICES.all.map((c) => c.value), api.ALL_SORTS);
  assert.deepEqual(PILL_CHOICES.all.map((c) => c.value), api.ALL_PILLS);
});

// REAL LIFE: the Today page's "No jobs" must not change Stock's "No products".
test('34. showingText says No jobs only when asked and No products otherwise', async () => {
  const { showingText } = await import('../src/lib/pagination.js');
  assert.equal(showingText(1, 20, 0), 'No products');
  assert.equal(showingText(1, 20, 0, 'jobs'), 'No jobs');
  assert.equal(showingText(2, 20, 45), 'Showing 21 to 40 of 45');
});

// REAL LIFE (Week 31 Day 1): choosing a sort on All keeps the search and shows in the address; the default stays out.
test('35. todayHref on All carries newest or a pill, and leaves the default sort out', () => {
  assert.equal(todayHref({ filter: 'all', sort: 'newest' }), '/today?sort=newest');
  assert.equal(todayHref({ filter: 'all', sort: 'kind', pill: 'overdue', q: 'mary' }), '/today?q=mary&pill=overdue');
  assert.equal(todayApiPath({ sort: 'oldest' }), '/today?sort=oldest');
});
