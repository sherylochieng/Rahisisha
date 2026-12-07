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
