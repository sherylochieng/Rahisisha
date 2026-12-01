**FILE: apps/api/tests/storefront.featured.test.js**

## RELATED FILES

- [apps/api/tests/storefront.featured.test.js](../../tests/storefront.featured.test.js) the file itself
- [apps/api/docs/tests/storefront.featured.test.md](storefront.featured.test.md) its guide
- [apps/api/src/services/categories.service.js](../../src/services/categories.service.js) listFeaturedCategories (the query tested here)
- [apps/api/src/controllers/storefront.controller.js](../../src/controllers/storefront.controller.js) ?featured=1 and the contacts box on the card
- [apps/api/src/services/shopProfile.service.js](../../src/services/shopProfile.service.js) readPublicCard (public contacts rule)
- [apps/api/tests/isolation/storefront.featured.cross-tenant.test.js](../../tests/isolation/storefront.featured.cross-tenant.test.js) the two-shop version

## WHY THIS FILE EXISTS

proves the About cards get the shop's biggest aisles with a cover photo, and that the public contacts follow the owner's switch.

## WHY IMPORTANT

the About section and the Contact buttons are built on these answers.

## DANGER

needs the test database (signupTestShop) and the ten seeded categories.

## WHAT IT SOLVES

catches an empty aisle shown as a card, a card with a draft's photo, aisles in the wrong order, and a hidden number that leaks.

## SYSTEM DESIGN PRINCIPLE

test through the real public door (HTTP), like a shopper's phone.

## HOW TO USE (worked example)

```js
npm test -- tests/storefront.featured.test.js
```

## LINE BY LINE

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop, readShopSlug, categoryIdBySlug } from './helpers/categoryKit.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
dotenv.config();
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
const rand = Date.now();
let cookie;
let slug;
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
async function add(name, categorySlug, { status = 'active', image } = {}) {
  const categoryId = await categoryIdBySlug(categorySlug);
  const res = await request(app).post('/v1/products').set('Cookie', cookie).send({
    name, priceCents: 1000, categoryId, status,
    sku: `FT-${rand}-${Math.random().toString(36).slice(2, 7)}`,
    ...(image ? { imageUrl: image } : {}),
  });
  expect(res.status).toBe(201);
  return res.body.data;
}
```
WHAT THIS IS: adds one product in an aisle (by slug), optionally with a photo address and status.

```js
const featured = () => request(app).get(`/v1/storefront/${slug}`).query({ featured: '1' });
```
WHAT THIS IS: the public answer with the featured aisles asked for.

```js
beforeAll(async () => {
  const shop = await signupTestShop('FT Shop');
  cookie = shop.cookie;
  slug = await readShopSlug(shop.tenantId);
});
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
describe('storefront featured aisles and public contacts', () => {
  test('1. featured is only sent when asked for', async () => {
    const res = await request(app).get(`/v1/storefront/${slug}`);
    expect(res.body.data.featured).toBeUndefined();
  });
```
REAL LIFE: an ordinary page load must not pay for the About cards.

```js
  test('2. aisles come biggest first and count only active products', async () => {
    const all = await request(app).get('/v1/categories');
    const slugs = (all.body.data || []).map((c) => c.slug);
    expect(slugs.length).toBeGreaterThan(1);
    const [big, small] = slugs;
    await add(`B1 ${rand}`, big);
    await add(`B2 ${rand}`, big);
    await add(`B3 ${rand}`, big);
    await add(`S1 ${rand}`, small);
    await add(`Draft ${rand}`, small, { status: 'draft' });
    const res = await featured();
    expect(res.status).toBe(200);
    const list = res.body.data.featured;
    const mine = list.filter((c) => c.slug === big || c.slug === small);
    const iBig = list.findIndex((c) => c.slug === big);
    const iSmall = list.findIndex((c) => c.slug === small);
    expect(iBig).toBeGreaterThanOrEqual(0);
    expect(iBig).toBeLessThan(iSmall);
    expect(mine.find((c) => c.slug === small).count).toBe(1);
    expect(Object.keys(list[0]).sort()).toEqual(['count', 'cover', 'name', 'slug']);
  });
```
REAL LIFE: the fullest rack comes first, and a draft never counts.

```js
  test('3. at most six aisles', async () => {
    const res = await featured();
    expect(res.body.data.featured.length).toBeLessThanOrEqual(6);
  });
```
REAL LIFE: no more than six cards on the About section.

```js
  test('4. an aisle whose products have no photo has a null cover', async () => {
    const res = await featured();
    const noPhoto = res.body.data.featured.find((c) => c.cover === null);
    expect(noPhoto).toBeTruthy();
  });
```
REAL LIFE: an aisle with no photos still shows a card (cover null), it just has a letter tile.

```js
  test('5. the public card carries the contacts while the switch is on, and null when it is off', async () => {
    await request(app).put('/v1/shop/profile').set('Cookie', cookie)
      .send({ whatsappNumber: '0711000001', callNumber: '0722000002', showContacts: true });
    const on = await request(app).get(`/v1/storefront/${slug}`);
    expect(on.body.data.shop.contacts).toEqual({ whatsappNumber: '254711000001', callNumber: '254722000002' });
    await request(app).put('/v1/shop/profile').set('Cookie', cookie).send({ showContacts: false });
    const off = await request(app).get(`/v1/storefront/${slug}`);
    expect(off.body.data.shop.contacts).toBeNull();
    expect(JSON.stringify(off.body)).not.toContain('254711000001');
  });
});
```
REAL LIFE: the Contact buttons appear for shoppers while the owner allows it.

## IF YOU ONLY READ THIS PART

the About section and the Contact buttons are built on these answers.

Use it like this: `npm test -- tests/storefront.featured.test.js`


## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, then fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| 1. featured is only sent when asked for | an ordinary page load must not pay for the About cards. |
| 2. aisles come biggest first and count only active products | the fullest rack comes first, and a draft never counts. |
| 3. at most six aisles | no more than six cards on the About section. |
| 4. an aisle whose products have no photo has a null cover | an aisle with no photos still shows a card (cover null), it just has a letter tile. |
| 5. the public card carries the contacts while the switch is on, and null when it is off | the Contact buttons appear for shoppers while the owner allows it. |
