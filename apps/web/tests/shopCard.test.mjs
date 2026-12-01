// FILE: apps/web/tests/shopCard.test.mjs
// RELATED FILES: src/lib/shopCard.js (tested here); docs/tests/shopCard.test.md (guide)
// WHY THIS FILE EXISTS: pins how a shop product becomes a card.
// DANGER: a wrong price or a missing "sold out" word misleads the shopper.
import test from 'node:test';
import assert from 'node:assert/strict';
import { toShopCard } from '../src/lib/shopCard.js';

// WHAT THIS IS: a plain product as the API sends it.
const dress = { id: 'p1', name: 'Kitenge dress', price_cents: 150000, image_url: 'https://img/x.jpg', stock_label: 'in_stock', options: { variants: [] } };

// REAL LIFE: the price on the card is the price the product page shows.
test('a plain product becomes a card with a KES price and its page address', () => {
  const card = toShopCard('aminas', dress);
  assert.equal(card.href, '/shop/aminas/p/p1');
  assert.equal(card.name, 'Kitenge dress');
  assert.match(card.price, /1,500/);
  assert.equal(card.from, false);
  assert.equal(card.soldOut, false);
  assert.equal(card.stockWord, '');
});
// REAL LIFE: a sold-out dress says so and is dimmed.
test('a sold-out product has the word and the flag', () => {
  const card = toShopCard('aminas', { ...dress, stock_label: 'sold_out' });
  assert.equal(card.soldOut, true);
  assert.notEqual(card.stockWord, '');
});
// REAL LIFE: "Few left" shows as a sticker.
test('a low-stock product shows the few-left word', () => {
  assert.equal(toShopCard('aminas', { ...dress, stock_label: 'low' }).stockWord, 'Few left');
});
// REAL LIFE: no photo is allowed in a shop (the card draws a letter tile).
test('a product without a photo has no image address', () => {
  assert.equal(toShopCard('aminas', { ...dress, image_url: null }).imageUrl, null);
});
