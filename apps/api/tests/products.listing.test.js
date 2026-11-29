// =============================================================================
// FILE: apps/api/tests/products.listing.test.js   (Week 30 Day 3, Products page, step 1)
// =============================================================================
//
// RELATED FILES
//   Guide:     apps/api/docs/tests/products.listing.test.md
//   Tests:     apps/api/src/controllers/products.controller.js (list, create, PATCH, summary),
//              apps/api/src/services/productFilters.js, apps/api/src/services/productCounts.service.js,
//              apps/api/src/routes/products.routes.js, sql/migrations/037_product_marketplace_flag.sql
//   Siblings:  apps/api/tests/productFilters.test.js (pure rules),
//              apps/api/tests/isolation/products.listing.cross-tenant.test.js (two shops),
//              apps/api/tests/helpers/categoryKit.js (signupTestShop)
//
// WHY THIS FILE EXISTS
//   The owner's Products page needs a marketplace switch per product, filters (visible,
//   hidden, marketplace, low, sold out, not counted), a search and a counts endpoint for the
//   filter pills. This file proves all of it against the real database.
//
// WHY IMPORTANT
//   The pills show numbers and the lists behind them must match exactly. A wrong filter
//   would hide a sold-out product from the owner's "restock" list, or show hidden products
//   as visible.
//
// DANGER
//   1. A PATCH of listInMarketplace:false that is turned into "not sent" would make the
//      switch impossible to turn off (tests 5 and 6).
//   2. The summary route placed below /:id would answer 404 (test 1).
//   3. Counting a whole list (the shop starts with sample products) makes a test fragile; this
//      file searches for its own unique word instead.
//
// WHAT IT SOLVES
//   Proves the switch (default off, create, set, turn off, keep on other edits, bad value),
//   every filter alone and combined, the search (case, code, % escape), paging through a
//   filtered list, bad words (400), and that each pill count equals its list.
//
// SYSTEM DESIGN
//   Layer: route-level test (HTTP -> controller -> service -> Postgres with row level
//   security). Flow: supertest -> app -> req.db (this shop only). Scale: one test shop with
//   ~9 products. Must never: leave another test's data assumptions in place; it builds its own shop.
//
// SYSTEM DESIGN PRINCIPLE
//   "Each test file builds its own world": a fresh shop and uniquely named products, found by
//   a unique search word. Single source of truth: pill == list.
//
// RULES
//   1. Never hard-code a phone number. 2. Never count a whole list without a unique word,
//   except test 20 which compares two answers from the same shop. 3. Never edit a test just to
//   pass; decide if the code or the test is wrong.
//
// WHY IT IS USED
//   Runs in npm test and CI.
//
// PRACTICAL EXAMPLE
//   Wanjiru has 9 products. She taps "Low stock" and sees exactly the one with 2 left; the pill
//   said 1. Test 20 checks that pill and list agree for every pill.
//
// DECISIONS
//   - Stock is set through the real variants API (PUT), not by inserting rows, so the test
//     proves the same path the owner's form uses.
//   - Tests share one world built in beforeAll and run in order.
//
// WHERE USED
//   cd apps/api && npm test -- products.listing
//
// TRADEOFFS
//   + Real database, real SQL. - Leaves one test shop behind (reset-db.sh clears it).
//
// HOW TO USE
//   cd apps/api && npm test -- products.listing     Expect: 22 passed.
//   Add a filter: add a product to the world if needed, then a test with the expected names.
//
// REUSE IN FUTURE PROJECTS
//   (a) Salon app: the same "build a small world, filter it, compare pill with list" pattern
//   for services. (b) Farm marketplace: for crops. Copy the world builder and the byName helper.
//
// WHEN SOMETHING GOES WRONG
//   - Test 1 fails with 404: the summary route moved below /:id in products.routes.js.
//   - A filter test lists too many: the SQL in FILTER_SQL changed; compare with the rule.
//   - Test 20 fails for one pill: that pill's rule differs between productCounts.service.js
//     and productFilters.js; make both use the same rule.
//   - "column list_in_marketplace does not exist": the database was not rebuilt from
//     SCHEMA.sql (run scripts/reset-db.sh).
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   world   = a small shop with nine products on purpose: each one is a different case.
//   names() = the list of names a call returned, sorted, so tests compare plain lists.
//   ask()   = one GET of the list with the unique word added, so sample products stay out.

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';

