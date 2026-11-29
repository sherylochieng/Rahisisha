// =============================================================================
// FILE: apps/web/tests/shareLinks.test.mjs   (Week 30 Day 3, Products page, step 2a)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/shareLinks.test.md  (its guide)
//   apps/web/src/lib/shareLinks.js  (the file under test)
//   apps/web/package.json  (npm test runs node --test)
//
// WHY THIS FILE EXISTS
//   Pins down the address that buyers open from the owner's WhatsApp message, and the exact sentence the owner sends.
//
// WHY IMPORTANT
//   This is how new buyers arrive. A broken link means the owner shares and nobody can open it.
//
// DANGER (what breaks without it)
//   Without it, a double slash, a missing slug or an unencoded & in a product name would silently cut or break the message on some phones.
//
// WHAT IT SOLVES
//   7 checks, one sentence each: the product link is the shop address plus the product page address; a shop address with a slash at the end does not give a double slash; missing pieces give null, never a broken link; odd characters in the product id are made safe ...
//
// SYSTEM DESIGN PRINCIPLE
//   Pure functions tested on plain strings; one source of truth for share text (DRY).
//
// RULES
//   Plain `node --test`; imports end in .js; each test has a REAL LIFE comment; fixtures have a WHAT THIS IS comment.
//
// PRACTICAL EXAMPLE
//   productShareUrl({ shopUrl:'https://brio.rahisishabiashara.com', slug:'brio', productId }) ends with /shop/brio/p/<id>.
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
//   cd apps/web ; node --test tests/shareLinks.test.mjs   (or npm test for the whole suite)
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

import { productShareUrl, shopShareText, productShareText, whatsappHref } from '../src/lib/shareLinks.js';
import { productHref } from '../src/lib/productHref.js';

const SHOP = 'https://brio.rahisishabiashara.com';

// REAL LIFE: the link the owner sends on WhatsApp must open THAT product for a buyer.
test('1. the product link is the shop address plus the product page address', () => {
  assert.equal(productShareUrl({ shopUrl: SHOP, slug: 'brio', productId: 'abc' }), `${SHOP}/shop/brio/p/abc`);
  assert.equal(productShareUrl({ shopUrl: SHOP, slug: 'brio', productId: 'abc' }), `${SHOP}${productHref('brio', 'abc')}`);
});

// REAL LIFE: a double slash can break the link on some phones.
test('2. a shop address with a slash at the end does not give a double slash', () => {
  assert.equal(productShareUrl({ shopUrl: `${SHOP}/`, slug: 'brio', productId: 'abc' }), `${SHOP}/shop/brio/p/abc`);
});

// REAL LIFE: while the shop address is unknown (a bad slug), sharing must switch off, not send a broken link.
test('3. missing pieces give null, never a broken link', () => {
  assert.equal(productShareUrl({ shopUrl: null, slug: 'brio', productId: 'abc' }), null);
  assert.equal(productShareUrl({ shopUrl: '', slug: 'brio', productId: 'abc' }), null);
  assert.equal(productShareUrl({ shopUrl: SHOP, slug: '', productId: 'abc' }), null);
  assert.equal(productShareUrl({ shopUrl: SHOP, slug: 'brio', productId: '' }), null);
  assert.equal(productShareUrl({}), null);
});

// REAL LIFE: odd characters in an id must not change where the link goes.
test('4. odd characters in the product id are made safe', () => {
  assert.equal(productShareUrl({ shopUrl: SHOP, slug: 'brio', productId: 'a b/c' }), `${SHOP}/shop/brio/p/a%20b%2Fc`);
});

// REAL LIFE: the dashboard card always said this sentence; moving it here must not change a word.
test('5. the shop sentence is the one the dashboard always used', () => {
  assert.equal(shopShareText('Brio', SHOP), `Visit Brio online: ${SHOP}`);
});

// REAL LIFE: this is what the owner would otherwise type by hand into WhatsApp.
test('6. the product sentence names the product, the shop and the link', () => {
  assert.equal(
    productShareText({ name: 'Red blouse', shopName: 'Brio', url: `${SHOP}/shop/brio/p/abc` }),
    `Have a look at Red blouse from Brio: ${SHOP}/shop/brio/p/abc`
  );
});

// REAL LIFE: & ? and accents in a product name must not cut the WhatsApp message short.
test('7. the WhatsApp link carries the whole message safely', () => {
  const text = 'Tea & Coffee, size S? é 100%';
  const href = whatsappHref(text);
  assert.ok(href.startsWith('https://wa.me/?text='));
  assert.equal(new URL(href).searchParams.get('text'), text);
  assert.ok(!href.slice('https://wa.me/?text='.length).includes('&'));
});
