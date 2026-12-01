**FILE: apps/web/tests/shopTabs.test.mjs**

## RELATED FILES

- [apps/web/tests/shopTabs.test.mjs](../../tests/shopTabs.test.mjs) the file itself
- [src/lib/shopTabs.js](../../src/lib/shopTabs.js)
- [src/lib/shopParams.js](../../src/lib/shopParams.js)
- [src/lib/shopHref.js](../../src/lib/shopHref.js) (tested here); docs/tests/shopTabs.test.md (guide)

## WHY THIS FILE EXISTS

pins the tab and sort addresses and the way the address is read.

## DANGER

a wrong address opens the wrong tab, or drops the shopper's search.

## LINE BY LINE

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOP_TABS, SORT_CHIPS, shopTabHref, sortChipHref, categoryChipHref } from '../src/lib/shopTabs.js';
import { parseSort, parseSearch, parseTab, shopQuery } from '../src/lib/shopParams.js';
import { shopHref } from '../src/lib/shopHref.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
test('the tabs are Shop, About and Contact', () => {
  assert.deepEqual(SHOP_TABS.map((t) => t.key), ['shop', 'about', 'contact']);
  assert.deepEqual(SORT_CHIPS.map((c) => c.key), ['newest', 'price_asc', 'price_desc']);
});
test('the Shop tab is the plain address; the others carry ?tab=', () => {
  assert.equal(shopTabHref('aminas', 'shop'), '/shop/aminas');
  assert.equal(shopTabHref('aminas', 'about'), '/shop/aminas?tab=about');
  assert.equal(shopTabHref('aminas', 'contact'), '/shop/aminas?tab=contact');
});
test('a sort chip keeps the search and the category, and newest is left out', () => {
  assert.equal(sortChipHref('aminas', 'price_asc', { category: 'shoes', q: 'red' }), '/shop/aminas?category=shoes&q=red&sort=price_asc');
  assert.equal(sortChipHref('aminas', 'newest', { q: 'red' }), '/shop/aminas?q=red');
});
test('a category chip keeps the search and the sort', () => {
  assert.equal(categoryChipHref('aminas', 'shoes', { q: 'red', sort: 'price_desc' }), '/shop/aminas?category=shoes&q=red&sort=price_desc');
  assert.equal(categoryChipHref('aminas', null), '/shop/aminas');
});
test('parseSort, parseSearch and parseTab fall back safely', () => {
  assert.equal(parseSort('price_asc'), 'price_asc');
  assert.equal(parseSort('cheapest'), 'newest');
  assert.equal(parseSort(['price_asc']), 'newest');
  assert.equal(parseSearch('  red dress '), 'red dress');
  assert.equal(parseSearch('   '), null);
  assert.equal(parseSearch(['a', 'b']), null);
  assert.equal(parseSearch('x'.repeat(61)), null);
  assert.equal(parseTab('about'), 'about');
  assert.equal(parseTab('admin'), 'shop');
  assert.equal(parseTab(undefined), 'shop');
});
test('shopQuery and shopHref are unchanged when the new words are not used', () => {
  assert.equal(shopQuery({ category: 'shoes', cursor: 'abc' }), '?category=shoes&cursor=abc');
  assert.equal(shopHref('aminas', { category: 'shoes' }), '/shop/aminas?category=shoes');
  assert.equal(shopHref('aminas'), '/shop/aminas');
});
```
REAL LIFE: the tab bar always has the three signs, in order. REAL LIFE: the Shop tab link is the clean shop address. REAL LIFE: tapping a sort chip keeps what you searched and which category you were in. REAL LIFE: tapping a category chip keeps the search and the sort. REAL LIFE: a hand-edited address never crashes the page. REAL LIFE: old addresses (the owner's Products page) are written exactly as before.

## IF YOU ONLY READ THIS PART



Use it like this: ``

## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| the tabs are Shop, About and Contact | the tab bar always has the three signs, in order. |
| the Shop tab is the plain address; the others carry ?tab= | the Shop tab link is the clean shop address. |
| a sort chip keeps the search and the category, and newest is left out | tapping a sort chip keeps what you searched and which category you were in. |
| a category chip keeps the search and the sort | tapping a category chip keeps the search and the sort. |
| parseSort, parseSearch and parseTab fall back safely | a hand-edited address never crashes the page. |
| shopQuery and shopHref are unchanged when the new words are not used | old addresses (the owner's Products page) are written exactly as before. |

## ADDED (About and Contact page)

The Contact tab link is now `/shop/aminas?tab=about#contact`, and `parseTab('contact')` is `'about'`. The two matching assertions were changed on purpose.
