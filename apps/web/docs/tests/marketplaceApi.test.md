**FILE: apps/web/tests/marketplaceApi.test.mjs**

## RELATED FILES

- [apps/web/docs/tests/marketplaceApi.test.md](marketplaceApi.test.md) (its guide)
- [apps/web/src/lib/marketplaceApi.js](../../src/lib/marketplaceApi.js) (the file under test)

## WHY THIS FILE EXISTS

Pins the address rules of the marketplace API caller.

## WHY IMPORTANT

A wrong address means an empty marketplace with no error shown.

## DANGER

Without it a stray empty word (q=) could reach the API and be refused.

## WHAT IT SOLVES

3 checks: empty words are dropped, words are kept in order, no words means no question mark.

## SYSTEM DESIGN PRINCIPLE

Test the pure address writer; the network part is a thin shell.

## HOW TO USE

cd apps/web && npm test

## WHEN A TEST FAILS

Read the test name as a sentence, then fix marketplaceUrl first.

## LINE BY LINE (each piece of code, then its explanation)

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { marketplaceUrl } from '../src/lib/marketplaceApi.js';
```
Plain code: it follows from the explanation above it.

```js
const API = 'https://api.example.com/v1';
```
WHAT THIS IS: a fixed API address that ends in /v1, like the real NEXT_PUBLIC_API_URL, so the tests do not depend on the environment.

```js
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
```
REAL LIFE: an empty search box must not send q= to the API (it would be refused).

```js
test('the shops search address carries the filters', () => {
  assert.equal(marketplaceUrl('/shops/search', { q: 'shoe', verified: '1', sort: '', cursor: 'abc' }, API),
    'https://api.example.com/v1/marketplace/shops/search?q=shoe&verified=1&cursor=abc');
});
```
---- (Week 30 Day 3, marketplace shops filters) ADDED ---- REAL LIFE: the shops search address carries every filter and the bookmark, with nothing empty.

## WHEN SOMETHING GOES WRONG, RECAP

Read the test name as a sentence, then fix marketplaceUrl first.

## IF YOU ONLY READ THIS PART

Pins the address rules of the marketplace API caller.

cd apps/web && npm test

## ADDED (Week 30 Day 3, filters that scale)

| Test | Who is hurt if it fails | Urgency | Fix first |
|---|---|---|---|
| the towns address carries the search words and stays clean without them | Town counts stop following the search, or an empty question mark is sent | Medium | `marketplaceUrl` in `marketplaceApi.js` |

REAL LIFE: `/shops/towns?q=dress&verified=1` must carry the words, and `/shops/towns` with no words must stay clean.
