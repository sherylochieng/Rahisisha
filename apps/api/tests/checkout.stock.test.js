// =============================================================================
// FILE: apps/api/tests/checkout.stock.test.js   (Week 30 Day 3, Batch 4c-5a)
// =============================================================================
// WHY THIS FILE EXISTS
//   Proves the stock guard works through the REAL public door (POST
//   /v1/storefront/:slug/checkout), with a real database: products are made by a real
//   shop owner, stock is set through the real sizes API, and a stranger (no login) tries
//   to buy.
// DANGER
//   Test 4 is the safety net: a refused basket must leave NO order and NO half-saved
//   data. Test 5 protects every product made before the sizes feature (not tracked).
// PIECE BY PIECE
//   1 sold out          = 409 out_of_stock, the line names the product
//   2 too many          = asking for 3 when 2 are left: 409 and "only 2 left"
//   3 enough            = asking for what exists: 201, order made
//   4 nothing left behind = after a refusal the shop has zero orders
//   5 not tracked       = a product with no sizes is still buyable
//   6 privacy           = lots in stock, asked for more: no real number in the answer
//   7 mixed basket      = one good item plus one sold out: WHOLE basket refused
//   8 two sizes add up  = S=1 and M=1 means 2 are available for the product
// HOW TO RUN   cd apps/api && npm test -- checkout.stock
// Expect: 8 passed
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop, readShopSlug } from './helpers/categoryKit.js';

dotenv.config();

let counter = 0;
const newPhone = () => `07${String(Date.now() + (counter += 1)).slice(-8)}`;

// Make an ACTIVE product through the real API. `sizes` is optional: an array of stock
// numbers, one size row each (so [1, 1] means two sizes with 1 each).
async function makeProduct(cookie, name, sizes) {
  const res = await request(app).post('/v1/products').set('Cookie', cookie)
    .send({ name, priceCents: 150000, status: 'active' });
  expect(res.status).toBe(201);
  const id = res.body.data.id;
  if (sizes) {
    const body = sizes.length === 1
      ? { variants: [{ option1Value: null, option2Value: null, stock: sizes[0], priceCents: null }] }
      : {
          option1Name: 'Size',
          variants: sizes.map((stock, i) => ({ option1Value: `S${i + 1}`, option2Value: null, stock, priceCents: null })),
        };
    const put = await request(app).put(`/v1/products/${id}/variants`).set('Cookie', cookie).send(body);
    expect(put.status).toBe(200);
  }
  return id;
}

const buy = (slug, items) =>
  request(app).post(`/v1/storefront/${slug}/checkout`)
    .send({ name: 'Amina', phone: newPhone(), items });

const ordersOf = async (cookie) => {
  const res = await request(app).get('/v1/orders').set('Cookie', cookie);
  expect(res.status).toBe(200);
  return res.body.data;
};

afterAll(async () => {
  await pool.end();
});

