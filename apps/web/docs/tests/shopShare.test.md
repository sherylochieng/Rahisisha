**FILE: apps/web/tests/shopShare.test.mjs**

## RELATED FILES

- [apps/web/tests/shopShare.test.mjs](../../tests/shopShare.test.mjs) the file itself
- [apps/web/docs/tests/shopShare.test.md](shopShare.test.md) its guide
- [apps/web/src/lib/shopShare.js](../../src/lib/shopShare.js) the rule tested here

## WHY THIS FILE EXISTS

proves the shared shop link is always the clean shop address.

## WHY IMPORTANT

a wrong shared link sends customers to a page that does not exist.

## DANGER

plain node --test, imports must end in .js.

## WHAT IT SOLVES

catches double slashes or extra words in the shared link.

## HOW TO USE (worked example)

```js
cd apps/web && npm test
```

## LINE BY LINE

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { shopShareData } from '../src/lib/shopShare.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
test('the shared link is the origin plus /shop/<slug>', () => {
  const d = shopShareData('https://rahisishabiashara.com', 'aminas', 'Aminas Boutique');
  assert.equal(d.url, 'https://rahisishabiashara.com/shop/aminas');
  assert.equal(d.title, 'Aminas Boutique');
  assert.ok(d.text.includes('Aminas Boutique'));
});
test('a trailing slash on the origin is removed', () => {
  assert.equal(shopShareData('http://localhost:3000/', 'a', 'A').url, 'http://localhost:3000/shop/a');
});
```
REAL LIFE: the friend taps the link and lands on the shop. REAL LIFE: a trailing slash must not make a double slash.

## IF YOU ONLY READ THIS PART

a wrong shared link sends customers to a page that does not exist.

Use it like this: `cd apps/web && npm test`


## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| the shared link is the origin plus /shop/<slug> | the friend taps the link and lands on the shop. |
| a trailing slash on the origin is removed | a trailing slash must not make a double slash. |
