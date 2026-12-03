// FILE: apps/web/tests/myOrderInfo.test.mjs   (Week 30 Day 4, My orders: item names, order number, message and search)
// RELATED FILES: src/lib/myOrderInfo.js (tested here); src/lib/deliveryMessage.js (shortOrderRef); src/lib/marketplaceView.js (kesWords); docs/tests/myOrderInfo.test.md (guide)
// WHY THIS FILE EXISTS: pins the words on the My orders card, the order number, the ready-typed WhatsApp message and the search rules.
// DANGER: a wrong order number or code in the message makes the owner look up the wrong order; a search that matches too much or too little hides a shopper's order.
// HOW TO USE: cd apps/web && node --test tests/myOrderInfo.test.mjs
// WHEN SOMETHING GOES WRONG: read the test name as a sentence, find its REAL LIFE line, fix that rule in src/lib/myOrderInfo.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { itemsLabel, orderNumber, shopperMessage, searchRows, showSearch, SEARCH_MIN_ROWS } from '../src/lib/myOrderInfo.js';

// WHAT THIS IS: a paid order row as the My orders page builds it.
const PAID = {
  orderId: 'a41f2c9e-1111-4222-8333-444455556666',
  slug: 'aminas',
  shopName: "Amina's Boutique",
  totalCents: 150000,
  itemsText: 'ankara top × 1',
  receipt: 'UL36I4MJ5P',
  state: 'paid',
};

// REAL LIFE: the card shows what was bought instead of "1 item".
test('itemsLabel writes name × quantity, with a size when there is one', () => {
  assert.equal(itemsLabel([{ name: 'ankara top', quantity: 1 }]), 'ankara top × 1');
  assert.equal(itemsLabel([{ name: 'polo', variantLabel: 'M', quantity: 2 }]), 'polo (M) × 2');
});

// REAL LIFE: a big basket must not make a huge line on a small phone card.
test('itemsLabel shows three lines then "+N more"', () => {
  const lines = ['a', 'b', 'c', 'd', 'e'].map((name) => ({ name, quantity: 1 }));
  assert.equal(itemsLabel(lines), 'a × 1, b × 1, c × 1, +2 more');
});

// REAL LIFE: odd data from storage must not break the card.
test('itemsLabel survives junk, missing names and bad quantities', () => {
  assert.equal(itemsLabel(null), '');
  assert.equal(itemsLabel([{ quantity: 2 }, null, { name: '   ' }]), '');
  assert.equal(itemsLabel([{ name: 'soda', quantity: 0 }]), 'soda × 1');
});

// REAL LIFE: a very long product name is cut so the saved text and the link stay small.
test('itemsLabel cuts a long name and the whole text', () => {
  const out = itemsLabel([{ name: 'x'.repeat(100), quantity: 1 }]);
  assert.ok(out.length <= 160);
  assert.ok(out.startsWith('x'.repeat(40)));
  assert.ok(!out.startsWith('x'.repeat(41)));
});

// REAL LIFE: the shopper and the owner must read the same number off the card.
test('orderNumber is the first six characters of the order id, upper case', () => {
  assert.equal(orderNumber(PAID.orderId), 'A41F2C');
  assert.equal(orderNumber(undefined), '');
});

// REAL LIFE: the message the shopper sends to confirm one order.
test('shopperMessage for a paid order has the shop, name, order number, items, amount and M-Pesa code', () => {
  assert.equal(
    shopperMessage({ row: PAID, name: 'Wanjiru' }),
    "Hi Amina's Boutique, this is Wanjiru. About my order A41F2C: ankara top × 1, KES 1,500. M-Pesa code: UL36I4MJ5P."
  );
});

// REAL LIFE: a shopper who never typed a name still sends a clean message.
test('shopperMessage leaves the name out when there is none', () => {
  const msg = shopperMessage({ row: PAID, name: '' });
  assert.ok(msg.startsWith("Hi Amina's Boutique, about my order A41F2C"));
  assert.ok(!msg.includes('this is'));
});

// REAL LIFE: an unpaid order must not pretend to have a code; the owner is told why.
test('shopperMessage says "Payment not confirmed yet." for an order that is not paid', () => {
  const msg = shopperMessage({ row: { ...PAID, state: 'waiting', receipt: '' } });
  assert.ok(msg.endsWith('Payment not confirmed yet.'));
  assert.ok(!msg.includes('M-Pesa code'));
});

// REAL LIFE: an order saved before item names were kept still produces a good message.
test('shopperMessage works without item names', () => {
  const msg = shopperMessage({ row: { ...PAID, itemsText: '' }, name: 'Wanjiru' });
  assert.ok(msg.includes('this is Wanjiru. About my order A41F2C: KES 1,500.'));
});

// REAL LIFE: the shopper types any of the four things she remembers about the order.
test('searchRows finds by shop name, item name, order number (with or without #) and M-Pesa code, in any letter case', () => {
  const other = { ...PAID, orderId: 'b99e00aa-0000-4000-8000-000000000000', slug: 'tree', shopName: 'Tree Shop', itemsText: 'polo × 2', receipt: 'QK12ZZ99AB' };
  const rows = [PAID, other];
  assert.deepEqual(searchRows(rows, 'amina'), [PAID]);
  assert.deepEqual(searchRows(rows, 'POLO'), [other]);
  assert.deepEqual(searchRows(rows, 'a41f2c'), [PAID]);
  assert.deepEqual(searchRows(rows, '#A41F2C'), [PAID]);
  assert.deepEqual(searchRows(rows, 'ul36i4mj5p'), [PAID]);
  assert.deepEqual(searchRows(rows, 'nothing-like-this'), []);
});

// REAL LIFE: clearing the box must bring every order back.
test('searchRows with an empty or blank search returns every row', () => {
  const rows = [PAID, { ...PAID, orderId: 'c1' }];
  assert.equal(searchRows(rows, '').length, 2);
  assert.equal(searchRows(rows, '   ').length, 2);
  assert.deepEqual(searchRows(null, 'x'), []);
});

// REAL LIFE: a shopper with one or two orders should not see a search box.
test('showSearch is true only from five orders', () => {
  assert.equal(SEARCH_MIN_ROWS, 5);
  assert.equal(showSearch(new Array(4).fill(PAID)), false);
  assert.equal(showSearch(new Array(5).fill(PAID)), true);
  assert.equal(showSearch(null), false);
});
