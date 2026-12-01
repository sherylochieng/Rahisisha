// =============================================================================
// FILE: apps/api/tests/storefront.search.test.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/storefront.search.test.md   its guide
//   apps/api/src/services/storefrontList.service.js  the query under test
//   apps/api/src/controllers/storefront.controller.js  checks ?q, ?sort and ?cursor
//
// WHY THIS FILE EXISTS: proves the shop page's search and sort work on the real public route.
// WHY IMPORTANT: shoppers use search and "cheapest first"; a wrong order or a leaking search hurts sales and trust.
// DANGER: needs the real database (migration 039 not needed here). Creates throw-away shops.
// WHAT IT SOLVES: catches a broken search, wrong price order, a repeated or skipped product across pages, and bad input crashing the server.
// SYSTEM DESIGN PRINCIPLE: test through the public door (HTTP), the way a stranger's phone does.
// RULES: one behaviour per test, named in plain words.
// HOW TO USE: npm test -- tests/storefront.search.test.js
// WHEN A TEST FAILS: read the name as a sentence; the REAL LIFE comment says who is hurt.
// =============================================================================
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop, readShopSlug } from './helpers/categoryKit.js';

dotenv.config();

const rand = Date.now();
let cookie;
let slug;

// WHAT THIS IS: adds one active product at a given price.
async function addProduct(name, priceCents) {
  const res = await request(app)
    .post('/v1/products')
    .set('Cookie', cookie)
    .send({ name, priceCents, sku: `SR-${rand}-${Math.random().toString(36).slice(2, 7)}`, status: 'active' });
  expect(res.status).toBe(201);
}

// NOTE: a new shop comes with sample products, so the ordering tests search for this run's number (q) to see only their own.
// WHAT THIS IS: the names on a response, in order.
const names = (res) => res.body.data.products.map((p) => p.name);

beforeAll(async () => {
  const shop = await signupTestShop('SR Shop');
  cookie = shop.cookie;
  slug = await readShopSlug(shop.tenantId);
  await addProduct(`Blue Dress ${rand}`, 30000);
  await addProduct(`Red Dress ${rand}`, 10000);
  await addProduct(`Green Top ${rand}`, 20000);
  await addProduct(`50% Sale Belt ${rand}`, 5000);
});

