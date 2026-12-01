**FILE: apps/web/tests/shopCard.test.mjs**

## RELATED FILES

- [apps/web/tests/shopCard.test.mjs](../../tests/shopCard.test.mjs) the file itself
- [src/lib/shopCard.js](../../src/lib/shopCard.js) (tested here); docs/tests/shopCard.test.md (guide)

## WHY THIS FILE EXISTS

pins how a shop product becomes a card.

## DANGER

a wrong price or a missing "sold out" word misleads the shopper.

## LINE BY LINE

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { toShopCard } from '../src/lib/shopCard.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
const dress = { id: 'p1', name: 'Kitenge dress', price_cents: 150000, image_url: 'https://img/x.jpg', stock_label: 'in_stock', options: { variants: [] } };
```
WHAT THIS IS: a plain product as the API sends it.

```js
test('a plain product becomes a card with a KES price and its page address', () => {
  const card = toShopCard('aminas', dress);
  assert.equal(card.href, '/shop/aminas/p/p1');
  assert.equal(card.name, 'Kitenge dress');
  assert.match(card.price, /1,500/);
  assert.equal(card.from, false);
  assert.equal(card.soldOut, false);
  assert.equal(card.stockWord, '');
});
test('a sold-out product has the word and the flag', () => {
  const card = toShopCard('aminas', { ...dress, stock_label: 'sold_out' });
  assert.equal(card.soldOut, true);
  assert.notEqual(card.stockWord, '');
});
test('a low-stock product shows the few-left word', () => {
  assert.equal(toShopCard('aminas', { ...dress, stock_label: 'low' }).stockWord, 'Few left');
});
test('a product without a photo has no image address', () => {
  assert.equal(toShopCard('aminas', { ...dress, image_url: null }).imageUrl, null);
});
```
REAL LIFE: the price on the card is the price the product page shows. REAL LIFE: a sold-out dress says so and is dimmed. REAL LIFE: "Few left" shows as a sticker. REAL LIFE: no photo is allowed in a shop (the card draws a letter tile).

## IF YOU ONLY READ THIS PART



Use it like this: ``

## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| a plain product becomes a card with a KES price and its page address | the price on the card is the price the product page shows. |
| a sold-out product has the word and the flag | a sold-out dress says so and is dimmed. |
| a low-stock product shows the few-left word | "Few left" shows as a sticker. |
| a product without a photo has no image address | no photo is allowed in a shop (the card draws a letter tile). |
