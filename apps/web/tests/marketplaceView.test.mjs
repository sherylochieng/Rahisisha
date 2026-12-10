// =============================================================================
// FILE: apps/web/tests/marketplaceView.test.mjs   (Week 30 Day 3, marketplace pages, step 4)
// =============================================================================
// RELATED FILES
//   apps/web/docs/tests/marketplaceView.test.md  (its guide)
//   apps/web/src/lib/marketplaceView.js  (the file under test)
//
// WHY THIS FILE EXISTS: pins every marketplace address and card rule so a change cannot silently break search links or card words.
// WHY IMPORTANT: a wrong rule here is a broken link or a wrong price in front of a buyer.
// DANGER: without it, a bad sort word reaches the API (error page) or a card opens a 404.
// WHAT IT SOLVES: 10 one-sentence checks, plain `node --test`, no browser.
// SYSTEM DESIGN PRINCIPLE: test the pure core with plain data.
// RULES: imports end in .js; each test has a REAL LIFE comment; each fixture a WHAT THIS IS comment.
// HOW TO USE: cd apps/web && npm test
// WHEN A TEST FAILS: read its name as a sentence, find the REAL LIFE line, fix the rule in marketplaceView.js first.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { readShopParams, shopsHref, toShopApiQuery, pageHref, categoryIcon, kesWords, readMarketplaceParams, marketplaceHref, toApiQuery, cardView, shopCardView, toTownsApiQuery } from '../src/lib/marketplaceView.js';

// WHAT THIS IS: one product exactly as the marketplace API returns it.
const apiProduct = (extra = {}) => ({
  id: 'p1', name: 'Ankara wrap dress', price_cents: 280000, image_url: 'https://x/y.jpg',
  stock_label: 'in_stock', category: null,
  shop: { name: 'Amina Boutique', slug: 'amina-boutique', town: 'Nairobi', verified: true }, ...extra,
});

// REAL LIFE: a shopper opens a bare /products link and must get the default list.
test('an empty address gives no filters and newest first', () => {
  assert.deepEqual(readMarketplaceParams({}), { q: '', category: '', town: '', verified: false, sort: 'newest' });
});
// REAL LIFE: a pasted link with spaces must still search for the word.
test('search words are trimmed', () => {
  assert.equal(readMarketplaceParams({ q: '  dress ' }).q, 'dress');
});
// REAL LIFE: a hand-edited sort word must not give the shopper an API error page.
test('a sort word the API refuses becomes newest', () => {
  assert.equal(readMarketplaceParams({ sort: 'bogus' }).sort, 'newest');
});
// REAL LIFE: ?q=a&q=b arrives as an array; we do not guess which one was meant.
test('a word given twice is ignored', () => {
  assert.equal(readMarketplaceParams({ q: ['a', 'b'] }).q, '');
});
// REAL LIFE: junk words in a link must not travel to the API.
test('unknown words are ignored', () => {
  assert.deepEqual(toApiQuery({ evil: '1', q: 'dress' }), { q: 'dress' });
});
// REAL LIFE: the Newest chip must give a clean address with no ?sort=newest.
test('the default sort is left out of the address', () => {
  assert.equal(marketplaceHref('/explore', { q: 'dress', sort: 'newest' }), '/explore?q=dress');
});
// REAL LIFE: a chosen sort must survive in the shared link.
test('a chosen sort is kept in the address', () => {
  assert.equal(marketplaceHref('/explore', { sort: 'price_asc' }), '/explore?sort=price_asc');
});
// REAL LIFE: no filters means the plain page address.
test('no filters gives the bare path', () => {
  assert.equal(marketplaceHref('/explore', {}), '/explore');
});
// REAL LIFE: a buyer must see KES words, open the right product and never see a stock number.
test('a card shows KES words and links to the product on the same address', () => {
  const c = cardView(apiProduct());
  assert.equal(c.price, 'KES 2,800');
  assert.equal(c.href, '/shop/amina-boutique/p/p1');
  assert.equal(c.stockWord, null);
  assert.equal(c.verified, true);
});
// REAL LIFE: "Few left" nudges a buyer; plain stock must say nothing.
test('a low stock card says Few left', () => {
  assert.equal(cardView(apiProduct({ stock_label: 'low' })).stockWord, 'Few left');
});
// REAL LIFE: shop cards say "1 product", not "1 products".
test('shop cards count products in plain words', () => {
  assert.equal(shopCardView({ slug: 's', name: 'S', product_count: 1 }).countWords, '1 product');
  assert.equal(shopCardView({ slug: 's', name: 'S', product_count: 5 }).countWords, '5 products');
});
// REAL LIFE: cents with a remainder must still show exactly, never be rounded away.
test('money drops .00 only for whole shillings', () => {
  assert.equal(kesWords(280000), 'KES 2,800');
  assert.equal(kesWords(28050), 'KES 280.50');
  assert.equal(kesWords(-5), '');
});
// REAL LIFE: a category head office adds tomorrow must still get an icon, not a blank circle.
test('known categories get their icon and unknown ones get the grid', () => {
  assert.equal(categoryIcon('shoes'), 'shoe');
  assert.equal(categoryIcon('brand-new-thing'), 'layout-grid');
});
// REAL LIFE: Show more must keep the shopper's filters, or page 2 would be a different search.
test('Show more keeps the filters and adds the bookmark', () => {
  assert.equal(pageHref('/explore', { q: 'dress' }, 'abc'), '/explore?q=dress&cursor=abc');
  assert.equal(pageHref('/explore', {}, 'abc'), '/explore?cursor=abc');
  assert.equal(pageHref('/explore', { q: 'dress' }, ''), '/explore?q=dress');
});

