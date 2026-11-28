// =============================================================================
// FILE: apps/api/tests/dashboard.stock.test.js   (Week 30 Day 3, Batch 4c-3a2)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   End-to-end proof (real database, real API) that GET /v1/dashboard now carries
//   stockAttention: { low, soldOut }, the numbers behind the owner's "needs restocking"
//   card, and that those numbers follow exactly the same rule as stockLabel.js.
//
// WHY IMPORTANT
//   The counting happens in SQL (for speed across every product in the shop), while the
//   label rule lives in JavaScript (utils/stockLabel.js). Two places could drift apart.
//   Test 1 is the lock that stops that: it checks the SQL against stockLabel() for every
//   total from 0 to 6. If someone changes LOW_STOCK_AT or the rule in one place only,
//   this test fails.
//
// DANGER
//   Writes real rows (throw-away shops). The dashboard counts ALL of a shop's products,
//   so each scenario gets its OWN fresh shop; never reuse one shop across scenarios.
//
// WHAT IT SOLVES
//   Proves: the SQL agrees with the label rule; drafts, untracked products and removed
//   sizes are ignored; and another shop's stock is never counted.
//
// SYSTEM DESIGN PRINCIPLE
//   "Test the seam": whenever a rule is written twice (here JS and SQL), one test must
//   compare them directly.
//
// RULES
//   1. Fresh shop per scenario (counts are shop-wide).
//   2. Expected numbers for the parity test are COMPUTED with stockLabel(), not typed.
//   3. pool.end() in afterAll.
//
// PRACTICAL EXAMPLE
//   Seven active products with totals 0,1,2,3,4,5,6. stockLabel says: 0 sold out;
//   1, 2, 3 low; 4, 5, 6 fine. So the dashboard must say low 3, soldOut 1.
//
// WHERE USED
//   npm test -- dashboard.stock
//
// HOW TO USE
//   cd apps/api && npm test -- dashboard.stock     Expect: 3 passed.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
// makeShopProduct(...) = A HELPER THAT CREATES A PRODUCT AND ITS SIZES THROUGH THE REAL API.
// dash(cookie)         = THE DASHBOARD AS THE OWNER SEES IT.
// 1. parity            = THE LOCK BETWEEN SQL AND stockLabel.
// 2. ignored things    = DRAFT, UNTRACKED, REMOVED SIZE, ALL IGNORED.
// 3. other shop        = SHOP B'S EMPTY SHELVES NEVER SHOW IN SHOP A'S NUMBER.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { stockLabel } from '../src/utils/stockLabel.js';

dotenv.config();

const rand = Date.now();

// Create one product (through the real API) and, when `stock` is given, one plain size
// row holding that stock (a product with no options has a single value-less row).
async function makeProduct(cookie, name, { status = 'active', stock } = {}) {
  const res = await request(app).post('/v1/products').set('Cookie', cookie)
    .send({ name, priceCents: 100000, status });
  expect(res.status).toBe(201);
  const id = res.body.data.id;
  if (stock !== undefined) {
    const put = await request(app).put(`/v1/products/${id}/variants`).set('Cookie', cookie)
      .send({ variants: [{ option1Value: null, option2Value: null, stock, priceCents: null }] });
    expect(put.status).toBe(200);
  }
  return id;
}

// The dashboard's stock numbers, as the owner sees them.
async function attention(cookie) {
  const res = await request(app).get('/v1/dashboard').set('Cookie', cookie);
  expect(res.status).toBe(200);
  return res.body.data.stockAttention;
}

afterAll(async () => {
  await pool.end();
});

describe('dashboard stock attention (Batch 4c-3a2)', () => {
  test('1. the SQL agrees with stockLabel() for every total from 0 to 6', async () => {
    const { cookie } = await signupTestShop('Dash Parity');
    const totals = [0, 1, 2, 3, 4, 5, 6];
    for (const n of totals) await makeProduct(cookie, `Parity ${n} ${rand}`, { stock: n });

    // The expected answer is worked out with the SHARED rule, not typed by hand.
    const labels = totals.map((n) => stockLabel(n));
    const expected = {
      low: labels.filter((l) => l === 'low').length,
      soldOut: labels.filter((l) => l === 'sold_out').length,
    };
    expect(await attention(cookie)).toEqual(expected);
    // Sanity check on the numbers themselves (3 low: totals 1, 2, 3; 1 sold out: total 0).
    expect(expected).toEqual({ low: 3, soldOut: 1 });
  });

  test('2. drafts, untracked products and removed sizes are ignored', async () => {
    const { cookie } = await signupTestShop('Dash Ignored');
    await makeProduct(cookie, `Draft empty ${rand}`, { status: 'draft', stock: 0 });   // not on sale
    await makeProduct(cookie, `Never counted ${rand}`);                                  // no size rows
    const gone = await makeProduct(cookie, `Removed size ${rand}`, { stock: 0 });        // size removed below
    const clear = await request(app).put(`/v1/products/${gone}/variants`).set('Cookie', cookie)
      .send({ variants: [] });
    expect(clear.status).toBe(200);
    await makeProduct(cookie, `Healthy ${rand}`, { stock: 50 });                          // plenty
    expect(await attention(cookie)).toEqual({ low: 0, soldOut: 0 });
  });

  test("3. another shop's empty shelves are never counted", async () => {
    const a = await signupTestShop('Dash Shop A');
    const b = await signupTestShop('Dash Shop B');
    await makeProduct(a.cookie, `A low ${rand}`, { stock: 2 });
    await makeProduct(b.cookie, `B empty one ${rand}`, { stock: 0 });
    await makeProduct(b.cookie, `B empty two ${rand}`, { stock: 0 });
    expect(await attention(a.cookie)).toEqual({ low: 1, soldOut: 0 });
    expect(await attention(b.cookie)).toEqual({ low: 0, soldOut: 2 });
  });
});
