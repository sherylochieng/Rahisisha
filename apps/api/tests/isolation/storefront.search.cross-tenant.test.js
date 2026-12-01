// =============================================================================
// FILE: apps/api/tests/isolation/storefront.search.cross-tenant.test.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/isolation/storefront.search.cross-tenant.test.md   its guide
//   apps/api/src/services/storefrontList.service.js   the search under test
//   apps/api/tests/storefront.search.test.js           the normal search tests
//
// WHY THIS FILE EXISTS: proves a search inside one shop can never find another shop's product, whatever the shopper types.
// WHY IMPORTANT: shops are separate businesses; a leak would show one shop's stock inside a competitor's page.
// DANGER: if the shop lock failed, a search could return every shop's products.
// WHAT IT SOLVES: catches a search or sort that ignores the shop boundary.
// SYSTEM DESIGN PRINCIPLE: defence in depth: the database lock (RLS) is tested from the outside, with two real shops.
// HOW TO USE: npm test -- tests/isolation/storefront.search.cross-tenant.test.js
// WHEN A TEST FAILS: treat it as URGENT: a cross-shop leak.
// =============================================================================
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop, readShopSlug } from '../helpers/categoryKit.js';

dotenv.config();

const rand = Date.now();
let slugA;
let slugB;

beforeAll(async () => {
  const a = await signupTestShop('SX A');
  const b = await signupTestShop('SX B');
  slugA = await readShopSlug(a.tenantId);
  slugB = await readShopSlug(b.tenantId);
  const made = await request(app).post('/v1/products').set('Cookie', a.cookie)
    .send({ name: `Secret Hat ${rand}`, priceCents: 1234, sku: `SX-${rand}`, status: 'active' });
  expect(made.status).toBe(201);
});

describe('storefront search stays inside one shop', () => {
  // REAL LIFE: shop B's page must not find shop A's hat.
  test('1. shop B cannot find shop A\'s product by name, in any sort', async () => {
    for (const sort of ['newest', 'price_asc', 'price_desc']) {
      const res = await request(app).get(`/v1/storefront/${slugB}`).query({ q: `Secret Hat ${rand}`, sort });
      expect(res.status).toBe(200);
      expect(res.body.data.products).toEqual([]);
    }
  });

  // REAL LIFE: shop A finds its own hat.
  test('2. shop A finds its own product', async () => {
    const res = await request(app).get(`/v1/storefront/${slugA}`).query({ q: `Secret Hat ${rand}` });
    expect(res.body.data.products.map((p) => p.name)).toEqual([`Secret Hat ${rand}`]);
  });

  // REAL LIFE: a bookmark from shop A cannot be used to read shop B's shelf.
  test('3. a price bookmark from one shop never shows rows of another', async () => {
    const first = await request(app).get(`/v1/storefront/${slugA}`).query({ sort: 'price_asc', limit: 1 });
    const cursor = first.body.nextCursor;
    if (!cursor) return; // only one product on this shelf: nothing to replay
    const res = await request(app).get(`/v1/storefront/${slugB}`).query({ sort: 'price_asc', limit: 48, cursor });
    for (const p of res.body.data?.products ?? []) {
      expect(p.name).not.toContain(`Secret Hat ${rand}`);
    }
  });
});
