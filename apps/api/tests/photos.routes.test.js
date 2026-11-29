// =============================================================================
// FILE: apps/api/tests/photos.routes.test.js   (Week 30 Day 3, Feature 3: product photos)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Proves the photo doors really work end to end, on the REAL database, through the REAL
//   Express app: GET and PUT /v1/products/:productId/photos. It also proves the database
//   wall of migration 035 ("never more than 3 photos").
//
// WHY IMPORTANT
//   Photos are what shoppers see first. If the cover shortcut (products.image_url) drifts from
//   the first photo, the shop window shows the wrong picture. If a fourth photo or another
//   shop's photo gets in, we have a storage and a trust problem.
//
// DANGER
//   1. Needs the test database with migration 035 applied (npm test runs against it).
//   2. It makes throw-away shops that stay in the test database (the reset script clears them).
//   3. It sets fake Cloudinary settings for the test run and puts the old values back after.
//      The API only CHECKS addresses here; it never calls Cloudinary, so no real account is used.
//
// WHAT IT SOLVES
//   Locks: login needed, order and cover, the limit of 3, repeats, other shop's photo,
//   photos from outside Cloudinary, unknown fields, bad ids, and the database wall.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the promise a user cares about ("my first photo is what shoppers see"), not the
//   internal steps. The internal steps are covered by productPhotos.service.test.js.
//
// RULES
//   1. Every test reads the answer from the API, not from the database, except the wall tests.
//   2. A failed save must leave the old photos untouched.
//   3. Cleaning up: pool.end() in afterAll, or the test run hangs.
//
// PRACTICAL EXAMPLE
//   Test 4: Mama Njeri saves [close-up, front]. The product's image_url must be the close-up.
//   Test 5: she swaps them. image_url must become the front.
//
// DECISIONS
//   - Photo addresses are built with the shop's own folder (rahisisha/<shopId>/...) because
//     that is exactly what a real Cloudinary upload looks like.
//   - The wall tests write straight to product_media through a connection locked to the shop
//     (set_config), the same way the API does, to prove the DATABASE refuses even when the API
//     is bypassed.
//
// WHERE USED
//   npm test in apps/api.
//
// TRADEOFFS
//   + Real database, so it proves the SQL too. - Slower than the fake-db unit test (about a second).
//
// HOW TO USE
//   cd apps/api && npm test -- photos.routes     Expect: 16 passed.
// =============================================================================

// PIECE BY PIECE
//   fakeSettings   = pretend Cloudinary settings (cloud name "demo"), so isShopImageUrl works.
//   photoOf(shop,n)= builds an address like a real upload: .../rahisisha/<shopId>/<n>.jpg
//   putPhotos      = one line to PUT a list as a shop.
//   getPhotos      = one line to GET the list as a shop.
//   direct(sql)    = runs SQL on a connection locked to the shop (to test the database wall).

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop } from './helpers/categoryKit.js';

dotenv.config();

const saved = {};
const KEYS = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];

let shop;      // { cookie, tenantId }
let other;     // a second shop, only used to build "someone else's photo" addresses
let productId;

const photoOf = (s, name) =>
  `https://res.cloudinary.com/demo/image/upload/v1/rahisisha/${s.tenantId}/${name}.jpg`;

const putPhotos = (id, photos, s = shop) =>
  request(app).put(`/v1/products/${id}/photos`).set('Cookie', s.cookie).send({ photos });

const getPhotos = (id, s = shop) =>
  request(app).get(`/v1/products/${id}/photos`).set('Cookie', s.cookie);

const getProduct = (id, s = shop) =>
  request(app).get(`/v1/products/${id}`).set('Cookie', s.cookie);

// Run SQL as the shop (the connection is locked to the shop, like the API's own).
async function direct(sql, params = []) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query("SELECT set_config('app.current_tenant', $1, true)", [shop.tenantId]);
    return await c.query(sql, params);
  } finally {
    await c.query('ROLLBACK');
    c.release();
  }
}

beforeAll(async () => {
  for (const k of KEYS) saved[k] = process.env[k];
  process.env.CLOUDINARY_CLOUD_NAME = 'demo';
  process.env.CLOUDINARY_API_KEY = 'test-key';
  process.env.CLOUDINARY_API_SECRET = 'test-secret';

  shop = await signupTestShop('Photos');
  other = await signupTestShop('PhotosOther');

  const made = await request(app)
    .post('/v1/products')
    .set('Cookie', shop.cookie)
    .send({ name: 'Ankara dress', priceCents: 250000 });
  expect(made.status).toBe(201);
  productId = made.body.data.id;
});

afterAll(async () => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
  await pool.end();
});