dotenv.config();

const rand = Date.now();
// The unique word every product name carries, so searches find only this file's products.
const WORD = `Lst${rand}`;
let cookie;
const made = {}; // key -> product id

// create(key, extra, stock): makes one product through the real API.
//   stock = a number (sets one stock row), or undefined (never counted).
async function create(key, extra, stock) {
  const res = await request(app).post('/v1/products').set('Cookie', cookie).send({
    name: `${WORD} ${key}`,
    priceCents: 10000,
    sku: `${key.toUpperCase().slice(0, 3)}-${rand}`,
    ...extra,
  });
  expect(res.status).toBe(201);
  made[key] = res.body.data.id;
  if (stock !== undefined) {
    const put = await request(app).put(`/v1/products/${res.body.data.id}/variants`).set('Cookie', cookie).send({
      option1Name: null, option2Name: null,
      variants: [{ option1Value: null, option2Value: null, stock, priceCents: null }],
    });
    expect(put.status).toBe(200);
  }
  return res.body.data;
}

// ask(query): GET the list with this file's unique word (plus anything else), returns the response.
const ask = (query = '') =>
  request(app).get(`/v1/products?limit=100&q=${WORD}${query ? `&${query}` : ''}`).set('Cookie', cookie);

// names(res): the product keys ("plenty", "low" ...) that a response contains, sorted.
const names = (res) =>
  res.body.data.map((p) => p.name.replace(`${WORD} `, '')).sort();

beforeAll(async () => {
  ({ cookie } = await signupTestShop('Listing'));
  // plenty: active, 10 in stock, off the marketplace
  await create('plenty', { status: 'active' }, 10);
  // low: active, 2 left, on the marketplace
  await create('low', { status: 'active', listInMarketplace: true }, 2);
  // out: active, 0 left
  await create('out', { status: 'active' }, 0);
  // none: active, stock never counted
  await create('none', { status: 'active' });
  // draft: hidden from buyers, 10 in stock, on the marketplace switch (but hidden)
  await create('draft', { status: 'draft', listInMarketplace: true }, 10);
  // archived: hidden, 5 in stock
  await create('archived', { status: 'archived' }, 5);
  // percent: a name with a literal % in it, to prove the search escapes it
  await create('50% off', { status: 'active' }, 10);
  // three and four: the EDGE of "running low" (the line is 3). 3 is low, 4 is not.
  await create('three', { status: 'active' }, 3);
  await create('four', { status: 'active' }, 4);
});

