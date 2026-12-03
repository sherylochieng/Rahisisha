// =============================================================================
// FILE: apps/web/tests/productsView.test.mjs   (Week 30 Day 3, Products page, step 2a)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/productsView.test.md  (its guide)
//   apps/web/src/lib/productsView.js  (the file under test)
//   apps/web/package.json  (npm test runs node --test)
//
// WHY THIS FILE EXISTS
//   Pins down every rule of the Products page (reading the address, the pills and their counts, the attention box, the words in each row, the save bodies of the two switches) so a change to one rule can never silently change what the owner sees or what buyers can see.
//
// WHY IMPORTANT
//   The page decides what the owner believes is visible to buyers and what is low in stock. A wrong rule here is a wrong shop window.
//
// DANGER (what breaks without it)
//   Without it, a changed filter word would send the API a word it refuses (error page), or a switch could save the wrong status and hide a product from buyers while the screen says it is visible.
//
// WHAT IT SOLVES
//   23 checks, one sentence each: an empty address gives no filters at all; every allowed word is kept; words that are not allowed are ignored, not errors; a word sent twice (an array) is ignored ...
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure rules once, instantly, with plain data (functional core): no browser, no network, no database.
//
// RULES
//   Plain `node --test`; imports end in .js; each test has a REAL LIFE comment; fixtures have a WHAT THIS IS comment.
//
// PRACTICAL EXAMPLE
//   rowView({ status:'active', stock_label:'out' ... }).stock.word must equal 'Sold out'.
//
// DECISIONS
//   Tests read like sentences so a failure explains itself. Pure data, no network.
//
// WHERE USED
//   `npm test` in apps/web, and CI.
//
// TRADEOFFS
//   + Instant and exact. - Does not draw the screen (the page build does that).
//
// HOW TO USE
//   cd apps/web ; node --test tests/productsView.test.mjs   (or npm test for the whole suite)
//
// WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE line right above it, fix the rule in the file under test (never the test to match a bug).
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   1. THE TOOLS: imports and the ready-made data (each has a WHAT THIS IS line).
//   2. THE CHECKS: each test() is one sentence, with a REAL LIFE line above it.
//   3. IF ONE FAILS: see WHEN A TEST FAILS above.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseProductsParams, listQuery, hasActiveFilters, PILLS, activePillKey, pillsFor,
  attentionItems, rowView, visibilityBody, marketplaceBody, emptyMessage,
  MAX_SEARCH_LENGTH, PAGE_SIZE, anchorHref, FILTERS_ANCHOR,
} from '../src/lib/productsView.js';
import { productsHref } from '../src/lib/productsHref.js';
import { shopQuery } from '../src/lib/shopParams.js';

const ID = '3f2b8a0e-1c4d-4e5f-8a9b-0c1d2e3f4a5b';
const none = { show: null, marketplace: null, stock: null, q: null, category: null, cursor: null, sort: null };

// REAL LIFE: the page opens with a clean address; nothing may be invented.
test('1. an empty address gives no filters at all', () => {
  assert.deepEqual(parseProductsParams({}), none);
  assert.deepEqual(parseProductsParams(), none);
});

// REAL LIFE: every pill the owner taps must come back as the same word when the page reloads.
test('2. every allowed word is kept', () => {
  const p = parseProductsParams({ show: 'hidden', marketplace: 'yes', stock: 'low', q: 'blouse', category: 'shoes', cursor: ID });
  assert.deepEqual(p, { show: 'hidden', marketplace: 'yes', stock: 'low', q: 'blouse', category: 'shoes', cursor: ID, sort: null });
});

// REAL LIFE: someone edits the address by hand or follows an old link; the page must not break.
test('3. words that are not allowed are ignored, not errors', () => {
  const p = parseProductsParams({ show: 'banana', marketplace: 'maybe', stock: 'empty', cursor: 'not-an-id', category: 'BAD CAT!' });
  assert.deepEqual(p, none);
});

// REAL LIFE: ?show=a&show=b arrives as an array; we do not guess which one was meant.
test('4. a word sent twice (an array) is ignored', () => {
  assert.equal(parseProductsParams({ show: ['visible', 'hidden'] }).show, null);
  assert.equal(parseProductsParams({ q: ['a', 'b'] }).q, null);
});

