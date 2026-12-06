// =============================================================================
// FILE: apps/api/tests/variants.cost.test.js   (Week 30 Day 7, Batch C2: cost price per size)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/variants.cost.test.md   its guide (read it first)
//   apps/api/src/services/variants.service.js   reads and saves the size cost
//   apps/api/src/controllers/variants.controller.js   checks costCents
//   sql/migrations/043_cost_price.sql   adds the columns
//   apps/api/tests/variants.routes.test.js   the older tests of the same route (sizes and stock)
//   apps/api/tests/isolation/cost.cross-tenant.test.js   the two-shop version of these checks
//
// WHY THIS FILE EXISTS: Proves the cost of each size is stored, read back, kept when a save does not mention it, cleared on purpose, refused when it is nonsense, and never shown to buyers.
//
// WHY IMPORTANT: Cost is the base of every profit number. If it is saved wrongly, every profit figure the owner sees is wrong, and she makes pricing decisions from it.
//
// DANGER: If the "left out keeps the cost" rule broke, saving a size table from an older page would silently erase every cost. If the buyer-privacy test failed, a shopper could see what the shop paid.
//
// WHAT IT SOLVES: Real life: Amina types cost 1,200 for size S. Next week she changes the stock of size S from another screen. Her cost must still say 1,200.
//
// SYSTEM DESIGN: API test layer (Jest + supertest) running the real app against the real local Postgres with row-level security. Flow: test -> HTTP -> route -> controller -> service -> product_variants. Each test file makes its own throw-away shop.
//
// SYSTEM DESIGN PRINCIPLE: Test through the public door (HTTP), not the internals; one shop per file so tests cannot disturb each other; guard the privacy rule with a test, not only with code.
//
// RULES: Costs are whole cents >= 0 or null; left out means keep; null means clear; 0 is allowed and different from not set; no response to a buyer may contain a cost.
//
// WHY IT IS USED: Runs with npm test and in CI. It is the safety net for the C2 batch.
//
// PRACTICAL EXAMPLE: cd apps/api && npx jest tests/variants.cost.test.js --runInBand
//
// DECISIONS: Why HTTP and not the service directly: the controller check (validation) is part of the promise. Why a fresh shop: no shared state between files.
//
// WHERE USED: cd apps/api && npm test -- variants.cost
//
// TRADEOFFS: Gain: real behaviour including the database. Cost: needs Postgres running (slower than pure tests).
//
// HOW TO USE: 1) Postgres running with the schema from sql/SCHEMA.sql. 2) cd apps/api && npx jest tests/variants.cost.test.js --runInBand. 3) 7 tests should pass.
//
// REUSE IN FUTURE PROJECTS: 1) Salon app: same file for the cost of each service. 2) School shop: cost of each uniform size. Copy the file, change the route and the fields. Copy checklist: the test, categoryKit helpers, a Postgres built from your schema.
//
// WHEN SOMETHING GOES WRONG: Symptom: every test fails with "column cost_cents does not exist". Cause: your local database was built before migration 043. Fix: run bash scripts/reset-db.sh or the migration. Symptom: only the privacy test fails: someone added cost_cents to a storefront query; remove it there.
//
// EXPLAINED PIECE BY PIECE: Setup makes a shop and a product. Helpers get and put the sizes. Seven tests follow, each one rule.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';

import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop, readShopSlug } from './helpers/categoryKit.js';

dotenv.config();

// WHAT THIS IS: one throw-away shop and one active product shared by the tests in this file.
let cookie;
let slug;
let productId;

beforeAll(async () => {
  const shop = await signupTestShop('Cost');
  cookie = shop.cookie;
  slug = await readShopSlug(shop.tenantId);
  const created = await request(app).post('/v1/products').set('Cookie', cookie)
    .send({ name: 'Cost dress', priceCents: 250000, status: 'active' });
  expect(created.status).toBe(201);
  productId = created.body.data.id;
});

afterAll(async () => {
  await pool.end();
});

// WHAT THIS IS: tiny helpers so each test reads like a sentence.
const url = () => `/v1/products/${productId}/variants`;
const getSet = async () => (await request(app).get(url()).set('Cookie', cookie)).body.data;
const putSet = (body) => request(app).put(url()).set('Cookie', cookie).send(body);

