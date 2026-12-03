// =============================================================================
// FILE: apps/web/tests/productVisibility.test.mjs   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/productVisibility.test.md ... its guide
//   apps/web/src/lib/productVisibility.js ........... the file under test
//
// WHY THIS FILE EXISTS
//   Proves the two switches: shop link and marketplace stay consistent and map to status and the marketplace flag.
// WHY IMPORTANT
//   A product saved as marketplace-on but draft contradicts the Products list switch.
// DANGER
//   Pure functions only: no network, no React. Imports end in .js so plain node --test can load them.
// HOW TO USE
//   cd apps/web && node --test tests/productVisibility.test.mjs
// WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE line, fix the lib file (not the test) unless the rule changed on purpose.
// SYSTEM DESIGN
//   Test layer for a lib file (functional core). Plain node --test.
// REUSE IN FUTURE PROJECTS
//   Copy the shape: one input object in, one plain answer out, one REAL LIFE line above each test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import { shopIsOn, pillFor, describeVisibility, switchShop, switchMarketplace, marketplaceNeeds } from '../src/lib/productVisibility.js';

// REAL LIFE: the Active badge follows the shop link.
test('shopIsOn is true only for active', () => {
  assert.equal(shopIsOn('active'), true);
  assert.equal(shopIsOn('draft'), false);
  assert.equal(shopIsOn('archived'), false);
});
test('pillFor gives Active green and Draft or Archived grey', () => {
  assert.deepEqual(pillFor('active'), { text: 'Active', tone: 'green' });
  assert.deepEqual(pillFor('draft'), { text: 'Draft', tone: 'grey' });
  assert.deepEqual(pillFor('archived'), { text: 'Archived', tone: 'grey' });
});
// REAL LIFE: marketplace on switches the shop link on by itself.
test('switchMarketplace(on) forces the shop link on', () => {
  assert.deepEqual(switchMarketplace({ status: 'draft', listInMarketplace: false }, true), { status: 'active', listInMarketplace: true });
});
// REAL LIFE: turning the marketplace off keeps the shop link.
test('switchMarketplace(off) only removes the listing', () => {
  assert.deepEqual(switchMarketplace({ status: 'active', listInMarketplace: true }, false), { status: 'active', listInMarketplace: false });
});
// REAL LIFE: hiding a dress from the shop link also removes it from the marketplace.
test('switchShop(off) turns the marketplace off too', () => {
  assert.deepEqual(switchShop({ status: 'active', listInMarketplace: true }, false), { status: 'draft', listInMarketplace: false });
});
test('switchShop(on) makes it active and keeps the marketplace flag', () => {
  assert.deepEqual(switchShop({ status: 'draft', listInMarketplace: false }, true), { status: 'active', listInMarketplace: false });
});
// REAL LIFE: an archived product was put away on purpose.
test('archived stays archived when the shop link is switched off', () => {
  assert.equal(switchShop({ status: 'archived', listInMarketplace: false }, false).status, 'archived');
});
test('switches do not change the object they are given', () => {
  const before = { status: 'active', listInMarketplace: true };
  switchShop(before, false);
  assert.deepEqual(before, { status: 'active', listInMarketplace: true });
});
test('describeVisibility words', () => {
  assert.equal(describeVisibility({ status: 'active', listInMarketplace: true }), 'Shop link and marketplace');
  assert.equal(describeVisibility({ status: 'active', listInMarketplace: false }), 'Shop link only');
  assert.equal(describeVisibility({ status: 'draft', listInMarketplace: false }), 'Draft, only you can see it');
  assert.equal(describeVisibility({ status: 'archived', listInMarketplace: false }), 'Archived, hidden but kept');
});
// REAL LIFE: the marketplace needs a photo, a price, a category and stock.
test('marketplaceNeeds lists what is missing', () => {
  assert.deepEqual(marketplaceNeeds({ photosCount: 0, priceOk: true, categoryId: '', hasStock: false }), ['a photo', 'a category', 'some stock']);
  assert.deepEqual(marketplaceNeeds({ photosCount: 1, priceOk: true, categoryId: 'c1', hasStock: true }), []);
});