// REAL LIFE: a trailing space after the name must not hide the product; a very long search must not
// reach the API (which would refuse it with a 400 and show an error page).
test('5. the search is trimmed, cut to the API limit, and blank means no search', () => {
  assert.equal(parseProductsParams({ q: '  blouse ' }).q, 'blouse');
  assert.equal(parseProductsParams({ q: '   ' }).q, null);
  assert.equal(parseProductsParams({ q: 'a'.repeat(200) }).q.length, MAX_SEARCH_LENGTH);
});

// REAL LIFE: the list call must always ask for a page of 20 and carry every filter.
test('6. the API query carries the page size and every chosen filter', () => {
  const q = listQuery({ ...none, show: 'visible', stock: 'low', q: 'red dress', category: 'shoes', cursor: ID });
  const parts = new URLSearchParams(q);
  assert.equal(parts.get('limit'), String(PAGE_SIZE));
  assert.equal(parts.get('show'), 'visible');
  assert.equal(parts.get('stock'), 'low');
  assert.equal(parts.get('q'), 'red dress');
  assert.equal(parts.get('category'), 'shoes');
  assert.equal(parts.get('cursor'), ID);
  assert.equal(parts.get('marketplace'), null);
});

// REAL LIFE: the shop page's own addresses must not change because the Products page got filters.
test('7. shopQuery without the new filters writes exactly what it always did', () => {
  assert.equal(shopQuery({ category: 'shoes', cursor: 'abc' }), '?category=shoes&cursor=abc');
  assert.equal(shopQuery({}), '');
  assert.equal(shopQuery({ limit: 20 }), '?limit=20');
});

// REAL LIFE: the "Next page" and category buttons must keep the chosen pill and the search.
test('8. productsHref keeps filters and search, and still works with no arguments', () => {
  assert.equal(productsHref(), '/products');
  assert.equal(productsHref({ category: 'shoes' }), '/products?category=shoes');
  const href = productsHref({ category: 'shoes', show: 'hidden', q: 'a b' });
  const parts = new URLSearchParams(href.split('?')[1]);
  assert.equal(parts.get('show'), 'hidden');
  assert.equal(parts.get('q'), 'a b');
  assert.equal(parts.get('category'), 'shoes');
});

// REAL LIFE: tapping a pill with a search typed must keep the search, but leave page 2 behind.
test('9. a pill keeps the category and search and drops the page', () => {
  const params = { ...none, category: 'shoes', q: 'red', cursor: ID };
  const low = pillsFor(null, params).find((p) => p.key === 'low');
  const parts = new URLSearchParams(low.href.split('?')[1]);
  assert.equal(parts.get('stock'), 'low');
  assert.equal(parts.get('category'), 'shoes');
  assert.equal(parts.get('q'), 'red');
  assert.equal(parts.get('cursor'), null);
});

// REAL LIFE: the owner must see which pill she is on, and only one.
test('10. exactly the pill that matches the address is lit', () => {
  assert.equal(activePillKey(none), 'all');
  for (const pill of PILLS) {
    assert.equal(activePillKey({ ...none, ...pill.params }), pill.key);
  }
  assert.equal(pillsFor(null, { ...none, stock: 'out' }).filter((p) => p.active).length, 1);
});

// REAL LIFE: an address that mixes two filters by hand lights nothing rather than lying.
test('11. mixed filters light no pill', () => {
  assert.equal(activePillKey({ ...none, show: 'visible', stock: 'low' }), null);
});

// REAL LIFE: the number on each pill is the number the API counted; a missing summary shows no number.
test('12. pills show the API counts, or nothing when the counts did not load', () => {
  const counts = { all: 12, visible: 9, hidden: 3, marketplace: 2, low: 1, soldOut: 4, notCounted: 5 };
  const withCounts = pillsFor(counts, none);
  assert.deepEqual(withCounts.map((p) => p.count), [12, 9, 3, 2, 1, 4, 5]);
  assert.ok(pillsFor(null, none).every((p) => p.count === null));
  assert.ok(pillsFor({ all: 'x' }, none).every((p) => p.count === null));
});

// REAL LIFE: the "Needs your attention" box lists only real problems, worst first.
test('13. attention lines appear only for counts above zero, in order', () => {
  const items = attentionItems({ all: 5, visible: 4, hidden: 1, marketplace: 0, low: 2, soldOut: 1, notCounted: 0 });
  assert.deepEqual(items.map((i) => i.key), ['out', 'low', 'hidden']);
  assert.equal(items[0].text, '1 product is sold out. Buyers see Sold out.');
  assert.equal(items[1].text, '2 products are running low.');
  assert.equal(attentionItems({ all: 3, visible: 3, hidden: 0, marketplace: 0, low: 0, soldOut: 0, notCounted: 0 }).length, 0);
  assert.deepEqual(attentionItems(null), []);
});