// ---- (Week 30 Day 3, marketplace shops filters) ADDED tests for the shops words ----

// REAL LIFE: a bare /shops link must give the default list.
test('an empty shops address gives no filters and newest first', () => {
  assert.deepEqual(readShopParams({}), { q: '', category: '', town: '', verified: false, sort: 'newest' });
});
// REAL LIFE: the Verified only chip arrives as verified=1, and the town is not case sensitive.
test('shops words are cleaned: town lower-cased, verified only for 1, bad sort ignored', () => {
  const p = readShopParams({ q: ' shoe ', town: 'NAIROBI', verified: '1', sort: 'bogus' });
  assert.deepEqual(p, { q: 'shoe', category: '', town: 'nairobi', verified: true, sort: 'newest' });
  assert.equal(readShopParams({ verified: 'yes' }).verified, false);
  assert.equal(readShopParams({ sort: 'most_products' }).sort, 'most_products');
});
// REAL LIFE: chips must produce clean shareable addresses, and Show more must keep every filter.
test('shops addresses leave out defaults and keep filters with the bookmark', () => {
  assert.equal(shopsHref({}), '/shops');
  assert.equal(shopsHref({ q: 'shoe', verified: true, sort: 'newest' }), '/shops?q=shoe&verified=1');
  assert.equal(shopsHref({ category: 'shoes', sort: 'most_products' }, 'abc'), '/shops?category=shoes&sort=most_products&cursor=abc');
});
// REAL LIFE: only real words travel to the API, and the default sort needs no word.
test('the shops API query leaves out empty and default words', () => {
  assert.deepEqual(toShopApiQuery({ q: '', town: 'nairobi', verified: true, sort: 'newest' }, { limit: 12 }), { town: 'nairobi', verified: '1', limit: 12 });
});
// REAL LIFE: shop cards show up to three category tags and cope with an API that sent none.
test('a shop card shows up to 3 category names', () => {
  const cats = [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }].map((c) => ({ slug: c.name, name: c.name }));
  assert.deepEqual(shopCardView({ slug: 's', name: 'S', categories: cats }).categories, ['A', 'B', 'C']);
  assert.deepEqual(shopCardView({ slug: 's', name: 'S' }).categories, []);
});

// ---- (Week 30 Day 3, filters that scale) ADDED ----
// REAL LIFE: the town chips are counted for what the shopper typed, but never for the town itself or the sort,
// otherwise picking Nairobi would make every other town vanish from the chips.
test('the towns API query keeps the search word, category and verified switch only', () => {
  assert.deepEqual(toTownsApiQuery({ q: 'dress', category: 'womens-fashion', town: 'nairobi', verified: true, sort: 'most_products' }),
    { q: 'dress', category: 'womens-fashion', verified: '1' });
  assert.deepEqual(toTownsApiQuery({ town: 'nairobi', sort: 'newest' }), {});
  assert.deepEqual(toTownsApiQuery(), {});
});

// ---- (Week 31 Day 5, products page gets the same filters as the shops page) ADDED ----
// REAL LIFE: "Verified only" on Explore products. Only ?verified=1 may turn it on, or a stray word would hide products.
test('products: verified is on only for 1 and travels in the address and the API query', () => {
  assert.equal(readMarketplaceParams({ verified: '1' }).verified, true);
  for (const bad of ['true', '0', 'yes', '', ['1', '1']]) assert.equal(readMarketplaceParams({ verified: bad }).verified, false);
  assert.equal(marketplaceHref('/explore', { q: 'dress', verified: true }), '/explore?q=dress&verified=1');
  assert.equal(marketplaceHref('/explore', { q: 'dress', verified: false }), '/explore?q=dress');
  assert.equal(pageHref('/explore', { verified: true }, 'abc'), '/explore?verified=1&cursor=abc');
  assert.deepEqual(toApiQuery({ q: 'dress', verified: true }, { limit: 24 }), { q: 'dress', verified: '1', limit: 24 });
  assert.deepEqual(toApiQuery({ q: 'dress', verified: false }), { q: 'dress' });
});
