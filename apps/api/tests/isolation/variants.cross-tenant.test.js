// ═══════════════════════════════════════════════════════════
// FILE: apps/api/tests/isolation/variants.cross-tenant.test.js   (Week 30 Day 3, Batch 4c-1)
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Proves one shop can never read or change another shop's sizes and stock, even when
//   it knows the other shop's product id.
//
// WHY IMPORTANT
//   Stock is business-private, and a write across shops would let one owner sabotage
//   another. This is the multi-shop guarantee for the new tables.
//
// DANGER
//   Needs the real database. Leaves two throw-away shops behind (the reset script clears
//   them). Part of the pre-push isolation suite: it MUST close the pool in afterAll or the
//   push hangs.
//
// WHAT IT SOLVES
//   Catches a missing tenant lock on product_variants or a controller that trusts an id
//   from the request.
//
// SYSTEM DESIGN PRINCIPLE
//   Defence in depth: the database lock (forced row level security) is the wall; this
//   test proves the wall is really there.
//
// RULES
//   1. Shop B using shop A's product id gets 404 for both reading and saving.
//   2. Shop A's table must be exactly the same after B's attempts.
//   3. Two shops can use the same product name and the same choices without mixing.
//
// PRACTICAL EXAMPLE
//   Shop A saves M = 5. Shop B tries to set M = 0 on A's product: 404, and A still has 5.
//
// WHERE USED
//   npm run test:isolation
//
// HOW TO USE
//   cd apps/api && npm test -- isolation/variants   Expect: 4 passed.
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE
// ═══════════════════════════════════════════════════════════
// 1. B reads A's product        = LOOKING IN SOMEONE ELSE'S DRAWER: 404.
// 2. B saves on A's product     = WRITING IN SOMEONE ELSE'S DRAWER: 404, nothing changes.
// 3. same names, no mixing      = TWO SHOPS WITH THE SAME DRESS KEEP SEPARATE STOCK.
// 4. a shop id in the body      = TRYING TO NAME ANOTHER SHOP: refused.
// 5. afterAll pool.end()        = LOCKING THE DOOR ON THE WAY OUT, so the run can finish.
// ═══════════════════════════════════════════════════════════

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { pool } from '../../src/db/pool.js';
import { signupTestShop } from '../helpers/categoryKit.js';

dotenv.config();

let a;
let b;
let aProduct;
let bProduct;

// Make a product as a shop, and save a table on it.
async function makeProduct(shop, stockM) {
  const p = await request(app).post('/v1/products').set('Cookie', shop.cookie)
    .send({ name: 'Same dress name', priceCents: 100000 });
  const id = p.body.data.id;
  await request(app).put(`/v1/products/${id}/variants`).set('Cookie', shop.cookie)
    .send({ option1Name: 'Size', variants: [{ option1Value: 'M', stock: stockM }] });
  return id;
}
const read = (shop, id) => request(app).get(`/v1/products/${id}/variants`).set('Cookie', shop.cookie);

// beforeAll = runs ONCE first: two shops, each with a product called the same, and M stock.
beforeAll(async () => {
  a = await signupTestShop('VarA');
  b = await signupTestShop('VarB');
  aProduct = await makeProduct(a, 5);
  bProduct = await makeProduct(b, 2);
});

// afterAll: closes the database connection so the test run (and the pre-push check)
// can finish. Every isolation test does this.
afterAll(async () => {
  await pool.end();
});

describe('sizes and stock isolation (Batch 4c-1)', () => {
  test('1. shop B can not read shop A\'s product table', async () => {
    const res = await read(b, aProduct);
    expect(res.status).toBe(404);
  });

  test('2. shop B can not save on shop A\'s product, and A is unchanged', async () => {
    const before = (await read(a, aProduct)).body.data;
    const res = await request(app).put(`/v1/products/${aProduct}/variants`).set('Cookie', b.cookie)
      .send({ option1Name: 'Size', variants: [{ option1Value: 'M', stock: 0 }] });
    expect(res.status).toBe(404);
    expect((await read(a, aProduct)).body.data).toEqual(before);
  });

  test('3. two shops with the same product name and choices keep separate stock', async () => {
    const ra = (await read(a, aProduct)).body.data.variants[0];
    const rb = (await read(b, bProduct)).body.data.variants[0];
    expect(ra.stock).toBe(5);
    expect(rb.stock).toBe(2);
  });

  test('4. a shop id in the body is refused', async () => {
    const res = await request(app).put(`/v1/products/${bProduct}/variants`).set('Cookie', b.cookie)
      .send({ tenantId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', option1Name: 'Size', variants: [] });
    expect(res.status).toBe(400);
    expect((await read(a, aProduct)).body.data.variants[0].stock).toBe(5);
  });
});