// row(v, extra): an existing size sent back exactly as the owner saw it (id + updatedAt prove that), plus any changes.
const row = (v, extra = {}) => ({
  id: v.id, updatedAt: v.updated_at, option1Value: v.option1_value, option2Value: v.option2_value, stock: v.stock, ...extra,
});

describe('cost price per size (Batch C2)', () => {
  // REAL LIFE: Amina types the cost of size S. If it did not stay, every profit number would be wrong.
  test('1. a size saved with a cost shows that cost when read back; a size without one shows null', async () => {
    const res = await putSet({
      option1Name: 'Size',
      variants: [
        { option1Value: 'S', option2Value: null, stock: 3, costCents: 120000 },
        { option1Value: 'M', option2Value: null, stock: 5 },
      ],
    });
    expect(res.status).toBe(200);
    const back = await getSet();
    expect(back.variants.map((v) => v.cost_cents)).toEqual([120000, null]);
  });

  // REAL LIFE: she changes the stock of size S from a page that has no cost box. The cost she typed yesterday must survive.
  test('2. saving again WITHOUT mentioning cost keeps the stored cost', async () => {
    const cur = await getSet();
    const res = await putSet({
      option1Name: 'Size',
      variants: cur.variants.map((v) => row(v, { stock: v.stock + 1 })),
    });
    expect(res.status).toBe(200);
    expect(res.body.data.variants.map((v) => v.cost_cents)).toEqual([120000, null]);
    expect(res.body.data.variants[0].stock).toBe(4);
  });

  // REAL LIFE: she decides she does not know the cost after all and empties the box: that means "clear it", on purpose.
  test('3. sending costCents null clears the cost, and only for that size', async () => {
    const cur = await getSet();
    const res = await putSet({
      option1Name: 'Size',
      variants: [row(cur.variants[0], { costCents: null }), row(cur.variants[1], { costCents: 90000 })],
    });
    expect(res.status).toBe(200);
    expect(res.body.data.variants.map((v) => v.cost_cents)).toEqual([null, 90000]);
  });

  // REAL LIFE: a typo like -5 or 12.5 must never reach the books (profit would show nonsense).
  test('4. a negative or decimal cost is refused with 400 and nothing is saved', async () => {
    const cur = await getSet();
    for (const bad of [-1, 12.5, '1200']) {
      const res = await putSet({ option1Name: 'Size', variants: cur.variants.map((v, i) => row(v, i === 0 ? { costCents: bad } : {})) });
      expect(res.status).toBe(400);
    }
    expect((await getSet()).variants.map((v) => v.cost_cents)).toEqual([null, 90000]);
  });

  // REAL LIFE: a free gift item costs 0. That is a real number, different from "not set".
  test('5. a cost of 0 is allowed and is not the same as not set', async () => {
    const cur = await getSet();
    const res = await putSet({ option1Name: 'Size', variants: [row(cur.variants[0], { costCents: 0 }), row(cur.variants[1])] });
    expect(res.status).toBe(200);
    expect(res.body.data.variants.map((v) => v.cost_cents)).toEqual([0, 90000]);
  });

  // REAL LIFE: she adds size L and types its cost in the same save.
  test('6. a new size can be added together with its cost', async () => {
    const cur = await getSet();
    const res = await putSet({
      option1Name: 'Size',
      variants: [...cur.variants.map((v) => row(v)), { option1Value: 'L', option2Value: null, stock: 2, costCents: 150000 }],
    });
    expect(res.status).toBe(200);
    expect(res.body.data.variants.map((v) => v.cost_cents)).toEqual([0, 90000, 150000]);
  });

  // REAL LIFE: a shopper must never learn what the shop paid. We look at the WHOLE public answer for the cost FIELD names and for the
  // cost numbers themselves (90000 and 150000 are costs here; the selling price is 250000). The word "cost" alone would be wrong to
  // search for: this test's shop and product are literally named "Cost ...".
  test('7. the public product page never contains a cost', async () => {
    const res = await request(app).get(`/v1/storefront/${slug}/products/${productId}`);
    expect(res.status).toBe(200);
    const text = JSON.stringify(res.body).toLowerCase();
    expect(text).not.toMatch(/cost_cents|costcents/);
    expect(text).not.toContain('90000');
    expect(text).not.toContain('150000');
  });
});
