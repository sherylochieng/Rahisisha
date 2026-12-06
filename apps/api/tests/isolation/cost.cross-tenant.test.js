// =============================================================================
// FILE: apps/api/tests/isolation/cost.cross-tenant.test.js   (Week 30 Day 7, Batch C2: cost price per size)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/isolation/cost.cross-tenant.test.md   its guide (read it first)
//   apps/api/src/services/variants.service.js   the code under test
//   sql/SCHEMA.sql   the row-level security policies on product_variants and order_items
//   apps/api/tests/isolation/variants.cross-tenant.test.js   the older two-shop tests of sizes and stock
//   apps/api/tests/variants.cost.test.js   the single-shop cost tests
//
// WHY THIS FILE EXISTS: Proves one shop can never see or change another shop's costs, through the API and through the database itself.
//
// WHY IMPORTANT: A cost is the most private number a shop has. Shop B learning shop A's margins, or editing them, would be a serious breach.
//
// DANGER: If row-level security or the product lookup let another shop through, every shop's margins could be read or rewritten by a competitor with an account.
//
// WHAT IT SOLVES: Real life: two dress shops in the same market both use Rahisisha. Neither may see the other's costs.
//
// SYSTEM DESIGN: Isolation test layer. Two throw-away shops. The API side uses real HTTP; the database side opens a connection as the normal app user with shop B's id set (app.current_tenant) and tries to read shop A's rows. Defence in depth: API check plus database policy.
//
// SYSTEM DESIGN PRINCIPLE: Defence in depth and least privilege: the test checks both doors, so one broken door is caught by the other test.
//
// RULES: Another shop gets 404 (not 403, so it cannot even tell the product exists); its attempt changes nothing; the database shows it zero rows.
//
// WHY IT IS USED: Runs in the pre-push hook (npm run test:isolation) and in CI.
//
// PRACTICAL EXAMPLE: cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js --runInBand tests/isolation/cost.cross-tenant.test.js
//
// DECISIONS: Why both HTTP and SQL: the HTTP test proves the app, the SQL test proves the database would still refuse if the app had a bug.
//
// WHERE USED: npm run test:isolation
//
// TRADEOFFS: Gain: proves privacy end to end. Cost: needs two shops per run.
//
// HOW TO USE: Postgres running with the schema; run the command above; 3 tests pass.
//
// REUSE IN FUTURE PROJECTS: 1) Salon app: two salons, costs of their products. 2) School shop: two schools. Copy the file; change the route and table.
//
// WHEN SOMETHING GOES WRONG: Symptom: a test shows shop B can read A's cost: stop and fix first. Check that the policy tenant_isolation exists on product_variants (psql: \d product_variants) and that the controller reads through req.db (the tenant-scoped connection).
//
// EXPLAINED PIECE BY PIECE: Setup creates shop A with a cost and shop B. Test 1 tries the API as B. Test 2 tries the database as B. Test 3 proves A is untouched.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';

import app from '../../src/app.js';
import { pool } from '../../src/db/pool.js';
import { signupTestShop } from '../helpers/categoryKit.js';

dotenv.config();

// WHAT THIS IS: shop A (owns a product with a cost) and shop B (a different shop trying to reach it).
let a;
let b;
let productId;

beforeAll(async () => {
  a = await signupTestShop('CostA');
  b = await signupTestShop('CostB');
  const created = await request(app).post('/v1/products').set('Cookie', a.cookie).send({ name: 'A secret dress', priceCents: 250000 });
  expect(created.status).toBe(201);
  productId = created.body.data.id;
  const put = await request(app).put(`/v1/products/${productId}/variants`).set('Cookie', a.cookie)
    .send({ variants: [{ option1Value: null, option2Value: null, stock: 4, costCents: 111111 }] });
  expect(put.status).toBe(200);
});

afterAll(async () => {
  await pool.end();
});

// WHAT THIS IS: reads shop A's size as shop A (the truth we compare against).
const costOfA = async () =>
  (await request(app).get(`/v1/products/${productId}/variants`).set('Cookie', a.cookie)).body.data.variants[0].cost_cents;

describe('cost price isolation (Batch C2)', () => {
  // REAL LIFE: a competitor with an account guesses the product id. They must get "not found", never the cost, and never a change.
  test('1. another shop can neither read nor change my sizes and costs through the API', async () => {
    const read = await request(app).get(`/v1/products/${productId}/variants`).set('Cookie', b.cookie);
    expect(read.status).toBe(404);
    expect(JSON.stringify(read.body)).not.toContain('111111');

    const write = await request(app).put(`/v1/products/${productId}/variants`).set('Cookie', b.cookie)
      .send({ variants: [{ option1Value: null, option2Value: null, stock: 1, costCents: 1 }] });
    expect(write.status).toBe(404);
  });

  // REAL LIFE: even if the app had a bug, the database must still refuse: shop B's connection sees zero of shop A's rows.
  test('2. the database itself shows another shop zero rows (row-level security)', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.current_tenant', $1, true)", [b.tenantId]);
      const sizes = await client.query('SELECT cost_cents FROM product_variants WHERE product_id = $1', [productId]);
      const lines = await client.query('SELECT cost_cents FROM order_items WHERE tenant_id = $1', [a.tenantId]);
      await client.query('COMMIT');
      expect(sizes.rows).toHaveLength(0);
      expect(lines.rows).toHaveLength(0);
    } finally {
      client.release();
    }
  });

  // REAL LIFE: after B's attempts, A's cost must be exactly what A typed.
  test('3. my cost is untouched after the other shop tried', async () => {
    expect(await costOfA()).toBe(111111);
  });
});
