// =============================================================================
// FILE: apps/web/tests/shopFeatured.test.mjs   (Week 30 Day 3, About and Contact page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/shopFeatured.test.md   its guide
//   apps/web/src/lib/shopFeatured.js   the rules tested here
// WHY THIS FILE EXISTS: proves the About cards are built safely from the API aisles.
// WHY IMPORTANT: these small rules decide what shoppers see on the shop's About and Contact page.
// DANGER: plain node --test, imports must end in .js.
// WHAT IT SOLVES: catches a broken rule before the page does.
// HOW TO USE: cd apps/web && npm test
// WHEN A TEST FAILS: read the name as a sentence; the REAL LIFE line says who is hurt.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { toCategoryCards, countLabel, MAX_CARDS } from '../src/lib/shopFeatured.js';

// REAL LIFE: "1 item" and "12 items" read like a person wrote them.
test('countLabel says 1 item or N items', () => {
  assert.equal(countLabel(1), '1 item');
  assert.equal(countLabel(12), '12 items');
  assert.equal(countLabel(undefined), '0 items');
});
// REAL LIFE: each card leads to its own shelf and shrinks the photo.
test('toCategoryCards builds the link, the count and a small cover', () => {
  const cards = toCategoryCards('aminas', [{ slug: 'dresses', name: 'Dresses', count: 3, cover: 'https://res.cloudinary.com/x/image/upload/v1/a.jpg' }]);
  assert.equal(cards[0].href, '/shop/aminas?category=dresses');
  assert.equal(cards[0].countText, '3 items');
  assert.ok(cards[0].cover.includes('c_limit,w_600'));
});
// REAL LIFE: an aisle with no photo still shows a card.
test('a missing cover is null, not a crash', () => {
  assert.equal(toCategoryCards('a', [{ slug: 's', name: 'S', count: 1, cover: null }])[0].cover, null);
});
// REAL LIFE: a bad answer from the server shows fewer cards, never an error page.
test('junk input gives no cards, and there are at most six', () => {
  assert.deepEqual(toCategoryCards('a', undefined), []);
  assert.deepEqual(toCategoryCards('a', [null, { slug: 'x' }, { name: 'y' }]), []);
  const many = Array.from({ length: 10 }, (_, i) => ({ slug: `s${i}`, name: `N${i}`, count: 1 }));
  assert.equal(MAX_CARDS, 6);
  assert.equal(toCategoryCards('a', many).length, 6);
});
