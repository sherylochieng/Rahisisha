**FILE: apps/web/tests/shopMaps.test.mjs**

## RELATED FILES

- [apps/web/tests/shopMaps.test.mjs](../../tests/shopMaps.test.mjs) the file itself
- [apps/web/docs/tests/shopMaps.test.md](shopMaps.test.md) its guide
- [apps/web/src/lib/shopMaps.js](../../src/lib/shopMaps.js) the rule tested here

## WHY THIS FILE EXISTS

proves the Open in Maps link is built safely and left out for online shops.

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
import { mapsHref } from '../src/lib/shopMaps.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
test('mapsHref searches the shop name and town, encoded', () => {
  assert.equal(mapsHref({ name: 'Amina & Sons', town: 'Kitengela' }), 'https://www.google.com/maps/search/?api=1&query=Amina%20%26%20Sons%2C%20Kitengela');
});
test('mapsHref gives empty text without a town', () => {
  assert.equal(mapsHref({ name: 'Online', town: '' }), '');
  assert.equal(mapsHref({ name: 'Online' }), '');
  assert.equal(mapsHref(), '');
});
```
REAL LIFE: a shopper taps Open in Maps and lands on the shop's town. REAL LIFE: an online-only shop has no town, so no map link is drawn.

## IF YOU ONLY READ THIS PART

these small rules decide what shoppers see on the shop's About and Contact page.

Use it like this: `cd apps/web && npm test`


## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| mapsHref searches the shop name and town, encoded | a shopper taps Open in Maps and lands on the shop's town. |
| mapsHref gives empty text without a town | an online-only shop has no town, so no map link is drawn. |
