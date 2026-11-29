// ═══════════════════════════════════════════════════════════
// FILE: apps/api/tests/storefrontProduct.routes.test.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Proves GET /v1/storefront/:slug/products/:productId works end to end
//   against the real database: the right product, only public fields, photos
//   in the owner's order, sizes as words, and a plain 404 for everything that
//   should not be seen.
//
// WHY IMPORTANT
//   This is a door open to strangers. Each "no" must be tested as hard as each "yes".
//
// DANGER (what breaks without it)
//   A draft, deleted or badly-addressed product could show up, or a stock
//   number could leak, with nothing to warn you.
//
// WHAT IT SOLVES
//   13 checks of the public product answer. The cross-shop check lives in
//   tests/isolation/storefrontProduct.cross-tenant.test.js.
//
// SYSTEM DESIGN PRINCIPLE
//   Test through the same door a stranger uses (no cookie), with a real
//   shop built by the signup helper.
//
// RULES
//   - No cookie on the public calls. Cookies are used only to SET UP the shop.
//   - Fake CLOUDINARY_* values so the photo save accepts our test addresses.
//   - Close the database pool at the end.
//
// PRACTICAL EXAMPLE
//   A shop makes an active "Ankara dress" with 2 photos and sizes M (2 left)
//   and L (20). A stranger asks for it and sees the photos in order, the size
//   words, and no stock number.
//
// DECISIONS
//   One shop and a handful of products built once in beforeAll.
//
// WHERE USED
//   `npm test` and CI.
//
// TRADEOFFS
//   + Real database, real guards. - A little slower than the service test.
//
// HOW TO USE
//   npm test -- storefrontProduct.routes
// ═══════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE (how to read this file, in simple words)
// ═══════════════════════════════════════════════════════════
//
//   Read it top to bottom, like a story:
//   1. THE TOOLS (imports and helpers): what we borrow and the ready-made
//      pretend data each test starts from.
//        - supertest calls the real Express app in memory, like a browser
//          would, with no server to start.
//        - Remembers the Cloudinary settings so the test can set fake ones
//          and restore the real ones after.
//        - Builds a photo address that passes the same safety check
//          (isShopImageUrl) real uploads pass: this shop's own Cloudinary
//          folder.
//        - Helper: the shop creates a product through the real API and we
//          keep its id.
//        - Helper: what a shopper's phone does, a plain GET with no login.
//        - Builds a real shop: signup, then an active dress (two photos;
//          sizes M=2, L=20, S=0), a plain mug and a draft.
//        - Restores settings and closes the database pool so the test run can
//          finish.
//   2. THE CHECKS: each test() below is one sentence about how the app
//      must behave. Above every test a "REAL LIFE" line says what that
//      means for a real shopper or shop owner, in plain words.
//   3. IF ONE FAILS: the test name reads like a sentence, so read it,
//      then read the REAL LIFE line above it to see what would break.
// ═══════════════════════════════════════════════════════════

// WHAT THIS IS: supertest calls the real Express app in memory, like a browser would, with no server
//   to start.
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop, readShopSlug } from './helpers/categoryKit.js';

dotenv.config();

// WHAT THIS IS: Remembers the Cloudinary settings so the test can set fake ones and restore the real
//   ones after.
const saved = {};
const KEYS = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];

let shop;
let slug;
let dress; // active, 2 photos, sizes
let plain; // active, no photos, no sizes
let draft; // draft product

// WHAT THIS IS: Builds a photo address that passes the same safety check (isShopImageUrl) real
//   uploads pass: this shop's own Cloudinary folder.
const photoOf = (name) =>
  `https://res.cloudinary.com/demo/image/upload/v1/rahisisha/${shop.tenantId}/${name}.jpg`;

// WHAT THIS IS: Helper: the shop creates a product through the real API and we keep its id.
const make = async (body) => {
  const r = await request(app).post('/v1/products').set('Cookie', shop.cookie).send(body);
  expect(r.status).toBe(201);
  return r.body.data.id;
};

// WHAT THIS IS: Helper: what a shopper's phone does, a plain GET with no login.
const getPublic = (id, s = slug) => request(app).get(`/v1/storefront/${s}/products/${id}`);

// WHAT THIS IS: Builds a real shop: signup, then an active dress (two photos; sizes M=2, L=20, S=0),
//   a plain mug and a draft.
beforeAll(async () => {
  for (const k of KEYS) saved[k] = process.env[k];
  process.env.CLOUDINARY_CLOUD_NAME = 'demo';
  process.env.CLOUDINARY_API_KEY = 'test-key';
  process.env.CLOUDINARY_API_SECRET = 'test-secret';

  shop = await signupTestShop('SFProduct');
  slug = await readShopSlug(shop.tenantId);

  dress = await make({ name: 'Ankara dress', description: 'Cotton, lined', priceCents: 250000, status: 'active' });
  const ph = await request(app).put(`/v1/products/${dress}/photos`).set('Cookie', shop.cookie)
    .send({ photos: [photoOf('front'), photoOf('back')] });
  expect(ph.status).toBe(200);
  const sz = await request(app).put(`/v1/products/${dress}/variants`).set('Cookie', shop.cookie)
    .send({ option1Name: 'Size', variants: [
      { option1Value: 'M', stock: 2 },
      { option1Value: 'L', stock: 20 },
      { option1Value: 'S', stock: 0 },
    ] });
  expect(sz.status).toBe(200);

  plain = await make({ name: 'Plain mug', priceCents: 50000, status: 'active' });
  draft = await make({ name: 'Secret draft', priceCents: 99000, status: 'draft' });
});

