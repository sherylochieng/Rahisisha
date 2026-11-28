// =============================================================================
// FILE: apps/api/tests/products.stock.test.js   (Week 30 Day 3, Batch 4c-3a)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   End-to-end proof (real database, real API) that the OWNER's Products list now
//   carries stock_label, stock_total and sizes_count on every product.
//
// WHY IMPORTANT
//   This is what the owner reads to decide what to restock. It also proves a second
//   shop's stock never shows in the first shop's list.
//
// DANGER
//   Writes real rows (a throw-away shop). Other suites share the database, so this file
//   finds its own products BY NAME and never counts the whole list.
//
// WHAT IT SOLVES
//   Proves: labels and totals for products with sizes, "in stock, no number" for a
//   product without sizes, a plain stock-number product, removed sizes ignored, the
//   list keeping its old fields, and shop isolation.
//
// SYSTEM DESIGN PRINCIPLE
//   "Each test file builds its own world": own shops, own products, found by name.
//
// RULES
//   1. NEVER assert on the whole list length (sample products exist).
//   2. Sizes are saved through the real PUT /v1/products/:id/variants endpoint, so the
//      test also proves the two features work together.
//
// PRACTICAL EXAMPLE
//   A dress with S=3, M=0, L=4 shows in the list as: in_stock, total 7, 3 sizes.
//
// WHERE USED
//   npm test -- products.stock
//
// HOW TO USE
//   cd apps/api && npm test -- products.stock     Expect: 6 passed.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
// beforeAll        = BUILD TWO SHOPS. Shop A gets four products, shop B gets one with stock.
// listed(name)     = FIND OUR PRODUCT IN THE LIST BY NAME.
// 1..6             = ONE QUESTION EACH, see the test names.
// afterAll         = pool.end() so Jest can exit.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop } from './helpers/categoryKit.js';

dotenv.config();

const rand = Date.now();
let cookieA;
let cookieB;

// Make one product through the real API and return its id.
async function makeProduct(cookie, name) {
  const res = await request(app).post('/v1/products').set('Cookie', cookie)
    .send({ name, priceCents: 100000, status: 'active' });
  expect(res.status).toBe(201);
  return res.body.data.id;
}

// Save a sizes table through the real endpoint.
async function saveSizes(cookie, id, body) {
  const res = await request(app).put(`/v1/products/${id}/variants`).set('Cookie', cookie).send(body);
  expect(res.status).toBe(200);
  return res.body.data;
}

// The list as the owner sees it, then pick OUR product by name.
async function listed(cookie, name) {
  const res = await request(app).get('/v1/products?limit=100').set('Cookie', cookie);
  expect(res.status).toBe(200);
  return res.body.data.find((p) => p.name === name);
}

const names = {
  dress: `Stock Dress ${rand}`,
  sandals: `Stock Sandals ${rand}`,
  plain: `Stock Plain ${rand}`,
  gone: `Stock Gone ${rand}`,
};

beforeAll(async () => {
  cookieA = (await signupTestShop('Stock A')).cookie;
  cookieB = (await signupTestShop('Stock B')).cookie;

  // A dress with a Size option: S=3, M=0, L=4 (total 7, in stock overall).
  const dress = await makeProduct(cookieA, names.dress);
  await saveSizes(cookieA, dress, {
    option1Name: 'Size',
    variants: [
      { option1Value: 'S', option2Value: null, stock: 3, priceCents: null },
      { option1Value: 'M', option2Value: null, stock: 0, priceCents: null },
      { option1Value: 'L', option2Value: null, stock: 4, priceCents: null },
    ],
  });

  // Sandals: never given any sizes (stock not tracked).
  await makeProduct(cookieA, names.sandals);

  // A plain product with ONE stock number and no options: 2 left.
  const plain = await makeProduct(cookieA, names.plain);
  await saveSizes(cookieA, plain, {
    variants: [{ option1Value: null, option2Value: null, stock: 2, priceCents: null }],
  });

  // A product whose only size was added and then removed (saving an empty table).
  const gone = await makeProduct(cookieA, names.gone);
  const first = await saveSizes(cookieA, gone, {
    option1Name: 'Size',
    variants: [{ option1Value: 'XL', option2Value: null, stock: 99, priceCents: null }],
  });
  expect(first.variants).toHaveLength(1);
  await saveSizes(cookieA, gone, { option1Name: 'Size', variants: [] });

  // Shop B: one product with a lot of stock (its name is searched for in A's list).
  const b = await makeProduct(cookieB, `Stock B Only ${rand}`);
  await saveSizes(cookieB, b, {
    variants: [{ option1Value: null, option2Value: null, stock: 777, priceCents: null }],
  });
});

afterAll(async () => {
  await pool.end();
});

describe('owner product list carries stock (Batch 4c-3a)', () => {
  test('1. a product with sizes shows its label, real total and size count', async () => {
    const p = await listed(cookieA, names.dress);
    expect(p.stock_label).toBe('in_stock');
    expect(p.stock_total).toBe(7);
    expect(p.sizes_count).toBe(3);
  });

  test('2. a product with no sizes is "in stock" with no number (not tracked)', async () => {
    const p = await listed(cookieA, names.sandals);
    expect(p.stock_label).toBe('in_stock');
    expect(p.stock_total).toBeNull();
    expect(p.sizes_count).toBe(0);
  });

  test('3. a plain stock-number product (one row, no options) counts as 1 size', async () => {
    const p = await listed(cookieA, names.plain);
    expect(p.stock_label).toBe('low');
    expect(p.stock_total).toBe(2);
    expect(p.sizes_count).toBe(1);
  });

  test('4. a removed size is not counted (the product goes back to "not tracked")', async () => {
    const p = await listed(cookieA, names.gone);
    expect(p.stock_total).toBeNull();
    expect(p.sizes_count).toBe(0);
    expect(p.stock_label).toBe('in_stock');
  });

  test('5. the list keeps its old fields and adds exactly three new ones', async () => {
    const p = await listed(cookieA, names.dress);
    for (const key of ['id', 'sku', 'name', 'description', 'price_cents', 'status', 'image_url',
      'category_id', 'category_name', 'created_at']) {
      expect(p).toHaveProperty(key);
    }
    expect(p).toHaveProperty('stock_label');
    expect(p).toHaveProperty('stock_total');
    expect(p).toHaveProperty('sizes_count');
  });

  test("6. shop B's stock never appears in shop A's list", async () => {
    const res = await request(app).get('/v1/products?limit=100').set('Cookie', cookieA);
    const text = JSON.stringify(res.body);
    expect(text).not.toContain(`Stock B Only ${rand}`);
    expect(text).not.toMatch(/\b777\b/);
  });
});