// REAL LIFE: the button in the box must open exactly the list the number talks about.
test('14. each attention button opens the matching filter', () => {
  const items = attentionItems({ all: 5, visible: 4, hidden: 1, marketplace: 0, low: 2, soldOut: 1, notCounted: 1 });
  const hrefs = Object.fromEntries(items.map((i) => [i.key, i.href]));
  assert.equal(hrefs.out, '/products?stock=out');
  assert.equal(hrefs.low, '/products?stock=low');
  assert.equal(hrefs.none, '/products?stock=none');
  assert.equal(hrefs.hidden, '/products?show=hidden');
});

// REAL LIFE: "1 product has no stock count" and "3 products have" read correctly.
test('15. the attention sentences use the right singular and plural', () => {
  const one = attentionItems({ notCounted: 1 })[0].text;
  const many = attentionItems({ notCounted: 3 })[0].text;
  assert.equal(one, '1 product has no stock count yet.');
  assert.equal(many, '3 products have no stock count yet.');
});

// REAL LIFE: a product never counted must not be called "sold out" (buyers would stop seeing it).
test('16. a product never counted says Stock not counted, not Sold out', () => {
  const v = rowView({ status: 'active', stock_total: null, stock_label: 'in_stock', sizes_count: 0 });
  assert.equal(v.stock.word, 'Stock not counted');
  assert.equal(v.stock.tone, 'none');
  assert.equal(rowView({ status: 'active' }).stock.word, 'Stock not counted');
});

// REAL LIFE: the owner reads the row: sold out, low, or fine, with the real total.
test('17. stock words and totals for sold out, low and in stock', () => {
  assert.deepEqual(rowView({ status: 'active', stock_total: 0, stock_label: 'sold_out', sizes_count: 1 }).stock,
    { word: 'Sold out', tone: 'out', detail: 'Nothing left.' });
  assert.deepEqual(rowView({ status: 'active', stock_total: 2, stock_label: 'low', sizes_count: 1 }).stock,
    { word: 'Low stock', tone: 'low', detail: '2 in stock' });
  assert.deepEqual(rowView({ status: 'active', stock_total: 37, stock_label: 'in_stock', sizes_count: 3 }).stock,
    { word: 'In stock', tone: 'ok', detail: '37 in stock in 3 choices' });
});

// REAL LIFE: the switch label must match what buyers really see.
test('18. visible means active; draft and archived are hidden, with the right words', () => {
  assert.equal(rowView({ status: 'active' }).visible, true);
  assert.equal(rowView({ status: 'active' }).visibleWord, 'Visible to buyers');
  assert.equal(rowView({ status: 'draft' }).visible, false);
  assert.equal(rowView({ status: 'draft' }).visibleWord, 'Hidden');
  assert.equal(rowView({ status: 'archived' }).visibleWord, 'Archived');
});

// REAL LIFE: a hidden product has no public page, so the share buttons must say why they are off.
test('19. only visible products can be shared', () => {
  assert.equal(rowView({ status: 'active' }).canShare, true);
  const hidden = rowView({ status: 'draft' });
  assert.equal(hidden.canShare, false);
  assert.match(hidden.shareHelp, /Visible to buyers/);
});

// REAL LIFE: the marketplace switch is honest: the marketplace is not open yet, and a hidden product
// will not show there even if the switch is on.
test('20. the marketplace words explain what will happen', () => {
  assert.equal(rowView({ status: 'active', list_in_marketplace: false }).onMarketplace, false);
  // CHANGED (Week 30 Day 3): the marketplace is open now, so the words name the real conditions (shop switch, photo).
  assert.match(rowView({ status: 'active', list_in_marketplace: true, image_url: 'https://x/y.jpg' }).marketplaceHelp, /shop is switched on in Shop profile/);
  assert.match(rowView({ status: 'draft', list_in_marketplace: true, image_url: 'https://x/y.jpg' }).marketplaceHelp, /hidden product is not shown/);
});

// REAL LIFE: an owner switches a product on but forgot its photo: the page must say the photo is why it is not shown.
test('20b. a product without a photo is told to add one', () => {
  assert.match(rowView({ status: 'active', list_in_marketplace: true, image_url: null }).marketplaceHelp, /Add a photo/);
  assert.match(rowView({ status: 'active', list_in_marketplace: true }).marketplaceHelp, /without a photo are not shown/);
});

