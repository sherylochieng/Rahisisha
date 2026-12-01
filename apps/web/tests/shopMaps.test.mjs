// =============================================================================
// FILE: apps/web/tests/shopMaps.test.mjs   (Week 30 Day 3, About and Contact page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/shopMaps.test.md   its guide
//   apps/web/src/lib/shopMaps.js   the rule tested here
// WHY THIS FILE EXISTS: proves the Open in Maps link is built safely and left out for online shops.
// WHY IMPORTANT: these small rules decide what shoppers see on the shop's About and Contact page.
// DANGER: plain node --test, imports must end in .js.
// WHAT IT SOLVES: catches a broken rule before the page does.
// HOW TO USE: cd apps/web && npm test
// WHEN A TEST FAILS: read the name as a sentence; the REAL LIFE line says who is hurt.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { mapsHref } from '../src/lib/shopMaps.js';

// REAL LIFE: a shopper taps Open in Maps and lands on the shop's town.
test('mapsHref searches the shop name and town, encoded', () => {
  assert.equal(mapsHref({ name: 'Amina & Sons', town: 'Kitengela' }), 'https://www.google.com/maps/search/?api=1&query=Amina%20%26%20Sons%2C%20Kitengela');
});
// REAL LIFE: an online-only shop has no town, so no map link is drawn.
test('mapsHref gives empty text without a town', () => {
  assert.equal(mapsHref({ name: 'Online', town: '' }), '');
  assert.equal(mapsHref({ name: 'Online' }), '');
  assert.equal(mapsHref(), '');
});
