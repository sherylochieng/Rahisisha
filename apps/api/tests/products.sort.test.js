// =============================================================================
// FILE: apps/api/tests/products.sort.test.js   (Week 30 Day 5, Products list: newest and oldest first)
// =============================================================================
//
// RELATED FILES
//   Guide:     apps/api/docs/tests/products.sort.test.md
//   Tests:     apps/api/src/controllers/products.controller.js (listProducts uses SORT_SQL),
//              apps/api/src/services/productFilters.js (SORT_WORDS, SORT_SQL, parseProductFilters)
//   Siblings:  apps/api/tests/productFilters.test.js (pure sort rules), apps/api/tests/products.listing.test.js,
//              apps/api/tests/helpers/categoryKit.js (signupTestShop)
//
// WHY THIS FILE EXISTS: before this, the list was ordered by product id (a random code), so a product you had just
//   added could be buried anywhere. This file proves the list now comes newest first (or oldest first on request) and
//   that Load more (the cursor) walks the whole list in that order with no product skipped or repeated.
// WHY IMPORTANT / DANGER: a wrong comparison in the cursor SQL would silently hide or repeat products on page 2.
//   Nobody gets an error; an owner just thinks a product is missing.
// SYSTEM DESIGN: test layer. test -> supertest -> app -> products.routes -> listProducts -> Postgres (RLS).
//   The cursor is still the last product's id; the SQL compares (created_at, id) as a pair.
// WHERE USED: cd apps/api && npm test -- products.sort      Expect: 6 passed.
// HOW TO USE: add a product to the world, then add a test with the expected order.
// REUSE IN FUTURE PROJECTS: (a) salon app: newest bookings first with Load more. (b) farm marketplace: newest
//   produce first. Copy the world builder and the walk() helper.
// WHEN SOMETHING GOES WRONG
//   - Test 1 or 2 fails: ORDER BY in SORT_SQL points the wrong way.
//   - Test 4 or 5 lists a product twice or misses one: the cursor comparison direction does not match ORDER BY.
//   - Test 6 fails with 200: parseProductFilters stopped refusing unknown sort words.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   world  = four products made one after another with a short wait, so their dates differ.
//   keys() = the short names of a response, in the order returned (NOT sorted: order is what we test).
//   walk() = follows nextCursor page by page, one product per page, and collects the names.

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';

dotenv.config();

const rand = Date.now();
// The unique word every product name carries, so only this file's products are listed.
const WORD = `Srt${rand}`;
let cookie;
const ORDER_MADE = ['first', 'second', 'third', 'fourth'];

// pause(ms): WHAT THIS IS: a tiny wait so each product gets a different created_at.
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// keys(res): the short names in the order the API returned them.
const keys = (res) => res.body.data.map((p) => p.name.replace(`${WORD} `, ''));

// ask(query): GET the list for this file's products only.
const ask = (query = '') =>
  request(app).get(`/v1/products?limit=100&q=${WORD}${query ? `&${query}` : ''}`).set('Cookie', cookie);

// walk(sort): follows nextCursor with limit=1 and returns the names in the order met.
async function walk(sort) {
  const seen = [];
  let cursor = null;
  for (let i = 0; i < 10; i += 1) {
    const url = `/v1/products?limit=1&q=${WORD}&sort=${sort}${cursor ? `&cursor=${cursor}` : ''}`;
    const res = await request(app).get(url).set('Cookie', cookie);
    expect(res.status).toBe(200);
    seen.push(...keys(res));
    cursor = res.body.nextCursor;
    if (!cursor) break;
  }
  return seen;
}

beforeAll(async () => {
  ({ cookie } = await signupTestShop('Sort'));
  for (const key of ORDER_MADE) {
    const res = await request(app).post('/v1/products').set('Cookie', cookie).send({
      name: `${WORD} ${key}`, priceCents: 10000, sku: `${key.toUpperCase().slice(0, 3)}-${rand}`,
    });
    expect(res.status).toBe(201);
    await pause(15);
  }
});

describe('products list order: newest and oldest first', () => {
  // REAL LIFE: Amina adds a product and opens Products; it must be at the top, not buried.
  test('1. with no sort word the newest product comes first', async () => {
    const res = await ask();
    expect(res.status).toBe(200);
    expect(keys(res)).toEqual([...ORDER_MADE].reverse());
  });

  // REAL LIFE: the owner taps "Oldest first" to see the first things she ever added.
  test('2. sort=oldest lists the first product made first', async () => {
    expect(keys(await ask('sort=oldest'))).toEqual(ORDER_MADE);
  });

  // REAL LIFE: the page sends sort=newest explicitly; it must equal the default.
  test('3. sort=newest is the same as the default', async () => {
    expect(keys(await ask('sort=newest'))).toEqual(keys(await ask()));
  });

  // REAL LIFE: Load more on a big list must continue exactly where the page stopped.
  test('4. Load more walks newest first with nothing skipped or repeated', async () => {
    expect(await walk('newest')).toEqual([...ORDER_MADE].reverse());
  });

  // REAL LIFE: the same, for oldest first.
  test('5. Load more walks oldest first with nothing skipped or repeated', async () => {
    expect(await walk('oldest')).toEqual(ORDER_MADE);
  });

  // REAL LIFE: a mistyped address must say what is wrong, not silently list in some order.
  test('6. an unknown sort word is refused (400) naming sort', async () => {
    const res = await ask('sort=cheapest');
    expect(res.status).toBe(400);
    expect(res.body.error.details.sort).toBe('Use newest or oldest');
  });
});