describe('product photos (Feature 3)', () => {
  test('1. no login, no photos: both doors answer 401', async () => {
    expect((await request(app).get(`/v1/products/${productId}/photos`)).status).toBe(401);
    expect((await request(app).put(`/v1/products/${productId}/photos`).send({ photos: [] })).status).toBe(401);
  });

  test('2. a new product has no photos', async () => {
    const res = await getPhotos(productId);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { photos: [] }, error: null });
  });

  test('3. saving two photos returns them in order, and GET returns the same', async () => {
    const urls = [photoOf(shop, 'close-up'), photoOf(shop, 'front')];
    const res = await putPhotos(productId, urls);
    expect(res.status).toBe(200);
    expect(res.body.data.photos.map((p) => [p.url, p.position])).toEqual([
      [urls[0], 0],
      [urls[1], 1],
    ]);

    const again = await getPhotos(productId);
    expect(again.body.data.photos.map((p) => p.url)).toEqual(urls);
  });

  test('4. the first photo is the cover: the product image_url matches it', async () => {
    const product = await getProduct(productId);
    expect(product.body.data.image_url).toBe(photoOf(shop, 'close-up'));
  });

  test('5. swapping the order changes the cover', async () => {
    const urls = [photoOf(shop, 'front'), photoOf(shop, 'close-up')];
    const res = await putPhotos(productId, urls);
    expect(res.status).toBe(200);
    expect((await getProduct(productId)).body.data.image_url).toBe(photoOf(shop, 'front'));
  });

  test('6. three photos are allowed', async () => {
    const urls = [photoOf(shop, 'a'), photoOf(shop, 'b'), photoOf(shop, 'c')];
    const res = await putPhotos(productId, urls);
    expect(res.status).toBe(200);
    expect(res.body.data.photos).toHaveLength(3);
  });

  test('7. a fourth photo is refused with a clear message, and the old photos stay', async () => {
    const before = (await getPhotos(productId)).body.data;
    const four = ['a', 'b', 'c', 'd'].map((n) => photoOf(shop, n));
    const res = await putPhotos(productId, four);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation');
    expect(res.body.error.details.photos).toBe('You can add up to 3 photos');
    expect((await getPhotos(productId)).body.data).toEqual(before);
  });

  test('8. the same photo twice is refused', async () => {
    const res = await putPhotos(productId, [photoOf(shop, 'a'), photoOf(shop, 'a')]);
    expect(res.status).toBe(400);
    expect(res.body.error.details.photos).toMatch(/twice/);
  });

  test('9. another shop\'s photo address is refused', async () => {
    const res = await putPhotos(productId, [photoOf(other, 'theirs')]);
    expect(res.status).toBe(400);
    expect(res.body.error.details.photos).toBe('Not a photo uploaded by this shop');
  });

  test('10. an address outside our Cloudinary is refused (one bad address refuses the lot)', async () => {
    const res = await putPhotos(productId, [photoOf(shop, 'ok'), 'https://evil.example.com/x.jpg']);
    expect(res.status).toBe(400);
    expect(res.body.error.details.photos).toBe('Not a photo uploaded by this shop');
  });

  test('11. unknown fields in the body are refused (no tenantId, no position)', async () => {
    const res = await request(app)
      .put(`/v1/products/${productId}/photos`)
      .set('Cookie', shop.cookie)
      .send({ photos: [], tenantId: other.tenantId });
    expect(res.status).toBe(400);
  });

  test('12. an empty list removes every photo and clears the cover', async () => {
    const res = await putPhotos(productId, []);
    expect(res.status).toBe(200);
    expect(res.body.data.photos).toEqual([]);
    expect((await getProduct(productId)).body.data.image_url).toBeNull();
  });

  test('13. a nonsense id and an unknown product both answer 404', async () => {
    expect((await getPhotos('not-an-id')).status).toBe(404);
    expect((await getPhotos('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')).status).toBe(404);
    expect((await putPhotos('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', [])).status).toBe(404);
  });

  test('14. the database refuses a photo in a fourth seat (position 3)', async () => {
    await expect(
      direct(
        `INSERT INTO product_media (tenant_id, product_id, original_url, position)
         VALUES ($1, $2, 'https://x', 3)`,
        [shop.tenantId, productId]
      )
    ).rejects.toThrow(/product_media_position_range/);
  });

  test('15. the database refuses two photos in the same seat', async () => {
    await putPhotos(productId, [photoOf(shop, 'seat')]); // seat 0 is now taken
    await expect(
      direct(
        `INSERT INTO product_media (tenant_id, product_id, original_url, position)
         VALUES ($1, $2, 'https://y', 0)`,
        [shop.tenantId, productId]
      )
    ).rejects.toThrow(/product_media_product_position_unique/);
  });

  test('16. a saved photo is marked approved (the owner chose it)', async () => {
    const r = await direct(
      'SELECT approved FROM product_media WHERE product_id = $1 AND position = 0',
      [productId]
    );
    expect(r.rows[0].approved).toBe(true);
  });
});
