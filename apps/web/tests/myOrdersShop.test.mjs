// FILE: apps/web/tests/myOrdersShop.test.mjs
// RELATED FILES: src/lib/myOrders.js (tested here); docs/tests/myOrdersShop.test.md (guide)
// WHY THIS FILE EXISTS: pins the rules of the shop's own orders page.
// DANGER: showing another shop's order inside a shop leaks the shopper's habits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rowsForShop, defaultShopTab, shopTabLabel } from '../src/lib/myOrders.js';

// WHAT THIS IS: three fake order rows from two shops.
const rows = [{ orderId: 'a', slug: 'aminas' }, { orderId: 'b', slug: 'brio' }, { orderId: 'c', slug: 'aminas' }];

// REAL LIFE: Aminas's page must show only Aminas's orders.
test('rowsForShop keeps only this shop\'s rows', () => {
  assert.deepEqual(rowsForShop(rows, 'aminas').map((r) => r.orderId), ['a', 'c']);
  assert.deepEqual(rowsForShop(rows, 'nobody'), []);
});
// REAL LIFE: no data yet must not crash the page.
test('rowsForShop copes with nothing', () => {
  assert.deepEqual(rowsForShop(undefined, 'aminas'), []);
  assert.deepEqual(rowsForShop([null], 'aminas'), []);
});
// REAL LIFE: an unpaid basket is what needs attention first.
test('defaultShopTab opens on baskets when something is unpaid, else orders', () => {
  assert.equal(defaultShopTab(2, 5), 'baskets');
  assert.equal(defaultShopTab(0, 5), 'orders');
  assert.equal(defaultShopTab(0, 0), 'orders');
});
// REAL LIFE: the tab says how many are waiting.
test('shopTabLabel shows a count only when there is one', () => {
  assert.equal(shopTabLabel('Baskets', 2), 'Baskets (2)');
  assert.equal(shopTabLabel('Orders', 0), 'Orders');
});
