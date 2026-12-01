// =============================================================================
// FILE: apps/web/tests/shopShare.test.mjs   (Week 30 Day 3, shop header)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/shopShare.test.md   its guide
//   apps/web/src/lib/shopShare.js           the rule tested here
//
// WHY THIS FILE EXISTS: proves the shared shop link is always the clean shop address.
// WHY IMPORTANT: a wrong shared link sends customers to a page that does not exist.
// DANGER: plain node --test, imports must end in .js.
// WHAT IT SOLVES: catches double slashes or extra words in the shared link.
// HOW TO USE: cd apps/web && npm test
// WHEN A TEST FAILS: read the name as a sentence; the REAL LIFE line says who is hurt.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { shopShareData } from '../src/lib/shopShare.js';

// REAL LIFE: the friend taps the link and lands on the shop.
test('the shared link is the origin plus /shop/<slug>', () => {
  const d = shopShareData('https://rahisishabiashara.com', 'aminas', 'Aminas Boutique');
  assert.equal(d.url, 'https://rahisishabiashara.com/shop/aminas');
  assert.equal(d.title, 'Aminas Boutique');
  assert.ok(d.text.includes('Aminas Boutique'));
});
// REAL LIFE: a trailing slash must not make a double slash.
test('a trailing slash on the origin is removed', () => {
  assert.equal(shopShareData('http://localhost:3000/', 'a', 'A').url, 'http://localhost:3000/shop/a');
});
