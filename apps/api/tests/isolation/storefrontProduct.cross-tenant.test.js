// ═══════════════════════════════════════════════════════════
// FILE: apps/api/tests/isolation/storefrontProduct.cross-tenant.test.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Proves a stranger can never see shop A's product through shop B's address
//   (or the reverse) on the public product page.
//
// WHY IMPORTANT
//   Tenant isolation is the rule the whole platform stands on. Every new
//   endpoint that reads a shop's data gets its own cross-tenant test.
//
// DANGER (what breaks without it)
//   One missing lock and a shop's private draft could be read from another
//   shop's address by anyone who guessed an id.
//
// WHAT IT SOLVES
//   Three checks: A's product through B's address is 404, each shop still
//   sees its own product, and a draft stays hidden even on its own address.
//
// SYSTEM DESIGN PRINCIPLE
//   Defence in depth: the database lock (row security) must hold even if a
//   query's WHERE were wrong. This test goes through the whole stack.
//
// RULES
//   Runs with the other isolation tests before every push.
//
// PRACTICAL EXAMPLE
//   Shop A sells "Dress"; shop B asks /v1/storefront/<B>/products/<A's id> -> 404.
//
// DECISIONS
//   Same product name in both shops, so a mix-up could not hide behind a
//   different name.
//
// WHERE USED
//   `npm run test:isolation`, the pre-push hook, CI.
//
// TRADEOFFS
//   + Small and decisive. - None worth noting.
//
// HOW TO USE
//   npm run test:isolation
// ═══════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE (how to read this file, in simple words)
// ═══════════════════════════════════════════════════════════
//
//   Read it top to bottom, like a story:
//   1. THE TOOLS (imports and helpers): what we borrow and the ready-made
//      pretend data each test starts from.
//        - Two separate shops, A and B, created by the real signup. This is
//          the multi-tenant test: one shop must never see or expose another's
//          data.
//        - Helper: a given shop creates a product through the real API.
//        - Helper: a shopper's request for 'this shop address + this product
//          id'.
//        - Builds A's product, A's draft, and B's product with the SAME name
//          'Same dress'. Same name shows nothing leaks by name.
//        - Closes the database pool.
//   2. THE CHECKS: each test() below is one sentence about how the app
//      must behave. Above every test a "REAL LIFE" line says what that
//      means for a real shopper or shop owner, in plain words.
//   3. IF ONE FAILS: the test name reads like a sentence, so read it,
//      then read the REAL LIFE line above it to see what would break.
// ═══════════════════════════════════════════════════════════

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { pool } from '../../src/db/pool.js';
import { signupTestShop, readShopSlug } from '../helpers/categoryKit.js';

dotenv.config();

// WHAT THIS IS: Two separate shops, A and B, created by the real signup. This is the multi-tenant
//   test: one shop must never see or expose another's data.
let a;
let b;
let slugA;
let slugB;
let aProduct;
let aDraft;
let bProduct;

// WHAT THIS IS: Helper: a given shop creates a product through the real API.
const make = async (shop, body) => {
  const r = await request(app).post('/v1/products').set('Cookie', shop.cookie).send(body);
  expect(r.status).toBe(201);
  return r.body.data.id;
};

// WHAT THIS IS: Helper: a shopper's request for 'this shop address + this product id'.
const getPublic = (slug, id) => request(app).get(`/v1/storefront/${slug}/products/${id}`);

// WHAT THIS IS: Builds A's product, A's draft, and B's product with the SAME name 'Same dress'. Same
//   name shows nothing leaks by name.
beforeAll(async () => {
  a = await signupTestShop('SFIsoA');
  b = await signupTestShop('SFIsoB');
  slugA = await readShopSlug(a.tenantId);
  slugB = await readShopSlug(b.tenantId);
  aProduct = await make(a, { name: 'Same dress', priceCents: 100000, status: 'active' });
  aDraft = await make(a, { name: 'A private draft', priceCents: 100000, status: 'draft' });
  bProduct = await make(b, { name: 'Same dress', priceCents: 100000, status: 'active' });
});

// WHAT THIS IS: Closes the database pool.
afterAll(async () => {
  await pool.end();
});

describe('public product page isolation (Feature 3b)', () => {
  // REAL LIFE: Shop A's product through shop B's address is a 404, and the reverse. A shopper
  //   cannot use one shop's link to read another's product.
  test('1. shop A\'s product through shop B\'s address is a 404 (and the reverse)', async () => {
    expect((await getPublic(slugB, aProduct)).status).toBe(404);
    expect((await getPublic(slugA, bProduct)).status).toBe(404);
  });

  // REAL LIFE: Each shop's own product still works on its own address, so the lock does not block
  //   real shoppers.
  test('2. each shop still sees its own product', async () => {
    const ra = await getPublic(slugA, aProduct);
    const rb = await getPublic(slugB, bProduct);
    expect(ra.status).toBe(200);
    expect(rb.status).toBe(200);
    expect(ra.body.data.shop.slug).toBe(slugA);
    expect(rb.body.data.shop.slug).toBe(slugB);
  });

  // REAL LIFE: A's draft is hidden on A's address and on B's. Hidden stays hidden everywhere.
  test('3. a draft stays hidden, on its own address and on the other shop\'s', async () => {
    expect((await getPublic(slugA, aDraft)).status).toBe(404);
    expect((await getPublic(slugB, aDraft)).status).toBe(404);
  });
});