describe('storefront search and sort', () => {
  // REAL LIFE: "do you have a dress?" finds both dresses and nothing else.
  test('1. ?q finds products by name, ignoring capital letters', async () => {
    const res = await request(app).get(`/v1/storefront/${slug}`).query({ q: 'dReSs', limit: 48 });
    expect(res.status).toBe(200);
    expect(names(res).sort()).toEqual([`Blue Dress ${rand}`, `Red Dress ${rand}`]);
  });

  // REAL LIFE: a shopper typing 50% means those letters, not "everything".
  test('2. % and _ in a search are plain letters, not wildcards', async () => {
    const res = await request(app).get(`/v1/storefront/${slug}`).query({ q: '50%', limit: 48 });
    expect(names(res)).toEqual([`50% Sale Belt ${rand}`]);
    const all = await request(app).get(`/v1/storefront/${slug}`).query({ q: '%', limit: 48 });
    expect(names(all)).toEqual([`50% Sale Belt ${rand}`]);
  });

  // REAL LIFE: a search with no match shows an empty shelf, not an error.
  test('3. a search with no match gives an empty list', async () => {
    const res = await request(app).get(`/v1/storefront/${slug}`).query({ q: 'zzzz-nothing' });
    expect(res.status).toBe(200);
    expect(res.body.data.products).toEqual([]);
  });

  // REAL LIFE: "cheapest first" really starts with the cheapest.
  test('4. sort=price_asc and price_desc order by price', async () => {
    const asc = await request(app).get(`/v1/storefront/${slug}`).query({ sort: 'price_asc', limit: 48, q: String(rand) });
    expect(names(asc)).toEqual([`50% Sale Belt ${rand}`, `Red Dress ${rand}`, `Green Top ${rand}`, `Blue Dress ${rand}`]);
    const desc = await request(app).get(`/v1/storefront/${slug}`).query({ sort: 'price_desc', limit: 48, q: String(rand) });
    expect(names(desc)).toEqual([`Blue Dress ${rand}`, `Green Top ${rand}`, `Red Dress ${rand}`, `50% Sale Belt ${rand}`]);
  });

  // REAL LIFE: "More products" on a price sort must not repeat or skip anything.
  test('5. price paging with a bookmark neither repeats nor skips', async () => {
    const first = await request(app).get(`/v1/storefront/${slug}`).query({ sort: 'price_asc', limit: 2, q: String(rand) });
    expect(names(first)).toEqual([`50% Sale Belt ${rand}`, `Red Dress ${rand}`]);
    expect(first.body.nextCursor).toBeTruthy();
    const second = await request(app).get(`/v1/storefront/${slug}`).query({ sort: 'price_asc', limit: 2, q: String(rand), cursor: first.body.nextCursor });
    expect(names(second)).toEqual([`Green Top ${rand}`, `Blue Dress ${rand}`]);
    expect(second.body.nextCursor).toBeNull();
  });

  // REAL LIFE: links shared before this change (a "newest" bookmark) keep working.
  test('6. the default newest sort still pages with its old bookmark', async () => {
    const first = await request(app).get(`/v1/storefront/${slug}`).query({ limit: 2, q: String(rand) });
    expect(first.status).toBe(200);
    const second = await request(app).get(`/v1/storefront/${slug}`).query({ limit: 2, q: String(rand), cursor: first.body.nextCursor });
    expect(second.status).toBe(200);
    expect(names(first).concat(names(second))).toHaveLength(4);
  });

  // REAL LIFE: a bookmark from one sort cannot be replayed on another.
  test('7. a bookmark made for one sort is refused for another', async () => {
    const first = await request(app).get(`/v1/storefront/${slug}`).query({ sort: 'price_asc', limit: 2, q: String(rand) });
    const res = await request(app).get(`/v1/storefront/${slug}`).query({ sort: 'price_desc', cursor: first.body.nextCursor });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation');
  });

  // REAL LIFE: junk typed into the address bar is a clean 400, never a crash.
  test('8. a bad sort or a bad search is a clean 400', async () => {
    expect((await request(app).get(`/v1/storefront/${slug}`).query({ sort: 'cheapest' })).status).toBe(400);
    expect((await request(app).get(`/v1/storefront/${slug}`).query({ sort: "x'; DROP TABLE products;--" })).status).toBe(400);
    expect((await request(app).get(`/v1/storefront/${slug}`).query({ q: 'a'.repeat(61) })).status).toBe(400);
    expect((await request(app).get(`/v1/storefront/${slug}?q=a&q=b`)).status).toBe(400);
  });

  // REAL LIFE: the public card carries About, hours and area; the numbers only while the owner's switch is on.
  // (UPDATED, public contacts) this test now saves with showContacts false to keep proving the numbers stay private.
  test('9. the public shop card has the About and Contact text, and no numbers when the switch is off', async () => {
    const save = await request(app).put('/v1/shop/profile').set('Cookie', cookie).send({
      about: 'We sell dresses', workingHours: 'Mon-Sat 8-6', deliveryAreas: 'Nairobi',
      deliveryNote: 'We deliver in 1-2 days', whatsappNumber: '0711000001', callNumber: '0722000002', showContacts: false,
    });
    expect(save.status).toBe(200);
    const res = await request(app).get(`/v1/storefront/${slug}`);
    expect(res.body.data.shop).toMatchObject({ about: 'We sell dresses', hours: 'Mon-Sat 8-6', area: 'Nairobi', deliveryNote: 'We deliver in 1-2 days' });
    const text = JSON.stringify(res.body);
    expect(text).not.toContain('254711000001');
    expect(text).not.toContain('254722000002');
  });
});
