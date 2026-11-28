// =============================================================================
// FILE: apps/api/tests/storefrontOptions.service.test.js   (Week 30 Day 3, Batch 4c-2a)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Proves the PUBLIC sizes-and-stock answer is correct AND private: it shows labels,
//   it never shows the raw stock number (except "left" when low), it groups rows
//   correctly, and it asks the database only once however many products there are.
//
// WHY IMPORTANT
//   This is the file that stands between a shop's private stock numbers and every
//   stranger on the internet. If someone later adds `stock` to the public answer, test 3
//   fails and the push is stopped.
//
// DANGER
//   Pure unit tests with a pretend database. They prove the shaping and the single query,
//   not row level security (that is the isolation test in step 4c-2b).
//
// WHAT IT SOLVES
//   Catches: a leaked number, a wrong label, a product with no sizes showing as sold out,
//   removed sizes appearing, sizes in the wrong order, and a query-per-product slowdown.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the contract (what a stranger receives), not the insides. The "exact keys" test
//   is a contract test: the public variant has exactly these keys and no others.
//
// RULES
//   1. No real database here.
//   2. One rule per test, named in plain words.
//
// PRACTICAL EXAMPLE
//   A size with 5 in stock is returned as { stock_label:'in_stock', left:null }: the 5 is
//   nowhere in the answer.
//
// WHERE USED
//   npm test -- storefrontOptions
//
// HOW TO USE
//   cd apps/api && npm test -- storefrontOptions     Expect: 8 passed.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
// =============================================================================
// row(...)                 = A READY-MADE DATABASE ROW so each test stays short.
// 1. product with no sizes = A PRODUCT THE OWNER NEVER COUNTED: still available.
// 2. labels and left       = EACH SIZE GETS ITS WORD; ONLY "LOW" SHOWS A NUMBER.
// 3. exact keys            = THE CONTRACT: these keys only, so no raw stock can sneak in.
// 4. two products          = TWO PARCELS, NOT ONE MIXED PILE.
// 5. overall label         = SOLD OUT ONLY WHEN EVERY SIZE IS.
// 6. price passes through  = A SIZE'S OWN PRICE (OR null) REACHES THE SHOPPER.
// 7. empty list            = NOTHING TO ASK, SO NO DATABASE TRIP.
// 8. one query             = ONE TRIP FOR MANY PRODUCTS, AND REMOVED SIZES LEFT OUT.
// =============================================================================

import { jest } from '@jest/globals';
import { shapePublicOptions, readPublicOptions } from '../src/services/storefrontOptions.service.js';

// A ready-made database row. Any field can be changed per test with `over`.
// Real life: a blank order form with the usual things filled in.
const row = (over = {}) => ({
  product_id: 'p1',
  option1_name: 'Size',
  option2_name: null,
  variant_id: 'v1',
  option1_value: 'M',
  option2_value: null,
  price_cents: null,
  stock: 5,
  ...over,
});

describe('storefrontOptions.service (Batch 4c-2a)', () => {
  // A product whose LEFT JOIN found no sizes: variant_id is null. It must look available.
  test('1. a product with no sizes is in stock, with an empty list', () => {
    const out = shapePublicOptions([
      row({ variant_id: null, option1_name: null, option1_value: null, stock: null }),
    ]);
    expect(out.get('p1')).toEqual({
      option1_name: null, option2_name: null, stock_label: 'in_stock', variants: [],
    });
  });

  // 3 left = low (number shown as `left`), 0 = sold out, 5 = in stock (number hidden).
  test('2. each size gets a label, and only "low" shows how many are left', () => {
    const out = shapePublicOptions([
      row({ variant_id: 'a', option1_value: 'S', stock: 3 }),
      row({ variant_id: 'b', option1_value: 'M', stock: 0 }),
      row({ variant_id: 'c', option1_value: 'L', stock: 5 }),
    ]);
    const v = out.get('p1').variants;
    expect(v.map((x) => x.stock_label)).toEqual(['low', 'sold_out', 'in_stock']);
    expect(v.map((x) => x.left)).toEqual([3, null, null]);
  });

  // The contract. If a developer adds `stock` to the public answer, this fails.
  test('3. a public size has exactly these keys and no raw stock', () => {
    const [variant] = shapePublicOptions([row({ stock: 9 })]).get('p1').variants;
    expect(Object.keys(variant).sort()).toEqual(
      ['id', 'left', 'option1_value', 'option2_value', 'price_cents', 'stock_label']
    );
    expect(variant).not.toHaveProperty('stock');
    // The number 9 appears nowhere in the whole answer.
    expect(JSON.stringify([...shapePublicOptions([row({ stock: 9 })])])).not.toMatch(/\b9\b/);
  });

  test('4. two products stay separate, and the order of sizes is kept', () => {
    const out = shapePublicOptions([
      row({ product_id: 'p1', variant_id: 'a', option1_value: 'S' }),
      row({ product_id: 'p1', variant_id: 'b', option1_value: 'M' }),
      row({ product_id: 'p2', variant_id: 'c', option1_value: 'L', option1_name: 'Pack' }),
    ]);
    expect(out.get('p1').variants.map((x) => x.option1_value)).toEqual(['S', 'M']);
    expect(out.get('p2').variants.map((x) => x.option1_value)).toEqual(['L']);
    expect(out.get('p2').option1_name).toBe('Pack');
  });

  test('5. the whole product is sold out only when every size is', () => {
    const allOut = shapePublicOptions([
      row({ variant_id: 'a', stock: 0 }), row({ variant_id: 'b', stock: 0 }),
    ]);
    expect(allOut.get('p1').stock_label).toBe('sold_out');
    const oneLeft = shapePublicOptions([
      row({ variant_id: 'a', stock: 0 }), row({ variant_id: 'b', stock: 1 }),
    ]);
    expect(oneLeft.get('p1').stock_label).toBe('low');
  });

  test('6. a size\'s own price (or null) reaches the shopper', () => {
    const out = shapePublicOptions([
      row({ variant_id: 'a', price_cents: 270000 }),
      row({ variant_id: 'b', option1_value: 'L', price_cents: null }),
    ]);
    expect(out.get('p1').variants.map((x) => x.price_cents)).toEqual([270000, null]);
  });

  test('7. an empty list of products needs no database trip', async () => {
    const db = { query: jest.fn() };
    const out = await readPublicOptions(db, []);
    expect(out.size).toBe(0);
    expect(db.query).not.toHaveBeenCalled();
  });

  // The "N+1" guard: 3 products must cost ONE query, and removed sizes are filtered out.
  test('8. many products cost ONE query, and removed sizes are left out', async () => {
    const db = { query: jest.fn(async () => ({ rows: [row()] })) };
    const out = await readPublicOptions(db, ['p1', 'p2', 'p3']);
    expect(db.query).toHaveBeenCalledTimes(1);
    const [sql, params] = db.query.mock.calls[0];
    expect(params).toEqual([['p1', 'p2', 'p3']]);        // the whole list, as one value
    expect(sql).toMatch(/v\.deleted_at IS NULL/);         // removed sizes never come back
    expect(out.get('p1').variants).toHaveLength(1);
  });
});
