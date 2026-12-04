// =============================================================================
// FILE: apps/api/tests/stock.list.routes.test.js   (Week 30 Day 5, Batch C1b: the Stock list, version 2)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/stock.list.routes.test.md
//   Tests:    apps/api/src/routes/stock.routes.js, apps/api/src/controllers/stock.controller.js,
//             apps/api/src/services/stockList.service.js, apps/api/src/services/stockMovements.service.js (countStock, readRecentChanges)
//   Helpers:  apps/api/tests/helpers/stockPageKit.js (makeShopProduct, makeBareProduct, historyOf), apps/api/tests/helpers/categoryKit.js
//   Siblings: apps/api/tests/stockList.service.test.js (the pure rules), apps/api/tests/stock.routes.test.js (Add stock and history),
//             apps/api/tests/isolation/stock.cross-tenant.test.js (two shops)
//
// WHY THIS FILE EXISTS: proves, against the real database, what Batch C1b added to the Stock page: products that were never counted,
//   Count stock, categories, sorts, pages, and the Recent changes strip.
// WHY IMPORTANT / DANGER: Count stock creates a stock number; a mistake here shows a wrong "sold out" or hides a product.
// SYSTEM DESIGN: test layer. test -> supertest -> app -> /v1/stock -> controller -> services -> Postgres (RLS).
// WHERE USED: cd apps/api && npm test -- stock.list.routes      Expect: 9 passed.
// HOW TO USE: each test reads like a sentence; REAL LIFE above it says who is hurt if it fails.
// REUSE IN FUTURE PROJECTS: build items through the real API, then check list, filters, sorts and pages with a search word that
//   isolates your own items (new shops start with sample products, so never assert whole-shop totals).
// WHEN SOMETHING GOES WRONG
//   - Test 1 fails: a never-counted product is hidden again, or counts.notCounted is wrong.
//   - Tests 2 and 3 fail: Count stock does not create the number, the history line, or the 409 guard.
//   - Test 4 fails: the category list or filter changed.
//   - Tests 5 and 6 fail: sorting or paging changed.
//   - Tests 7 and 8 fail: the Recent changes strip or its limit changed.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   beforeAll = one shop; each test builds its own uniquely named products and finds them with the q search box.

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop, categoryIdBySlug } from './helpers/categoryKit.js';
import { makeShopProduct, makeBareProduct, historyOf } from './helpers/stockPageKit.js';

dotenv.config();

let cookie;

// list(query): GET /v1/stock as the owner.
const list = (query = '') => request(app).get(`/v1/stock${query ? `?${query}` : ''}`).set('Cookie', cookie);
// count(productId, body): POST Count stock as the owner.
const count = (productId, body) => request(app).post(`/v1/stock/products/${productId}/count`).set('Cookie', cookie).send(body);
// names(res): the product names on the page.
const names = (res) => res.body.data.items.map((p) => p.name);

beforeAll(async () => {
  ({ cookie } = await signupTestShop('StockList2'));
});

