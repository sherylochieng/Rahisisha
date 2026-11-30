// =============================================================================
// FILE: apps/web/tests/marketplaceApi.test.mjs   (Week 30 Day 3, marketplace pages, batch 1)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/marketplaceApi.test.md  (its guide)
//   apps/web/src/lib/marketplaceApi.js  (the file under test)
//
// WHY THIS FILE EXISTS
//   Pins the address rules of the marketplace API caller.
//
// WHY IMPORTANT
//   A wrong address means an empty marketplace with no error shown.
//
// DANGER
//   Without it a stray empty word (q=) could reach the API and be refused.
//
// WHAT IT SOLVES
//   3 checks: empty words are dropped, words are kept in order, no words means no question mark.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure address writer; the network part is a thin shell.
//
// HOW TO USE
//   cd apps/web && npm test
//
// WHEN A TEST FAILS
//   Read the test name as a sentence, then fix marketplaceUrl first.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { marketplaceUrl } from '../src/lib/marketplaceApi.js';

// WHAT THIS IS: a fixed API address that ends in /v1, like the real NEXT_PUBLIC_API_URL, so the tests do not depend on the environment.
const API = 'https://api.example.com/v1';

// REAL LIFE: an empty search box must not send q= to the API (it would be refused).
test('empty and missing words are left out of the address', () => {
  assert.equal(marketplaceUrl('/products', { q: '', category: undefined, limit: 8 }, API),
    'https://api.example.com/v1/marketplace/products?limit=8');
});
// REAL LIFE: a normal search keeps its words.
test('given words are written into the address', () => {
  assert.equal(marketplaceUrl('/products', { q: 'dress', sort: 'price_asc' }, API),
    'https://api.example.com/v1/marketplace/products?q=dress&sort=price_asc');
});
// REAL LIFE: categories has no filters, so the address is clean.
test('no words means no question mark', () => {
  assert.equal(marketplaceUrl('/categories', {}, API), 'https://api.example.com/v1/marketplace/categories');
});
// REAL LIFE: the real setting already ends in /v1. Adding /v1 again once made every marketplace list empty.
test('the version part of the address appears exactly once', () => {
  const url = marketplaceUrl('/products', {}, API);
  assert.equal(url.split('/v1').length - 1, 1);
});

// ---- (Week 30 Day 3, marketplace shops filters) ADDED ----
// REAL LIFE: the shops search address carries every filter and the bookmark, with nothing empty.
test('the shops search address carries the filters', () => {
  assert.equal(marketplaceUrl('/shops/search', { q: 'shoe', verified: '1', sort: '', cursor: 'abc' }, API),
    'https://api.example.com/v1/marketplace/shops/search?q=shoe&verified=1&cursor=abc');
});

// ---- (Week 30 Day 3, filters that scale) ADDED ----
// REAL LIFE: the towns address carries the search word so the chip counts follow it, and stays clean without one.
test('the towns address carries the search words and stays clean without them', () => {
  assert.equal(marketplaceUrl('/shops/towns', { q: 'dress', verified: '1' }, API),
    'https://api.example.com/v1/marketplace/shops/towns?q=dress&verified=1');
  assert.equal(marketplaceUrl('/shops/towns', {}, API), 'https://api.example.com/v1/marketplace/shops/towns');
});