describe('product marketplace switch, filters, search and counts', () => {
  // REAL LIFE: the page opens; if "summary" were read as a product id the pills would all fail.
  test('1. the summary needs a login, and answers 200 (not 404) when logged in', async () => {
    const anon = await request(app).get('/v1/products/summary');
    expect(anon.status).toBe(401);
    const ok = await request(app).get('/v1/products/summary').set('Cookie', cookie);
    expect(ok.status).toBe(200);
  });

  // REAL LIFE: nothing may appear on the marketplace unless the owner chose it.
  test('2. a product made without the switch is off the marketplace', async () => {
    const res = await request(app).get(`/v1/products/${made.plenty}`).set('Cookie', cookie);
    expect(res.body.data.list_in_marketplace).toBe(false);
  });

  // REAL LIFE: the owner ticks the marketplace box while adding a product.
  test('3. a product can be created already on the marketplace', async () => {
    const res = await request(app).get(`/v1/products/${made.low}`).set('Cookie', cookie);
    expect(res.body.data.list_in_marketplace).toBe(true);
  });

  // REAL LIFE: the owner flips the switch on a row in the list.
  test('4. PATCH can switch it on', async () => {
    const res = await request(app).patch(`/v1/products/${made.plenty}`).set('Cookie', cookie).send({ listInMarketplace: true });
    expect(res.status).toBe(200);
    expect(res.body.data.list_in_marketplace).toBe(true);
  });

  // REAL LIFE: a switch that can only be turned on is broken. false must reach the database.
  test('5. PATCH can switch it OFF again (false is not "not sent")', async () => {
    const res = await request(app).patch(`/v1/products/${made.plenty}`).set('Cookie', cookie).send({ listInMarketplace: false });
    expect(res.status).toBe(200);
    expect(res.body.data.list_in_marketplace).toBe(false);
  });

  // REAL LIFE: the owner fixes a price; the marketplace choice must not change.
  test('6. a PATCH that does not mention it keeps it as it was', async () => {
    const res = await request(app).patch(`/v1/products/${made.low}`).set('Cookie', cookie).send({ priceCents: 12000 });
    expect(res.body.data.list_in_marketplace).toBe(true);
    expect(Number(res.body.data.price_cents)).toBe(12000);
  });

  // REAL LIFE: a typo like "yes" must be refused, not turned into something.
  test('7. a value that is not true or false is refused (400)', async () => {
    const res = await request(app).patch(`/v1/products/${made.low}`).set('Cookie', cookie).send({ listInMarketplace: 'yes' });
    expect(res.status).toBe(400);
  });

  // REAL LIFE: the owner's list must show each row's switch.
  test('8. the list carries list_in_marketplace for every product', async () => {
    const res = await ask();
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(9);
    for (const p of res.body.data) expect(typeof p.list_in_marketplace).toBe('boolean');
  });

  // REAL LIFE: tapping "Visible to buyers" shows only what buyers can see.
  test('9. show=visible lists only active products', async () => {
    expect(names(await ask('show=visible'))).toEqual(['50% off', 'four', 'low', 'none', 'out', 'plenty', 'three']);
  });

  // REAL LIFE: tapping "Hidden" shows drafts and archived products together.
  test('10. show=hidden lists drafts and archived products', async () => {
    expect(names(await ask('show=hidden'))).toEqual(['archived', 'draft']);
  });

  // REAL LIFE: "On the marketplace" shows exactly the ticked ones.
  test('11. marketplace=yes and marketplace=no split the list', async () => {
    expect(names(await ask('marketplace=yes'))).toEqual(['draft', 'low']);
    expect(names(await ask('marketplace=no'))).toEqual(['50% off', 'archived', 'four', 'none', 'out', 'plenty', 'three']);
  });

  // REAL LIFE: "Low stock" is the restock list: 1 to 3 left in total.
  test('12. stock=low lists products with 1 to 3 in total (3 is low, 4 is not)', async () => {
    expect(names(await ask('stock=low'))).toEqual(['low', 'three']);
  });

  // REAL LIFE: "Sold out": counted, and nothing left.
  test('13. stock=out lists counted products with nothing left', async () => {
    expect(names(await ask('stock=out'))).toEqual(['out']);
  });

  // REAL LIFE: "Not counted": the owner never typed a number, so we do not claim sold out.
  test('14. stock=none lists products whose stock was never counted', async () => {
    expect(names(await ask('stock=none'))).toEqual(['none']);
  });

  // REAL LIFE: filters stack: "visible AND low" is the urgent restock list.
  test('15. filters combine (all must match)', async () => {
    expect(names(await ask('show=visible&stock=low'))).toEqual(['low', 'three']);
    expect(names(await ask('show=hidden&marketplace=yes'))).toEqual(['draft']);
    expect(names(await ask('show=visible&marketplace=yes&stock=out'))).toEqual([]);
  });

  // REAL LIFE: the owner types part of a name, in any case.
  test('16. the search finds part of a name, ignoring capitals', async () => {
    const res = await request(app).get(`/v1/products?limit=100&q=${WORD.toLowerCase()}%20PLEN`).set('Cookie', cookie);
    expect(names({ body: { data: res.body.data.map((p) => ({ name: p.name })) } })).toEqual(['plenty']);
  });

  // REAL LIFE: she types the code from the label on the shelf.
  test('17. the search also finds the product code (SKU)', async () => {
    const res = await request(app).get(`/v1/products?limit=100&q=OUT-${rand}`).set('Cookie', cookie);
    expect(res.body.data.map((p) => p.id)).toEqual([made.out]);
  });

  // REAL LIFE: searching "50%" must find the sale item only, not every product.
  test('18. a search for % means the letter %, not "anything"', async () => {
    const res = await request(app).get(`/v1/products?limit=100&q=${encodeURIComponent('50%')}`).set('Cookie', cookie);
    expect(res.body.data.map((p) => p.id)).toEqual([made['50% off']]);
  });

  // REAL LIFE: a long filtered list pages correctly and loses nothing.
  test('19. paging through a filtered list returns every match once', async () => {
    const seen = [];
    let cursor = null;
    for (let i = 0; i < 8; i += 1) {
      const url = `/v1/products?limit=2&show=visible&q=${WORD}${cursor ? `&cursor=${cursor}` : ''}`;
      const res = await request(app).get(url).set('Cookie', cookie);
      seen.push(...res.body.data.map((p) => p.id));
      cursor = res.body.nextCursor;
      if (!cursor) break;
    }
    expect(new Set(seen).size).toBe(7);
    expect(seen).toHaveLength(7);
  });

  // REAL LIFE: pill == list. If "Low stock 3" opens a list of 2, the owner stops trusting the page.
  test('20. every pill count equals the length of the list it opens', async () => {
    const counts = (await request(app).get('/v1/products/summary').set('Cookie', cookie)).body.data;
    const len = async (query) =>
      (await request(app).get(`/v1/products?limit=100&${query}`).set('Cookie', cookie)).body.data.length;
    expect(counts.all).toBe(await len(''));
    expect(counts.visible).toBe(await len('show=visible'));
    expect(counts.hidden).toBe(await len('show=hidden'));
    expect(counts.marketplace).toBe(await len('marketplace=yes'));
    expect(counts.low).toBe(await len('stock=low'));
    expect(counts.soldOut).toBe(await len('stock=out'));
    expect(counts.notCounted).toBe(await len('stock=none'));
    for (const n of Object.values(counts)) expect(typeof n).toBe('number');
    expect(counts.visible + counts.hidden).toBe(counts.all);
  });

  // REAL LIFE: deleting a product removes it from the pills straight away.
  test('21. a deleted product leaves the counts and the list', async () => {
    const before = (await request(app).get('/v1/products/summary').set('Cookie', cookie)).body.data;
    const del = await request(app).delete(`/v1/products/${made.archived}`).set('Cookie', cookie);
    expect(del.status).toBe(204);
    const after = (await request(app).get('/v1/products/summary').set('Cookie', cookie)).body.data;
    expect(after.all).toBe(before.all - 1);
    expect(after.hidden).toBe(before.hidden - 1);
    expect(names(await ask('show=hidden'))).toEqual(['draft']);
  });

  // REAL LIFE: a typo in a filter word is a clear 400, with the field named for the page.
  test('22. a bad filter word is refused with a 400 naming the field', async () => {
    const res = await request(app).get('/v1/products?show=draft&stock=empty').set('Cookie', cookie);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation');
    expect(res.body.error.details.show).toBe('Use visible or hidden');
    expect(res.body.error.details.stock).toBe('Use low, out or none');
  });
});