describe('the Stock list, version 2', () => {
  // REAL LIFE: Amina has 14 products she never counted. They must show on the Stock page as Not counted, not vanish.
  test('1. a product with no stock number is listed as not counted and has its own pill', async () => {
    const id = await makeBareProduct(cookie, 'Zeta oil', { sku: 'ZETA-1' });
    const all = await list('q=zeta');
    expect(all.status).toBe(200);
    expect(all.body.data.items[0]).toMatchObject({ productId: id, name: 'Zeta oil', sku: 'ZETA-1', total: null, stockLabel: 'not_counted', variants: [] });
    expect(all.body.data.counts.notCounted).toBeGreaterThanOrEqual(1);
    expect(names(await list('filter=uncounted&q=zeta'))).toEqual(['Zeta oil']);
    expect(names(await list('filter=low&q=zeta'))).toEqual([]);
  });

  // REAL LIFE: she taps Count stock, types 12. The product now has stock 12, In stock, and a history line says "First stock count".
  test('2. Count stock sets the first number, writes a history line, and the product is counted from then on', async () => {
    const id = await makeBareProduct(cookie, 'Count me oil');
    const res = await count(id, { quantity: 12 });
    expect(res.status).toBe(201);
    expect(res.body.data.stock).toBe(12);

    const after = await list('q=count me');
    expect(after.body.data.items[0]).toMatchObject({ total: 12, stockLabel: 'in_stock' });
    const history = await historyOf(cookie, id);
    expect(history.body.data.items[0]).toMatchObject({ type: 'adjustment', quantity: 12, note: 'First stock count' });

    // counting 0 is allowed: "I counted and there are none" shows as Sold out
    const zeroId = await makeBareProduct(cookie, 'Count zero oil');
    expect((await count(zeroId, { quantity: 0 })).status).toBe(201);
    expect((await list('q=count zero')).body.data.items[0]).toMatchObject({ total: 0, stockLabel: 'sold_out' });
  });

  // REAL LIFE: tapping Count stock twice, or on a product that has sizes, must not overwrite the real numbers.
  test('3. Count stock refuses a second count (409), a product with sizes (409), bad bodies (400) and unknown ids (404)', async () => {
    const id = await makeBareProduct(cookie, 'Twice oil');
    expect((await count(id, { quantity: 5 })).status).toBe(201);
    const again = await count(id, { quantity: 9 });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('already_counted');

    const sized = await makeShopProduct(cookie, 'Sized dress', [{ label: 'M', stock: 3 }]);
    expect((await count(sized.productId, { quantity: 99 })).status).toBe(409);

    const bare = await makeBareProduct(cookie, 'Bad body oil');
    for (const body of [{}, { quantity: -1 }, { quantity: 1.5 }, { quantity: '5' }, { quantity: 100001 }, { quantity: 1, price: 2 }]) {
      expect((await count(bare, body)).status).toBe(400);
    }
    const ghost = '00000000-0000-4000-8000-000000000000';
    expect((await count(ghost, { quantity: 1 })).status).toBe(404);
    expect((await count('not-an-id', { quantity: 1 })).status).toBe(404);
  });

  // REAL LIFE: the category picker lists the shop's categories with numbers, and picking one narrows the list.
  test('4. categories are listed with counts and the category filter works (slug, none, unknown)', async () => {
    const womens = await categoryIdBySlug('womens-fashion');
    await makeBareProduct(cookie, 'Catx dress', { categoryId: womens });
    await makeBareProduct(cookie, 'Catx plain');
    const res = await list('q=catx');
    expect(res.body.data.categories.find((c) => c.slug === 'womens-fashion').count).toBeGreaterThanOrEqual(1);
    expect(res.body.data.categories[res.body.data.categories.length - 1].slug).toBe('none');
    expect(names(await list('q=catx&category=womens-fashion'))).toEqual(['Catx dress']);
    expect(names(await list('q=catx&category=none'))).toEqual(['Catx plain']);
    expect(names(await list('q=catx&category=no-such-aisle'))).toEqual([]);
    expect((await list(`category=${encodeURIComponent('Not A Slug!')}`)).status).toBe(400);
  });

  // REAL LIFE: lowest stock first by default; Newest first, Oldest first and A to Z when she asks; Last added after a restock.
  test('5. the sorts put products in the right order', async () => {
    const b = await makeShopProduct(cookie, 'Sortz B', [{ label: null, stock: 1 }]);
    const a = await makeShopProduct(cookie, 'Sortz A', [{ label: null, stock: 5 }]);
    await makeBareProduct(cookie, 'Sortz C');
    expect(names(await list('q=sortz'))).toEqual(['Sortz B', 'Sortz A', 'Sortz C']);              // lowest: low, in stock, not counted
    expect(names(await list('q=sortz&sort=name'))).toEqual(['Sortz A', 'Sortz B', 'Sortz C']);
    expect(names(await list('q=sortz&sort=newest'))).toEqual(['Sortz C', 'Sortz A', 'Sortz B']);
    expect(names(await list('q=sortz&sort=oldest'))).toEqual(['Sortz B', 'Sortz A', 'Sortz C']);

    // restock B first, then A: A was added most recently; C was never added
    await request(app).post(`/v1/stock/variants/${b.variants[0].id}/add`).set('Cookie', cookie).send({ quantity: 2 });
    await request(app).post(`/v1/stock/variants/${a.variants[0].id}/add`).set('Cookie', cookie).send({ quantity: 2 });
    const added = await list('q=sortz&sort=added');
    expect(names(added)).toEqual(['Sortz A', 'Sortz B', 'Sortz C']);
    expect(added.body.data.items[0].lastAddedAt).toBeTruthy();
    expect(added.body.data.items[2].lastAddedAt).toBeNull();
    expect((await list('sort=sideways')).status).toBe(400);
  });

  // REAL LIFE: 22 products show as a page of 20 and a page of 2; an old link to page 99 shows the last page; page 0 is refused.
  test('6. the list is paged in 20s and handles a page past the end', async () => {
    for (let i = 1; i <= 22; i += 1) await makeBareProduct(cookie, `Pgz item ${String(i).padStart(2, '0')}`);
    const p1 = await list('q=pgz&sort=name');
    expect([p1.body.data.items.length, p1.body.data.page, p1.body.data.pages, p1.body.data.total, p1.body.data.pageSize]).toEqual([20, 1, 2, 22, 20]);
    const p2 = await list('q=pgz&sort=name&page=2');
    expect(names(p2)).toEqual(['Pgz item 21', 'Pgz item 22']);
    expect((await list('q=pgz&page=99')).body.data.page).toBe(2);
    expect((await list('page=0')).status).toBe(400);
    expect((await list('page=abc')).status).toBe(400);
  });

  // REAL LIFE: the Recent changes strip shows the latest line first, with the product's name, so "what just happened?" is one glance.
  test('7. recent changes lists the newest lines first with product names', async () => {
    const p = await makeShopProduct(cookie, 'Recentz bag', [{ label: null, stock: 4 }]);
    await request(app).post(`/v1/stock/variants/${p.variants[0].id}/add`).set('Cookie', cookie).send({ quantity: 10, note: 'From Gikomba' });
    const res = await request(app).get('/v1/stock/recent').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(3);
    expect(res.body.data.items[0]).toMatchObject({ productName: 'Recentz bag', type: 'import', quantity: 10, note: 'From Gikomba', sizeLabel: null });
    const five = await request(app).get('/v1/stock/recent?limit=5').set('Cookie', cookie);
    expect(five.body.data.items.length).toBeLessThanOrEqual(5);
  });

  // REAL LIFE: a silly limit is refused, not turned into a huge query.
  test('8. recent changes refuses a bad limit (400)', async () => {
    for (const limit of ['0', '21', 'abc', '-1']) {
      expect((await request(app).get(`/v1/stock/recent?limit=${limit}`).set('Cookie', cookie)).status).toBe(400);
    }
  });

  // REAL LIFE: no login means no answer on the new addresses either.
  test('9. no login is refused (401) on recent changes and Count stock', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    expect((await request(app).get('/v1/stock/recent')).status).toBe(401);
    expect((await request(app).post(`/v1/stock/products/${id}/count`).send({ quantity: 1 })).status).toBe(401);
  });
});
