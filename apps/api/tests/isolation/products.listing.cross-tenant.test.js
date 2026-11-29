// =============================================================================
// FILE: apps/api/tests/isolation/products.listing.cross-tenant.test.js   (Week 30 Day 3, Products page, step 1)
// =============================================================================
//
// RELATED FILES
//   Guide:     apps/api/docs/tests/isolation/products.listing.cross-tenant.test.md
//   Tests:     apps/api/src/controllers/products.controller.js (filters, counts, PATCH),
//              apps/api/src/services/productCounts.service.js, apps/api/src/services/productFilters.js
//   Siblings:  apps/api/tests/products.listing.test.js (one shop, the rules),
//              apps/api/tests/isolation/products.cross-tenant.test.js (the older product isolation),
//              apps/api/tests/helpers/categoryKit.js (signupTestShop)
//
// WHY THIS FILE EXISTS
//   Shop A's products, marketplace switches and counts must be invisible and untouchable
//   for shop B. The new filters, the search and the counts endpoint are new doors to the
//   products table, so each one is tried from the wrong shop.
//
// WHY IMPORTANT
//   A search that returned another shop's product, or a count that included it, would leak
//   what a competitor sells and how much stock they hold.
//
// DANGER
//   If the counts or the list were ever run with pool.query instead of req.db, shop B would
//   see everyone's numbers. These tests fail loudly if that happens.
//
// WHAT IT SOLVES
//   Proves: B's search and filters never return A's products; B's counts do not move when A
//   adds products; B cannot switch A's product onto the marketplace; A's product is unchanged.
//
// SYSTEM DESIGN
//   Layer: isolation test (HTTP -> controller -> row level security). Flow: two logins (two
//   shops) against the same database. Must never: share a cookie between the shops.
//
// SYSTEM DESIGN PRINCIPLE
//   Defence in depth: the database (row level security) is the lock; these tests prove the
//   lock holds for every new door.
//
// RULES
//   1. Always two real shops. 2. B tries with A's real ids and words, not made-up ones.
//
// WHY IT IS USED
//   Part of npm run test:isolation (and the pre-push check).
//
// PRACTICAL EXAMPLE
//   A sells "Kitenge dress" for KES 2,000 with 1 left. B searches "Kitenge" and sees nothing,
//   and B's "Low stock" pill does not change.
//
// DECISIONS
//   - B's counts are compared before and after A adds products (not against a fixed number).
//
// WHERE USED
//   cd apps/api && npm run test:isolation
//
// TRADEOFFS
//   + Proves the real lock. - Leaves two test shops behind.
//
// HOW TO USE
//   cd apps/api && npm test -- isolation/products.listing     Expect: 5 passed.
//
// REUSE IN FUTURE PROJECTS
//   Any multi-shop app: for every new list, search or counts endpoint, copy this file and
//   try A's id and A's words from B.
//
// WHEN SOMETHING GOES WRONG
//   - Test 1 or 2 fails: someone used a query that skips row level security. Look for
//     pool.query in products.controller.js / productCounts.service.js.
//   - Test 4 gives 200: PATCH is not tenant scoped; look at updateProduct's req.db use.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   A and B = two different shops, each with its own login cookie.
//   Every test = B knocks on a door that only A should be able to open.

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';

dotenv.config();

const rand = Date.now();
const WORD = `Iso${rand}`;
let a;
let b;
let aProductId;

beforeAll(async () => {
  a = await signupTestShop('IsoListA');
  b = await signupTestShop('IsoListB');
  const res = await request(app).post('/v1/products').set('Cookie', a.cookie).send({
    name: `${WORD} Kitenge dress`, priceCents: 200000, sku: `ISO-${rand}`, status: 'active', listInMarketplace: true,
  });
  expect(res.status).toBe(201);
  aProductId = res.body.data.id;
  await request(app).put(`/v1/products/${aProductId}/variants`).set('Cookie', a.cookie).send({
    option1Name: null, option2Name: null,
    variants: [{ option1Value: null, option2Value: null, stock: 1, priceCents: null }],
  });
});

const summary = async (c) => (await request(app).get('/v1/products/summary').set('Cookie', c).send()).body.data;

describe('products listing: shop B cannot reach shop A', () => {
  // REAL LIFE: a competitor searches for your product name.
  test('1. B searching A\'s name or code finds nothing, A finds it', async () => {
    for (const q of [WORD, `ISO-${rand}`]) {
      const asB = await request(app).get(`/v1/products?q=${q}`).set('Cookie', b.cookie);
      expect(asB.status).toBe(200);
      expect(asB.body.data).toHaveLength(0);
    }
    const asA = await request(app).get(`/v1/products?q=${WORD}`).set('Cookie', a.cookie);
    expect(asA.body.data).toHaveLength(1);
  });

  // REAL LIFE: a competitor filters "on the marketplace" / "low stock" hoping to see A's items.
  test('2. B\'s marketplace and low-stock filters never include A\'s product', async () => {
    for (const query of ['marketplace=yes', 'stock=low', 'show=visible']) {
      const res = await request(app).get(`/v1/products?limit=100&${query}`).set('Cookie', b.cookie);
      expect(res.body.data.map((p) => p.id)).not.toContain(aProductId);
    }
  });

  // REAL LIFE: B's tally board must not count A's stockroom.
  test('3. B\'s counts do not move when A adds products', async () => {
    const before = await summary(b.cookie);
    const extra = await request(app).post('/v1/products').set('Cookie', a.cookie).send({
      name: `${WORD} extra`, priceCents: 100, status: 'active', listInMarketplace: true,
    });
    expect(extra.status).toBe(201);
    const after = await summary(b.cookie);
    expect(after).toEqual(before);
    const mine = await summary(a.cookie);
    expect(mine.marketplace).toBeGreaterThanOrEqual(2);
  });

  // REAL LIFE: B must not be able to put A's product on the marketplace (or take it off).
  test('4. B cannot change A\'s marketplace switch (404)', async () => {
    const res = await request(app).patch(`/v1/products/${aProductId}`).set('Cookie', b.cookie).send({ listInMarketplace: false });
    expect(res.status).toBe(404);
  });

  // REAL LIFE: the refused change above must really have changed nothing.
  test('5. A\'s product is unchanged after B\'s attempt', async () => {
    const res = await request(app).get(`/v1/products/${aProductId}`).set('Cookie', a.cookie);
    expect(res.body.data.list_in_marketplace).toBe(true);
  });
});
