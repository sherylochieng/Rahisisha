**FILE: apps/web/tests/shopFeatured.test.mjs**

## RELATED FILES

- [apps/web/tests/shopFeatured.test.mjs](../../tests/shopFeatured.test.mjs) the file itself
- [apps/web/docs/tests/shopFeatured.test.md](shopFeatured.test.md) its guide
- [apps/web/src/lib/shopFeatured.js](../../src/lib/shopFeatured.js) the rules tested here

## WHY THIS FILE EXISTS

proves the About cards are built safely from the API aisles.

## WHY IMPORTANT

these small rules decide what shoppers see on the shop's About and Contact page.

## DANGER

plain node --test, imports must end in .js.

## WHAT IT SOLVES

catches a broken rule before the page does.

## HOW TO USE (worked example)

```js
cd apps/web && npm test
```

## LINE BY LINE

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { toCategoryCards, countLabel, MAX_CARDS } from '../src/lib/shopFeatured.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
test('countLabel says 1 item or N items', () => {
  assert.equal(countLabel(1), '1 item');
  assert.equal(countLabel(12), '12 items');
  assert.equal(countLabel(undefined), '0 items');
});
test('toCategoryCards builds the link, the count and a small cover', () => {
  const cards = toCategoryCards('aminas', [{ slug: 'dresses', name: 'Dresses', count: 3, cover: 'https://res.cloudinary.com/x/image/upload/v1/a.jpg' }]);
  assert.equal(cards[0].href, '/shop/aminas?category=dresses');
  assert.equal(cards[0].countText, '3 items');
  assert.ok(cards[0].cover.includes('c_limit,w_600'));
});
test('a missing cover is null, not a crash', () => {
  assert.equal(toCategoryCards('a', [{ slug: 's', name: 'S', count: 1, cover: null }])[0].cover, null);
});
test('junk input gives no cards, and there are at most six', () => {
  assert.deepEqual(toCategoryCards('a', undefined), []);
  assert.deepEqual(toCategoryCards('a', [null, { slug: 'x' }, { name: 'y' }]), []);
  const many = Array.from({ length: 10 }, (_, i) => ({ slug: `s${i}`, name: `N${i}`, count: 1 }));
  assert.equal(toCategoryCards('a', many).length, MAX_CARDS);
});
```
REAL LIFE: "1 item" and "12 items" read like a person wrote them. REAL LIFE: each card leads to its own shelf and shrinks the photo. REAL LIFE: an aisle with no photo still shows a card. REAL LIFE: a bad answer from the server shows fewer cards, never an error page.

## IF YOU ONLY READ THIS PART

these small rules decide what shoppers see on the shop's About and Contact page.

Use it like this: `cd apps/web && npm test`


## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| countLabel says 1 item or N items | "1 item" and "12 items" read like a person wrote them. |
| toCategoryCards builds the link, the count and a small cover | each card leads to its own shelf and shrinks the photo. |
| a missing cover is null, not a crash | an aisle with no photo still shows a card. |
| junk input gives no cards, and there are at most six | a bad answer from the server shows fewer cards, never an error page. |
