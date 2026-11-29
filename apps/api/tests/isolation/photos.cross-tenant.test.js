// ═══════════════════════════════════════════════════════
// FILE: apps/api/tests/isolation/photos.cross-tenant.test.js   (Week 30 Day 3, Feature 3)
// ═══════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Proves one shop can never read, change or even see the photos of another shop's product,
//   even when it knows the other shop's product id.
//
// WHY IMPORTANT
//   A product photo is the face of a business. If shop B could replace shop A's pictures
//   (or put its own address on A's product), it could sabotage A or scam A's shoppers.
//
// DANGER
//   Needs the real database with migration 035. Leaves two throw-away shops behind (the reset
//   script clears them). Part of the pre-push isolation suite: it MUST close the pool in
//   afterAll or the push hangs.
//
// WHAT IT SOLVES
//   Catches a missing tenant lock on product_media, or a controller that trusts an id from
//   the request.
//
// SYSTEM DESIGN PRINCIPLE
//   Defence in depth: the database lock (forced row level security on product_media) is the
//   wall; this test proves the wall is really there for the new door.
//
// RULES
//   1. Shop B using shop A's product id gets 404 for both reading and saving.
//   2. Shop A's photos and cover must be exactly the same after B's attempts.
//   3. B cannot slip A's id in through the body either.
//   4. B can not save A's own photo address on B's product (the folder check).
//
// PRACTICAL EXAMPLE
//   Shop A shows [front, back]. Shop B tries to replace them with [] : 404, and A still has
//   both photos and the same cover.
//
// WHERE USED
//   npm run test:isolation
//
// HOW TO USE
//   cd apps/api && npm test -- isolation/photos   Expect: 5 passed.
//
// ══════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE
// ══════════════════════════════════════════════════════
// 1. B reads A's product photos   = LOOKING IN SOMEONE ELSE'S DISPLAY CASE: 404.
// 2. B saves on A's product       = REPLACING SOMEONE ELSE'S DISPLAY: 404, nothing changes.
// 3. a shop id in the body        = TRYING TO NAME ANOTHER SHOP: refused.
// 4. B uses A's photo address     = BORROWING A'S PHOTO ON B'S PRODUCT: refused (wrong folder).
// 5. afterAll pool.end()          = LOCKING THE DOOR ON THE WAY OUT, so the run can finish.
// ══════════════════════════════════════════════════════

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { pool } from '../../src/db/pool.js';
import { signupTestShop } from '../helpers/categoryKit.js';

dotenv.config();

const saved = {};
const KEYS = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];

let a;
let b;
let aProduct;
let bProduct;

const photoOf = (shop, name) =>
  `https://res.cloudinary.com/demo/image/upload/v1/rahisisha/${shop.tenantId}/${name}.jpg`;

const read = (shop, id) =>
  request(app).get(`/v1/products/${id}/photos`).set('Cookie', shop.cookie);

const save = (shop, id, photos) =>
  request(app).put(`/v1/products/${id}/photos`).set('Cookie', shop.cookie).send({ photos });

async function makeProduct(shop, photos) {
  const p = await request(app).post('/v1/products').set('Cookie', shop.cookie)
    .send({ name: 'Same dress name', priceCents: 100000 });
  const id = p.body.data.id;
  const res = await save(shop, id, photos);
  expect(res.status).toBe(200);
  return id;
}

// beforeAll = runs ONCE first: fake Cloudinary settings, two shops, each with a product called
// the same and its own photos.
beforeAll(async () => {
  for (const k of KEYS) saved[k] = process.env[k];
  process.env.CLOUDINARY_CLOUD_NAME = 'demo';
  process.env.CLOUDINARY_API_KEY = 'test-key';
  process.env.CLOUDINARY_API_SECRET = 'test-secret';

  a = await signupTestShop('PhotoA');
  b = await signupTestShop('PhotoB');
  aProduct = await makeProduct(a, [photoOf(a, 'front'), photoOf(a, 'back')]);
  bProduct = await makeProduct(b, [photoOf(b, 'only')]);
});

afterAll(async () => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
  await pool.end();
});

describe('product photos isolation (Feature 3)', () => {
  test('1. shop B can not read shop A\'s product photos', async () => {
    const res = await read(b, aProduct);
    expect(res.status).toBe(404);
  });

  test('2. shop B can not save on shop A\'s product, and A is unchanged', async () => {
    const before = (await read(a, aProduct)).body.data;
    const res = await save(b, aProduct, []);
    expect(res.status).toBe(404);

    const after = (await read(a, aProduct)).body.data;
    expect(after).toEqual(before);
    expect(after.photos).toHaveLength(2);

    // The cover of A's product is still A's first photo.
    const product = await request(app).get(`/v1/products/${aProduct}`).set('Cookie', a.cookie);
    expect(product.body.data.image_url).toBe(photoOf(a, 'front'));
  });

  test('3. a shop id in the body is refused', async () => {
    const res = await request(app)
      .put(`/v1/products/${bProduct}/photos`)
      .set('Cookie', b.cookie)
      .send({ photos: [], tenantId: a.tenantId });
    expect(res.status).toBe(400);
    expect((await read(b, bProduct)).body.data.photos).toHaveLength(1);
  });

  test('4. shop B can not use shop A\'s photo address on its own product', async () => {
    const res = await save(b, bProduct, [photoOf(a, 'front')]);
    expect(res.status).toBe(400);
    expect(res.body.error.details.photos).toBe('Not a photo uploaded by this shop');
    expect((await read(b, bProduct)).body.data.photos[0].url).toBe(photoOf(b, 'only'));
  });

  test('5. two shops with the same product name keep separate photos', async () => {
    const ra = (await read(a, aProduct)).body.data.photos.map((p) => p.url);
    const rb = (await read(b, bProduct)).body.data.photos.map((p) => p.url);
    expect(ra).toEqual([photoOf(a, 'front'), photoOf(a, 'back')]);
    expect(rb).toEqual([photoOf(b, 'only')]);
  });
});