// WHAT THIS IS: Restores settings and closes the database pool so the test run can finish.
afterAll(async () => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
  await pool.end();
});

describe('public product page data (Feature 3b)', () => {
  // REAL LIFE: A shopper opens the dress and gets 200, the product and the shop card.
  test('1. an active product is public: 200 with the shop card and the product', async () => {
    const res = await getPublic(dress);
    expect(res.status).toBe(200);
    expect(res.body.error).toBeNull();
    expect(res.body.data.product.name).toBe('Ankara dress');
    expect(res.body.data.product.description).toBe('Cotton, lined');
    expect(res.body.data.product.price_cents).toBe(250000);
    expect(res.body.data.shop.slug).toBe(slug);
  });

  // REAL LIFE: Front photo first, then back, as the owner set them.
  test('2. photos come out in the owner\'s order, front first', async () => {
    const res = await getPublic(dress);
    expect(res.body.data.product.photos).toEqual([
      { url: photoOf('front'), position: 0 },
      { url: photoOf('back'), position: 1 },
    ]);
  });

  // REAL LIFE: The owner swaps the order and the new first photo leads, so the cover change
  //   really reaches shoppers.
  test('3. after "make cover" the new first photo leads', async () => {
    const id = await make({ name: 'Swap me', priceCents: 1000, status: 'active' });
    await request(app).put(`/v1/products/${id}/photos`).set('Cookie', shop.cookie)
      .send({ photos: [photoOf('one'), photoOf('two')] });
    await request(app).put(`/v1/products/${id}/photos`).set('Cookie', shop.cookie)
      .send({ photos: [photoOf('two'), photoOf('one')] });
    const res = await getPublic(id);
    expect(res.body.data.product.photos.map((p) => p.url)).toEqual([photoOf('two'), photoOf('one')]);
  });

  // REAL LIFE: M is low (2 left), L in stock, S sold out, and the option name 'Size' is returned.
  test('4. sizes come out as words, with "left" only for the low size', async () => {
    const res = await getPublic(dress);
    const sizes = res.body.data.product.options.variants;
    const by = Object.fromEntries(sizes.map((v) => [v.option1_value, v]));
    expect(by.M.stock_label).toBe('low');
    expect(by.M.left).toBe(2);
    expect(by.L.stock_label).toBe('in_stock');
    expect(by.L.left).toBeNull();
    expect(by.S.stock_label).toBe('sold_out');
    expect(res.body.data.product.options.option1_name).toBe('Size');
  });

  // REAL LIFE: The L size holds 20, but '20' and a stock field never appear in the JSON.
  test('5. no raw stock number anywhere in the answer', async () => {
    const res = await getPublic(dress);
    expect(JSON.stringify(res.body)).not.toMatch(/"stock":/);
    expect(JSON.stringify(res.body)).not.toMatch(/\b20\b/); // the L size holds 20, it must not leak
  });

  // REAL LIFE: The product has exactly the 7 public fields, nothing extra.
  test('6. only public product fields come out', async () => {
    const res = await getPublic(dress);
    expect(Object.keys(res.body.data.product).sort()).toEqual(
      ['description', 'id', 'name', 'options', 'photos', 'price_cents', 'stock_label'].sort()
    );
  });

  // REAL LIFE: The plain mug works: empty photos, in stock, no sizes.
  test('7. a product with no photos and no sizes is still fine', async () => {
    const res = await getPublic(plain);
    expect(res.status).toBe(200);
    expect(res.body.data.product.photos).toEqual([]);
    expect(res.body.data.product.stock_label).toBe('in_stock');
    expect(res.body.data.product.options.variants).toEqual([]);
  });

  // REAL LIFE: A draft is a 404, so unfinished products stay hidden.
  test('8. a draft product is a plain 404', async () => {
    const res = await getPublic(draft);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('not_found');
  });

  // REAL LIFE: Archived means the owner took it off sale, so shoppers get 404.
  test('9. an archived product is a plain 404', async () => {
    const id = await make({ name: 'Old stock', priceCents: 1000, status: 'active' });
    await request(app).patch(`/v1/products/${id}`).set('Cookie', shop.cookie).send({ status: 'archived' });
    expect((await getPublic(id)).status).toBe(404);
  });

  // REAL LIFE: Visible, then deleted, then 404: the page follows the owner's actions at once.
  test('10. a deleted product is a plain 404', async () => {
    const id = await make({ name: 'Gone soon', priceCents: 1000, status: 'active' });
    expect((await getPublic(id)).status).toBe(200);
    await request(app).delete(`/v1/products/${id}`).set('Cookie', shop.cookie);
    expect((await getPublic(id)).status).toBe(404);
  });

  // REAL LIFE: Junk ids ('abc', a SQL trick) get a calm 404, never a crash or a database error.
  test('11. a made-up id is a plain 404, not a crash', async () => {
    for (const bad of ['not-an-id', '123', "x'--"]) {
      expect((await getPublic(bad)).status).toBe(404);
    }
    expect((await getPublic('00000000-0000-4000-8000-000000000000')).status).toBe(404);
  });

  // REAL LIFE: A wrong shop slug is a 404.
  test('12. an unknown shop address is a 404', async () => {
    expect((await getPublic(dress, 'no-such-shop-xyz')).status).toBe(404);
  });

  // REAL LIFE: The shop's phone or WhatsApp number never appears on this public endpoint.
  test('13. the shop card never carries a phone number', async () => {
    const res = await getPublic(dress);
    expect(JSON.stringify(res.body.data.shop)).not.toMatch(/phone|whatsapp/i);
  });
});