describe('checkout stock guard (Batch 4c-5a)', () => {
  test('1. a sold-out product is refused with 409 out_of_stock', async () => {
    const { cookie, tenantId } = await signupTestShop('Guard Sold');
    const slug = await readShopSlug(tenantId);
    const id = await makeProduct(cookie, 'Empty dress', [0]);
    const res = await buy(slug, [{ productId: id, quantity: 1 }]);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('out_of_stock');
    expect(res.body.error.details[id]).toBe('Empty dress: sold out');
  });

  test('2. asking for more than is left is refused and says how many are left', async () => {
    const { cookie, tenantId } = await signupTestShop('Guard Few');
    const slug = await readShopSlug(tenantId);
    const id = await makeProduct(cookie, 'Last two', [2]);
    const res = await buy(slug, [{ productId: id, quantity: 3 }]);
    expect(res.status).toBe(409);
    expect(res.body.error.details[id]).toBe('Last two: only 2 left');
  });

  test('3. asking for what exists is allowed', async () => {
    const { cookie, tenantId } = await signupTestShop('Guard Enough');
    const slug = await readShopSlug(tenantId);
    const id = await makeProduct(cookie, 'Two left', [2]);
    const res = await buy(slug, [{ productId: id, quantity: 2 }]);
    expect(res.status).toBe(201);
    expect(res.body.data.orderId).toBeTruthy();
  });

  test('4. a refused basket leaves nothing behind (no order)', async () => {
    const { cookie, tenantId } = await signupTestShop('Guard Clean');
    const slug = await readShopSlug(tenantId);
    const id = await makeProduct(cookie, 'Gone', [0]);
    const res = await buy(slug, [{ productId: id, quantity: 1 }]);
    expect(res.status).toBe(409);
    expect(await ordersOf(cookie)).toHaveLength(0);
  });

  test('5. a product whose stock was never counted can still be bought', async () => {
    const { cookie, tenantId } = await signupTestShop('Guard Old')  // short label: a long shop name is cut and its link could end in a dash;
    const slug = await readShopSlug(tenantId);
    const id = await makeProduct(cookie, 'Old product');
    const res = await buy(slug, [{ productId: id, quantity: 5 }]);
    expect(res.status).toBe(201);
  });

  test('6. privacy: with plenty in stock the exact number is not revealed', async () => {
    const { cookie, tenantId } = await signupTestShop('Guard Privacy');
    const slug = await readShopSlug(tenantId);
    const id = await makeProduct(cookie, 'Plenty', [10]);
    const res = await buy(slug, [{ productId: id, quantity: 11 }]);
    expect(res.status).toBe(409);
    expect(res.body.error.details[id]).toBe('Plenty: not enough in stock');
    // WHY THE ID IS REMOVED FIRST: the product id is a random UUID and about 1 in 20 of them
    // contain the letters '10' by chance (e.g. ...cc02371029f4), which made this test fail in CI
    // for no real reason. We take the id out, then check that the stock number never appears.
    expect(JSON.stringify(res.body).split(id).join('')).not.toContain('10');
  });

  test('7. one sold-out item refuses the whole basket', async () => {
    const { cookie, tenantId } = await signupTestShop('Guard Mixed');
    const slug = await readShopSlug(tenantId);
    const good = await makeProduct(cookie, 'Fine item', [20]);
    const bad = await makeProduct(cookie, 'Gone item', [0]);
    const res = await buy(slug, [{ productId: good, quantity: 1 }, { productId: bad, quantity: 1 }]);
    expect(res.status).toBe(409);
    expect(Object.keys(res.body.error.details)).toEqual([bad]);
    expect(await ordersOf(cookie)).toHaveLength(0);
  });

  // (Batch 2, Week 30 Day 3) CHANGED ON PURPOSE. This test used to say "the sizes of one
  // product add up (S=1 and M=1 means 2 available)". That was the old rule, when checkout did
  // not know which size was bought. Now every size is its own stock: a product with named sizes
  // REQUIRES a size, and each size is checked on its own. Real life: if S=1 and M=1, you cannot
  // sell two size-S dresses just because size M is on the shelf. The new rules are tested here
  // and in checkout.holds.test.js.
  test('8. each size is its own stock (S=1 and M=1 does NOT mean 2 of S)', async () => {
    const { cookie, tenantId } = await signupTestShop('Guard Sizes');
    const slug = await readShopSlug(tenantId);
    const id = await makeProduct(cookie, 'Two sizes', [1, 1]);
    const shown = await request(app).get(`/v1/storefront/${slug}/products/${id}`);
    const [s1, s2] = shown.body.data.product.options.variants.map((v) => v.id);
    // two of size S1: only 1 exists -> refused
    expect((await buy(slug, [{ productId: id, variantId: s1, quantity: 2 }])).status).toBe(409);
    // one of each size: both exist -> allowed
    expect((await buy(slug, [
      { productId: id, variantId: s1, quantity: 1 },
      { productId: id, variantId: s2, quantity: 1 },
    ])).status).toBe(201);
  });
});
