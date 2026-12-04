// =============================================================================
// FILE: apps/api/tests/variants.movements.test.js   (Week 30 Day 5, Batch C1: stock history from the product form)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/variants.movements.test.md
//   Tests:    apps/api/src/services/variants.service.js (the new history writes), apps/api/src/services/stockMovements.service.js (recordMovement)
//   Helpers:  apps/api/tests/helpers/stockPageKit.js, apps/api/tests/helpers/categoryKit.js
//   Siblings: apps/api/tests/variants.routes.test.js (the same endpoint, before this feature), apps/api/tests/stock.routes.test.js
//
// WHY THIS FILE EXISTS: when the owner changes a stock number in the product form, the change must appear in the stock history
//   ("+4, changed in the product form"), or the history has holes and "why is it 3?" has no answer.
// WHY IMPORTANT / DANGER: the number and its history line are saved together. A form save that changes stock without a line breaks
//   the audit trail; a line written for an unchanged number is noise.
// WHERE USED: cd apps/api && npm test -- variants.movements      Expect: 5 passed.
// WHEN SOMETHING GOES WRONG
//   - Test 1 fails: new sizes no longer write their starting stock.
//   - Test 2 fails: editing a number no longer writes the difference.
//   - Test 3 fails: an unchanged save writes lines (noise) or a zero-stock size writes a line.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { makeShopProduct, historyOf } from './helpers/stockPageKit.js';

dotenv.config();

let cookie;

beforeAll(async () => {
  ({ cookie } = await signupTestShop('VariantMoves'));
});

// put(productId, rows): save the sizes table as the owner. rows = [{ id?, updatedAt?, label, stock }].
const put = (productId, rows) =>
  request(app).put(`/v1/products/${productId}/variants`).set('Cookie', cookie).send({
    option1Name: 'Size',
    variants: rows.map((r) => ({ id: r.id, updatedAt: r.updatedAt, option1Value: r.label, stock: r.stock })),
  });
// asRows(variants): the rows the API sent back, turned into the shape put() wants, so a test can change one number.
const asRows = (variants, change = {}) =>
  variants.map((v) => ({ id: v.id, updatedAt: v.updated_at, label: v.option1_value, stock: change[v.option1_value] ?? v.stock }));
// lines(productId): the history as [type, quantity, note] from oldest to newest.
const lines = async (productId) =>
  (await historyOf(cookie, productId)).body.data.items.slice().reverse().map((i) => [i.type, i.quantity, i.note]);

describe('the product form writes the stock history', () => {
  // REAL LIFE: Amina adds a dress with M 3 and L 5. The history opens with those two starting numbers.
  test('1. new sizes with stock write their starting stock', async () => {
    const p = await makeShopProduct(cookie, 'Floral dress', [{ label: 'M', stock: 3 }, { label: 'L', stock: 5 }]);
    expect(await lines(p.productId)).toEqual([
      ['adjustment', 3, 'Starting stock when the size was added'],
      ['adjustment', 5, 'Starting stock when the size was added'],
    ]);
  });

  // REAL LIFE: she counts 7 on the shelf, not 3, and corrects M in the form. The history says +4.
  test('2. changing a number writes the difference (+4, then -2)', async () => {
    const p = await makeShopProduct(cookie, 'Wrap skirt', [{ label: 'M', stock: 3 }]);
    const up = await put(p.productId, asRows(p.variants, { M: 7 }));
    expect(up.status).toBe(200);
    const down = await put(p.productId, asRows(up.body.data.variants, { M: 5 }));
    expect(down.status).toBe(200);
    expect(await lines(p.productId)).toEqual([
      ['adjustment', 3, 'Starting stock when the size was added'],
      ['adjustment', 4, 'Changed in the product form'],
      ['adjustment', -2, 'Changed in the product form'],
    ]);
  });

  // REAL LIFE: she only fixes a price and saves. No stock changed, so no history line (no noise).
  test('3. an unchanged save and a size that starts at 0 write nothing', async () => {
    const p = await makeShopProduct(cookie, 'Silk scarf', [{ label: 'One', stock: 0 }]);
    expect(await lines(p.productId)).toEqual([]);
    const same = await put(p.productId, asRows(p.variants));
    expect(same.status).toBe(200);
    expect(await lines(p.productId)).toEqual([]);
  });

  // REAL LIFE: removing a size does not rewrite the past; its lines stay in the history.
  test('4. removing a size keeps its earlier lines', async () => {
    const p = await makeShopProduct(cookie, 'Linen shirt', [{ label: 'M', stock: 2 }, { label: 'L', stock: 4 }]);
    const keepM = asRows(p.variants).filter((r) => r.label === 'M');
    expect((await put(p.productId, keepM)).status).toBe(200);
    const history = await lines(p.productId);
    expect(history).toHaveLength(2);
  });

  // REAL LIFE: the history shows which size each line was for (M or L).
  test('5. each line says which size it belongs to', async () => {
    const p = await makeShopProduct(cookie, 'Maxi dress', [{ label: 'M', stock: 1 }, { label: 'L', stock: 2 }]);
    const items = (await historyOf(cookie, p.productId)).body.data.items;
    expect(items.map((i) => i.sizeLabel).sort()).toEqual(['L', 'M']);
  });
});
