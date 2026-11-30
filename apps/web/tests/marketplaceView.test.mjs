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
import { pageHref, categoryIcon, kesWords, readMarketplaceParams, marketplaceHref, toApiQuery, cardView, shopCardView } from '../src/lib/marketplaceView.js';

// WHAT THIS IS: one product exactly as the marketplace API returns it.
const apiProduct = (extra = {}) => ({
  id: 'p1', name: 'Ankara wrap dress', price_cents: 280000, image_url: 'https://x/y.jpg',
  stock_label: 'in_stock', category: null,
  shop: { name: 'Amina Boutique', slug: 'amina-boutique', town: 'Nairobi', verified: true }, ...extra,
});

// REAL LIFE: a shopper opens a bare /products link and must get the default list.
test('an empty address gives no filters and newest first', () => {
  assert.deepEqual(readMarketplaceParams({}), { q: '', category: '', town: '', sort: 'newest' });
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