// REAL LIFE: an owner who has not switched a product on is told up front what it needs (photo and the shop switch).
test('20c. the switched-off words name the photo and the shop switch', () => {
  const help = rowView({ status: 'active', list_in_marketplace: false }).marketplaceHelp;
  assert.match(help, /needs a photo/);
  assert.match(help, /Shop profile/);
});

// REAL LIFE: turning a switch off must never delete or archive; it must be easy to bring back.
test('21. what the switches save: visible on = active, off = draft; marketplace is a plain true/false', () => {
  assert.deepEqual(visibilityBody(true), { status: 'active' });
  assert.deepEqual(visibilityBody(false), { status: 'draft' });
  assert.deepEqual(marketplaceBody(true), { listInMarketplace: true });
  assert.deepEqual(marketplaceBody(false), { listInMarketplace: false });
});

// REAL LIFE: an empty list must say WHY it is empty, so the owner knows what to do next.
test('22. the empty-list sentence fits the reason', () => {
  assert.equal(emptyMessage({ ...none, q: 'zzz' }).title, 'No products match your search');
  assert.equal(emptyMessage({ ...none, stock: 'low' }).title, 'Nothing here right now');
  assert.equal(emptyMessage({ ...none, category: 'shoes' }).title, 'No products in this category');
  assert.equal(emptyMessage(none).title, 'No products yet');
});

// REAL LIFE: the category row has its own buttons, so choosing one is not "a filter" here.
test('23. a category alone is not counted as an active filter', () => {
  assert.equal(hasActiveFilters({ ...none, category: 'shoes' }), false);
  assert.equal(hasActiveFilters({ ...none, q: 'a' }), true);
  assert.equal(hasActiveFilters({ ...none, show: 'hidden' }), true);
});

// REAL LIFE: after you press "Low stock" the page must land where the pills and the search are still visible,
// not at the very top of the page.
test('24. anchorHref puts the filters anchor on the end of an address', () => {
  assert.equal(FILTERS_ANCHOR, 'products-filters');
  assert.equal(anchorHref('/products?stock=low'), '/products?stock=low#products-filters');
});

// REAL LIFE: the "All" pill has no query at all and must still land at the filters.
test('25. anchorHref works on an address with no query', () => {
  assert.equal(anchorHref('/products'), '/products#products-filters');
});

// ---------------------------------------------------------------------------
// (Day 5) THE ORDER OF THE LIST: Newest first / Oldest first
// ---------------------------------------------------------------------------
import { sortValue, sortFromWord, SORT_CHOICES } from '../src/lib/productsView.js';

// REAL LIFE: the page opens with no order chosen; the owner must see "Newest first", with nothing in the address.
test('sort: newest is the default and is not written in the address', () => {
  assert.equal(parseProductsParams({}).sort, null);
  assert.equal(parseProductsParams({ sort: 'newest' }).sort, null);
  assert.equal(sortValue({ sort: null }), 'newest');
  assert.equal(productsHref({ sort: sortFromWord('newest') }), '/products');
});

// REAL LIFE: the owner picks Oldest first; reload and bookmarks must keep it.
test('sort: oldest is kept and written as ?sort=oldest', () => {
  assert.equal(parseProductsParams({ sort: 'oldest' }).sort, 'oldest');
  assert.equal(sortValue({ sort: 'oldest' }), 'oldest');
  assert.equal(productsHref({ sort: 'oldest' }), '/products?sort=oldest');
  assert.deepEqual(SORT_CHOICES.map((c) => c.value), ['newest', 'oldest']);
});

// REAL LIFE: an edited address (?sort=cheapest or two sort words) must not break the page.
test('sort: a word that is not allowed is ignored', () => {
  assert.equal(parseProductsParams({ sort: 'cheapest' }).sort, null);
  assert.equal(parseProductsParams({ sort: ['oldest', 'newest'] }).sort, null);
});

// REAL LIFE: tapping a pill (Low stock) must not throw away the order the owner chose.
test('sort: pills and paging keep the chosen order', () => {
  const params = parseProductsParams({ sort: 'oldest' });
  const low = pillsFor({ all: 5, low: 2 }, params).find((p) => p.key === 'low');
  assert.ok(low.href.includes('sort=oldest'));
  assert.ok(listQuery(params).includes('sort=oldest'));
});
