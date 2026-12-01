**FILE: apps/api/tests/isolation/storefront.featured.cross-tenant.test.js**

## RELATED FILES

- [apps/api/tests/isolation/storefront.featured.cross-tenant.test.js](../../../tests/isolation/storefront.featured.cross-tenant.test.js) the file itself
- [apps/api/docs/tests/isolation/storefront.featured.cross-tenant.test.md](storefront.featured.cross-tenant.test.md) its guide
- [apps/api/src/services/categories.service.js](../../../src/services/categories.service.js) listFeaturedCategories (runs on the shop-locked connection)
- [apps/api/src/services/shopProfile.service.js](../../../src/services/shopProfile.service.js) readPublicCard (public contacts)
- [apps/api/tests/storefront.featured.test.js](../../../tests/storefront.featured.test.js) the single-shop version

## WHY THIS FILE EXISTS

proves one shop's About cards and public contacts never show up on another shop's page.

## WHY IMPORTANT

the About cards use product photos and the Contact buttons use phone numbers; a leak shows one shop's goods or number under another's name.

## DANGER

treat a failure as URGENT, it is a cross-shop leak.

## WHAT IT SOLVES

catches a featured query that forgot the shop lock and a contacts box read from the wrong row.

## SYSTEM DESIGN PRINCIPLE

defence in depth, the database lock (RLS) is tested from the outside.

## HOW TO USE (worked example)

```js
npm test -- tests/isolation/storefront.featured.cross-tenant.test.js
```

## LINE BY LINE

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { pool } from '../../src/db/pool.js';
import { signupTestShop, readShopSlug, categoryIdBySlug } from '../helpers/categoryKit.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
dotenv.config();
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
const rand = Date.now();
async function asShop(tenantId, sql, params = []) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query("SELECT set_config('app.current_tenant', $1, true)", [tenantId]);
    const r = await c.query(sql, params);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
```
WHAT THIS IS: runs one SQL line locked to one shop (like the shop's own connection).

```js
let slugA;
let slugB;
let catSlug;
const photoA = `https://example.com/secret-a-${rand}.jpg`;
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
beforeAll(async () => {
  const a = await signupTestShop('FX A');
  const b = await signupTestShop('FX B');
  slugA = await readShopSlug(a.tenantId);
  slugB = await readShopSlug(b.tenantId);
  const all = await request(app).get('/v1/categories');
  catSlug = all.body.data[all.body.data.length - 1].slug;
  const categoryId = await categoryIdBySlug(catSlug);
  const made = await request(app).post('/v1/products').set('Cookie', a.cookie)
    .send({ name: `FX Hat ${rand}`, priceCents: 1000, categoryId, status: 'active', sku: `FX-${rand}` });
  expect(made.status).toBe(201);
  await asShop(a.tenantId, 'UPDATE products SET image_url = $2 WHERE id = $1', [made.body.data.id, photoA]);
  await request(app).put('/v1/shop/profile').set('Cookie', a.cookie)
    .send({ whatsappNumber: '0733000009', showContacts: true });
});
```
The API only accepts this shop's own Cloudinary address, so the test sets the photo directly (as the shop).

```js
describe('featured aisles and contacts stay inside one shop', () => {
  test('1. shop B never sees shop A\'s cover photo or counts', async () => {
    const res = await request(app).get(`/v1/storefront/${slugB}`).query({ featured: '1' });
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain(photoA);
  });
```
REAL LIFE: shop B's About cards must not use shop A's photo.

```js
  test('2. shop A\'s aisle card carries its own cover', async () => {
    const res = await request(app).get(`/v1/storefront/${slugA}`).query({ featured: '1' });
    const card = res.body.data.featured.find((c) => c.slug === catSlug);
    expect(card.cover).toBe(photoA);
  });
```
REAL LIFE: shop A's own card shows its photo.

```js
  test('3. shop B\'s public card does not carry shop A\'s number', async () => {
    const res = await request(app).get(`/v1/storefront/${slugB}`).query({ featured: '1' });
    expect(JSON.stringify(res.body)).not.toContain('254733000009');
    const own = await request(app).get(`/v1/storefront/${slugA}`);
    expect(own.body.data.shop.contacts.whatsappNumber).toBe('254733000009');
  });
});
```
REAL LIFE: shop A's number never appears on shop B's page.

## IF YOU ONLY READ THIS PART

the About cards use product photos and the Contact buttons use phone numbers; a leak shows one shop's goods or number under another's name.

Use it like this: `npm test -- tests/isolation/storefront.featured.cross-tenant.test.js`


## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, then fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| 1. shop B never sees shop A\ | shop B's About cards must not use shop A's photo. |
| 2. shop A\ | shop A's own card shows its photo. |
| 3. shop B\ | shop A's number never appears on shop B's page. |
