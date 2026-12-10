# marketplace.routes.test.js: what a stranger sees on the marketplace

**FILE:** `apps/api/tests/marketplace.routes.test.js`   **Added in:** Week 30 Day 3, marketplace data API (step 3)
**RELATED FILES:** [marketplace.routes.test.md](marketplace.routes.test.md) its guide · [marketplace.routes.js](../../src/routes/marketplace.routes.js) the routes tested · [marketplace.controller.js](../../src/controllers/marketplace.controller.js) the handlers tested · [marketplace.service.js](../../src/services/marketplace.service.js) the SQL tested · [marketplaceFilters.js](../../src/services/marketplaceFilters.js) the checks tested · [038_marketplace_read.sql](../../../../sql/migrations/038_marketplace_read.sql) the policies exercised

## 1. WHY THIS FILE EXISTS
Proves what a stranger sees on the marketplace. 24 tests, each with a REAL LIFE comment saying who is hurt if it fails.

## 2. WHY IMPORTANT
Marketplace bugs are silent: a leak or an empty page does not crash anything. These tests are how you find out before a stranger does.

## 3. DANGER
1. If these fail, hidden products or shops may be visible to the public, or listed products may be missing.
2. You notice: a suspended shop still shown, a sold-out item shown, a product without a photo shown, a missing category count.

## 4. WHAT IT SOLVES
Real life: a safety inspector who tries the doors every time you change the building.

## 5. SYSTEM DESIGN
Layer: test.
Runs against the real Express app and the local/CI Postgres database (never mocked), so the real policies are exercised.
Must never: depend on test order or leave data behind (each file builds its own shops and cleans up).

## 6. SYSTEM DESIGN PRINCIPLE
Test the real thing, arrange-act-assert, independent tests. The four deliberate breaks of the marketplace rules (done once while building) were each caught by the route and isolation tests.

## 7. RULES
- One behaviour per test, named as a sentence.
- Each test has a REAL LIFE comment.
- Helpers have WHAT THIS IS comments.

## 8. WHY IT IS USED
Run by npm test (and CI) in apps/api.

## 9. PRACTICAL EXAMPLE
See each test; the guide lists them in a table.

## 10. DECISIONS
Picking real databases over mocks catches policy mistakes mocks cannot. The cost is a database for CI (already there).

## 11. WHERE USED
Tests apps/api/tests/marketplace.routes.test.js.

## 12. TRADEOFFS
Gain: confidence. Cost: a few seconds. Change when: the rule changes; update the test first.

## 13. HOW TO USE
cd apps/api; NODE_ENV=test JWT_SECRET=... DATABASE_URL=... node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/marketplace.routes.test.js --runInBand --forceExit (or npm test -- marketplace.routes.test.js).

## 14. REUSE IN FUTURE PROJECTS
Example 1, school fees app: copy the "world of shops" builder and test who sees what. Example 2, farm market: the same with farms.
Rahisisha-specific: shops and M-Pesa; general: arrange a small world, assert each door.
Checklist: copy the helper block first, then the tests; run them red/green with a deliberate break.

## 15. WHEN SOMETHING GOES WRONG
Symptom: a test fails after a rule change. Read its name as a sentence, find its row in the guide table for who is affected and fix the code, not the test, unless the rule really changed.
Symptom: all fail with connection errors. Cause: DATABASE_URL or migration 038 missing.

## 16. LINE BY LINE
| Test name (read it as a sentence) | Who is hurt if it fails |
|---|---|
| 1. a stranger sees exactly the listed products, without logging in | a stranger (no login) opens the marketplace and sees exactly the products that are on sale. |
| 2. a shop that did not opt in is not shown | a shop that never switched the marketplace on must not appear, even if its products are switched on. |
| 3. a suspended shop is not shown | a suspended shop must vanish from the marketplace at once. |
| 4. a shop taken down by head office is not shown | when head office takes a shop down, its products must stop showing without touching the shop itself. |
| 5. a product taken down by head office is not shown | head office can take down ONE product (a complaint) and leave the rest of the shop. |
| 6. draft, deleted and switched-off products are not shown | a hidden (draft), deleted, or marketplace-off product must never appear in public. |
| 7. a sold-out product is not shown | a buyer who finds a sold-out item has wasted a visit; sold-out products are hidden from browsing. |
| 8. each product shows only public fields | buyers must never see SKU codes, descriptions, exact stock or shop ids. |
| 9. stock shows as a word: in_stock, low, and in_stock when never counted | the card says "Only a few left" for 2 in stock, and never shows a number. |
| 10. search finds by product name (any case) and by shop name | a buyer searches "DRESS" in capitals, or searches by the shop's name. |
| 11. a % or _ in the search is plain text | a search for 100% must mean the letters, not "everything". |
| 12. the category filter shows only that category | the buyer taps the Shoes category pill. |
| 13. the shop and town filters work (town in any case) | the buyer opens one shop's page of products, or filters to their own town. |
| 14. price sorts order the products by price | "price: low to high" and "high to low" put the cheapest or dearest first. |
| 15. newest comes first by default | newest first, so a shop that just listed something is seen first. |
| 16. paging one by one gives the same list, with no repeats, for every sort | scrolling through pages must never repeat a product or skip one, in every sort. |
| 17. bad input is a 400 that names the field | bad input is a clear 400 that names the field, never a server error. |
| 18. answers can be cached for a minute | the answer may be kept for a minute so a busy marketplace does not hammer the database. |
| 19. the category counts match the product lists | the category pills show real numbers that match what the buyer sees after tapping. |
| 20. the shops list shows listed shops with public details only | "New shops" lists real shops with listed products, never private details or hidden shops. |
| 21. the owner switching a product off and on is followed | when the owner switches a product off the marketplace, it disappears at once; on again, it returns. |
| 22. selling out hides a product and restocking brings it back | when the last unit sells, the product leaves the marketplace; when restocked, it comes back. |
| 23. the owner switching the whole shop off removes all its products | when the owner switches the whole shop off the marketplace, every product of that shop leaves it. |
| 24. a product without a photo is not shown until it has one | a product without a photo is an empty grey box on the homepage, so it waits until the owner adds a photo. |

How to use this when a test fails: (1) read the test name as a sentence, (2) find its row, (3) the right column says who is affected and how urgent it is, (4) fix the code first, change the test only if the rule really changed. Anything touching hidden products, other shops, or writes is urgent: do not deploy.

See the table of tests in the guide.

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop, categoryIdBySlug, readShopSlug, asAdmin } from './helpers/categoryKit.js';
```
In plain words: Tools this test uses: supertest calls the real API without opening a port; the rest connect to the database and build the test shops.

```js
dotenv.config();
```
In plain words: Read DATABASE_URL and friends from the environment, as the real server does.

```js
const rand = Date.now();
const WORD = `Mkt${rand}`;
const LABEL = { a: `Alpha${rand}`, b: `Bravo${rand}`, c: `Charlie${rand}`, d: `Delta${rand}`, e: `Echo${rand}` };
const shop = {};            // key -> { cookie, tenantId, slug }
const made = {};            // product key -> product id
```
In plain words: WHAT THIS IS: the unique word every product name carries, so searches find only this file's products. WHAT THIS IS: one shop per story. The label becomes part of the shop name (searchable).

```js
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
In plain words: WHAT THIS IS: runs SQL as ONE shop (its own lock on), for the few things only head office or the database can do in a test (taking one product down).

```js
async function makeShop(key, { optIn, town }) {
  const { cookie, tenantId } = await signupTestShop(LABEL[key]);
  const res = await request(app).put('/v1/shop/profile').set('Cookie', cookie)
    .send({ town, listInMarketplace: optIn });
  expect(res.status).toBe(200);
  shop[key] = { cookie, tenantId, slug: await readShopSlug(tenantId) };
}
```
In plain words: WHAT THIS IS: makes a shop through the real signup and sets its business card.

```js
const PHOTO = 'https://res.cloudinary.com/test/image/upload/v1/rahisisha/test/photo.jpg';
```
In plain words: WHAT THIS IS: the photo address every test product gets (any https address passes the database check).

```js
async function create(shopKey, key, { noPhoto = false, ...extra } = {}, stock) {
  const res = await request(app).post('/v1/products').set('Cookie', shop[shopKey].cookie).send({
    name: `${WORD} ${key}`, priceCents: 10000, status: 'active', listInMarketplace: true, ...extra,
  });
  expect(res.status).toBe(201);
  made[key] = res.body.data.id;
  if (!noPhoto) await asShop(shop[shopKey].tenantId, 'UPDATE products SET image_url = $2 WHERE id = $1', [made[key], PHOTO]);
  if (stock !== undefined) await setStock(shopKey, key, stock);
}
```
In plain words: WHAT THIS IS: makes one product through the real API; `stock` sets one stock row (undefined = never counted). A product gets a photo unless `noPhoto: true` is passed (that one tells the story of a product without a photo).

```js
async function setStock(shopKey, key, stock) {
  const put = await request(app).put(`/v1/products/${made[key]}/variants`).set('Cookie', shop[shopKey].cookie).send({
    option1Name: null, option2Name: null,
    variants: [{ option1Value: null, option2Value: null, stock, priceCents: null }],
  });
  expect(put.status).toBe(200);
}
```
In plain words: WHAT THIS IS: sets the stock of a plain product through the real stock API.

```js
const ask = (query = '') =>
  request(app).get(`/v1/marketplace/products?q=${WORD}${query ? `&${query}` : ''}`);
```
In plain words: WHAT THIS IS: asks the marketplace (NO login cookie, like a stranger) with this file's unique word added.

```js
const keys = (res) => res.body.data.products.map((p) => p.name.replace(`${WORD} `, ''));
```
In plain words: WHAT THIS IS: the product keys of an answer, in the order they came.

```js
async function walk(sort) {
  const out = [];
  let cursor = null;
  for (let i = 0; i < 10; i += 1) {
    const res = await ask(`sort=${sort}&limit=1${cursor ? `&cursor=${cursor}` : ''}`);
    expect(res.status).toBe(200);
    out.push(...keys(res));
    cursor = res.body.data.nextCursor;
    if (!cursor) break;
  }
  return out;
}
```
In plain words: WHAT THIS IS: walks every page of a sort (limit 1) and returns the keys in order.

```js
beforeAll(async () => {
  await makeShop('a', { optIn: true, town: 'Kitengela' });
  await makeShop('b', { optIn: true, town: 'Nairobi' });
  await makeShop('c', { optIn: false, town: 'Mombasa' });
  await makeShop('d', { optIn: true, town: 'Kisumu' });
  await makeShop('e', { optIn: true, town: 'Nakuru' });
```
In plain words: Build the test world once (shops Alpha to Echo and their products), then run every test against it.

```js
  await create('a', 'dress', {
    priceCents: 250000, description: 'secret words', sku: `SKU-SECRET-${rand}`,
    categoryId: await categoryIdBySlug('womens-fashion'),
  }, 10);
  await create('a', 'bag', { priceCents: 50000, categoryId: await categoryIdBySlug('bags-accessories') }, 2);
  await create('a', 'nostock', { priceCents: 100000 });
  await create('a', 'soldout', {}, 0);
  await create('a', 'draft', { status: 'draft' }, 5);
  await create('a', 'offmkt', { listInMarketplace: false }, 5);
  await create('a', 'gone', {}, 5);
  await create('a', 'taken', {}, 5);
  await create('a', 'nophoto', { noPhoto: true }, 5);
  expect((await request(app).delete(`/v1/products/${made.gone}`).set('Cookie', shop.a.cookie)).status).toBe(204);
  await asShop(shop.a.tenantId, 'UPDATE products SET marketplace_blocked_at = NOW() WHERE id = $1', [made.taken]);
  await asAdmin('UPDATE tenants SET verified_at = NOW() WHERE id = $1', [shop.a.tenantId]);
```
In plain words: Shop A (verified): three that show, five that must not.

```js
  await create('b', 'shoes', { priceCents: 80000, categoryId: await categoryIdBySlug('shoes') }, 5);
  await create('c', 'cprod', {}, 5);
  await create('d', 'dprod', {}, 5);
  await create('e', 'eprod', {}, 5);
  await asAdmin("UPDATE tenants SET status = 'suspended' WHERE id = $1", [shop.d.tenantId]);
  await asAdmin('UPDATE tenants SET marketplace_blocked_at = NOW() WHERE id = $1', [shop.e.tenantId]);
});
```
In plain words: Shop B: one that shows. Shop C never opted in; D is suspended; E is taken down by head office. Their products must not show.

```js
test('1. a stranger sees exactly the listed products, without logging in', async () => {
  const res = await ask();
  expect(res.status).toBe(200);
  expect(keys(res).sort()).toEqual(['bag', 'dress', 'nostock', 'shoes']);
});
```
In plain words: REAL LIFE: a stranger (no login) opens the marketplace and sees exactly the products that are on sale.

```js
test('2. a shop that did not opt in is not shown', async () => {
  expect(keys(await ask())).not.toContain('cprod');
});
```
In plain words: REAL LIFE: a shop that never switched the marketplace on must not appear, even if its products are switched on.

```js
test('3. a suspended shop is not shown', async () => {
  expect(keys(await ask())).not.toContain('dprod');
});
```
In plain words: REAL LIFE: a suspended shop must vanish from the marketplace at once.

```js
test('4. a shop taken down by head office is not shown', async () => {
  expect(keys(await ask())).not.toContain('eprod');
});
```
In plain words: REAL LIFE: when head office takes a shop down, its products must stop showing without touching the shop itself.

```js
test('5. a product taken down by head office is not shown', async () => {
  expect(keys(await ask())).not.toContain('taken');
});
```
In plain words: REAL LIFE: head office can take down ONE product (a complaint) and leave the rest of the shop.

```js
test('6. draft, deleted and switched-off products are not shown', async () => {
  const k = keys(await ask());
  for (const hidden of ['draft', 'gone', 'offmkt']) expect(k).not.toContain(hidden);
});
```
In plain words: REAL LIFE: a hidden (draft), deleted, or marketplace-off product must never appear in public.

```js
test('7. a sold-out product is not shown', async () => {
  expect(keys(await ask())).not.toContain('soldout');
});
```
In plain words: REAL LIFE: a buyer who finds a sold-out item has wasted a visit; sold-out products are hidden from browsing.

```js
test('8. each product shows only public fields', async () => {
  const res = await ask();
  const text = JSON.stringify(res.body);
  for (const secret of [`SKU-SECRET-${rand}`, 'secret words', 'tenant_id', 'stock_total', 'stock_rows', 'sku', 'description']) {
    expect(text).not.toContain(secret);
  }
  const dress = res.body.data.products.find((p) => p.name.endsWith('dress'));
  expect(Object.keys(dress).sort()).toEqual(['category', 'id', 'image_url', 'name', 'price_cents', 'shop', 'stock_label']);
  expect(Object.keys(dress.shop).sort()).toEqual(['name', 'slug', 'town', 'verified']);
  expect(dress.shop).toMatchObject({ town: 'Kitengela', verified: true, slug: shop.a.slug });
  expect(dress.category).toEqual({ slug: 'womens-fashion', name: "Women's fashion" });
});
```
In plain words: REAL LIFE: buyers must never see SKU codes, descriptions, exact stock or shop ids.

```js
test('9. stock shows as a word: in_stock, low, and in_stock when never counted', async () => {
  const byKey = Object.fromEntries((await ask()).body.data.products.map((p) => [p.name.replace(`${WORD} `, ''), p.stock_label]));
  expect(byKey).toEqual({ dress: 'in_stock', bag: 'low', nostock: 'in_stock', shoes: 'in_stock' });
});
```
In plain words: REAL LIFE: the card says "Only a few left" for 2 in stock, and never shows a number.

```js
test('10. search finds by product name (any case) and by shop name', async () => {
  const res = await request(app).get(`/v1/marketplace/products?q=${WORD.toUpperCase()}%20DRESS`);
  expect(res.body.data.products.length).toBe(1);
  expect(keys(await request(app).get(`/v1/marketplace/products?q=${LABEL.b}`))).toEqual([`${WORD} shoes`.replace(`${WORD} `, '')]);
  expect(keys(await request(app).get('/v1/marketplace/products?q=zzznothing'))).toEqual([]);
});
```
In plain words: REAL LIFE: a buyer searches "DRESS" in capitals, or searches by the shop's name.

```js
test('11. a % or _ in the search is plain text', async () => {
  const res = await request(app).get('/v1/marketplace/products?q=%25');
  expect(res.status).toBe(200);
  expect(res.body.data.products.every((p) => p.name.includes('%'))).toBe(true);
});
```
In plain words: REAL LIFE: a search for 100% must mean the letters, not "everything".

```js
test('12. the category filter shows only that category', async () => {
  expect(keys(await ask('category=shoes'))).toEqual(['shoes']);
  expect(keys(await ask('category=womens-fashion'))).toEqual(['dress']);
});
```
In plain words: REAL LIFE: the buyer taps the Shoes category pill.

```js
test('13. the shop and town filters work (town in any case)', async () => {
  expect(keys(await ask(`shop=${shop.a.slug}`)).sort()).toEqual(['bag', 'dress', 'nostock']);
  expect(keys(await ask('town=NAIROBI'))).toEqual(['shoes']);
  expect(keys(await ask('town=Kitengela')).sort()).toEqual(['bag', 'dress', 'nostock']);
});
```
In plain words: REAL LIFE: the buyer opens one shop's page of products, or filters to their own town.

```js
test('14. price sorts order the products by price', async () => {
  expect(keys(await ask('sort=price_asc'))).toEqual(['bag', 'shoes', 'nostock', 'dress']);
  expect(keys(await ask('sort=price_desc'))).toEqual(['dress', 'nostock', 'shoes', 'bag']);
});
```
In plain words: REAL LIFE: "price: low to high" and "high to low" put the cheapest or dearest first.

```js
test('15. newest comes first by default', async () => {
  expect(keys(await ask())).toEqual(['shoes', 'nostock', 'bag', 'dress']);
});
```
In plain words: REAL LIFE: newest first, so a shop that just listed something is seen first.

```js
test('16. paging one by one gives the same list, with no repeats, for every sort', async () => {
  for (const sort of ['newest', 'price_asc', 'price_desc']) {
    const all = keys(await ask(`sort=${sort}`));
    expect(await walk(sort)).toEqual(all);
  }
});
```
In plain words: REAL LIFE: scrolling through pages must never repeat a product or skip one, in every sort.

```js
test('17. bad input is a 400 that names the field', async () => {
  const cases = [['sort=cheapest', 'sort'], ['limit=0', 'limit'], ['limit=999', 'limit'], ['cursor=abc', 'cursor'],
    ['category=Bad%20Word', 'category'], ['shop=-x', 'shop']];
  for (const [query, field] of cases) {
    const res = await request(app).get(`/v1/marketplace/products?${query}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation');
    expect(res.body.error.details[field]).toBeDefined();
  }
});
```
In plain words: REAL LIFE: bad input is a clear 400 that names the field, never a server error.

```js
test('18. answers can be cached for a minute', async () => {
  const res = await ask();
  expect(res.headers['cache-control']).toBe('public, max-age=60, stale-while-revalidate=300');
});
```
In plain words: REAL LIFE: the answer may be kept for a minute so a busy marketplace does not hammer the database.

```js
test('19. the category counts match the product lists', async () => {
  const res = await request(app).get('/v1/marketplace/categories');
  expect(res.status).toBe(200);
  for (const c of res.body.data) {
    const list = await request(app).get(`/v1/marketplace/products?limit=40&category=${c.slug}`);
    expect(c.count).toBe(list.body.data.products.length);
  }
  const slugs = res.body.data.map((c) => c.slug);
  expect(slugs).toEqual(expect.arrayContaining(['womens-fashion', 'bags-accessories', 'shoes']));
});
```
In plain words: REAL LIFE: the category pills show real numbers that match what the buyer sees after tapping.

```js
test('20. the shops list shows listed shops with public details only', async () => {
  const res = await request(app).get('/v1/marketplace/shops?limit=24');
  expect(res.status).toBe(200);
  const bySlug = Object.fromEntries(res.body.data.map((s) => [s.slug, s]));
  expect(bySlug[shop.a.slug]).toMatchObject({ town: 'Kitengela', verified: true });
  expect(bySlug[shop.a.slug].product_count).toBeGreaterThanOrEqual(3);
  expect(bySlug[shop.b.slug]).toBeDefined();
  for (const hidden of ['c', 'd', 'e']) expect(bySlug[shop[hidden].slug]).toBeUndefined();
  expect(Object.keys(bySlug[shop.a.slug]).sort()).toEqual(['name', 'product_count', 'short_description', 'slug', 'town', 'verified']);
  expect((await request(app).get('/v1/marketplace/shops?limit=0')).status).toBe(400);
});
```
In plain words: REAL LIFE: "New shops" lists real shops with listed products, never private details or hidden shops.

```js
test('21. the owner switching a product off and on is followed', async () => {
  const patch = (on) => request(app).patch(`/v1/products/${made.bag}`).set('Cookie', shop.a.cookie).send({ listInMarketplace: on });
  expect((await patch(false)).status).toBe(200);
  expect(keys(await ask())).not.toContain('bag');
  expect((await patch(true)).status).toBe(200);
  expect(keys(await ask())).toContain('bag');
});
```
In plain words: REAL LIFE: when the owner switches a product off the marketplace, it disappears at once; on again, it returns.

```js
test('22. selling out hides a product and restocking brings it back', async () => {
  await setStock('a', 'dress', 0);
  expect(keys(await ask())).not.toContain('dress');
  await setStock('a', 'dress', 10);
  expect(keys(await ask())).toContain('dress');
});
```
In plain words: REAL LIFE: when the last unit sells, the product leaves the marketplace; when restocked, it comes back.

```js
test('23. the owner switching the whole shop off removes all its products', async () => {
  const put = (on) => request(app).put('/v1/shop/profile').set('Cookie', shop.a.cookie).send({ listInMarketplace: on });
  expect((await put(false)).status).toBe(200);
  expect(keys(await ask()).sort()).toEqual(['shoes']);
  expect((await put(true)).status).toBe(200);
  expect(keys(await ask()).sort()).toEqual(['bag', 'dress', 'nostock', 'shoes']);
});
```
In plain words: REAL LIFE: when the owner switches the whole shop off the marketplace, every product of that shop leaves it.

```js
test('24. a product without a photo is not shown until it has one', async () => {
  expect(keys(await ask())).not.toContain('nophoto');
  await asShop(shop.a.tenantId, 'UPDATE products SET image_url = $2 WHERE id = $1', [made.nophoto, PHOTO]);
  expect(keys(await ask())).toContain('nophoto');
  await asShop(shop.a.tenantId, 'UPDATE products SET image_url = NULL WHERE id = $1', [made.nophoto]);
  expect(keys(await ask())).not.toContain('nophoto');
});
```
In plain words: REAL LIFE: a product without a photo is an empty grey box on the homepage, so it waits until the owner adds a photo.

## 17. IF YOU ONLY READ THIS PART
Read the failing test name as a sentence, find its row, fix the rule.


## ADDED (Week 30 Day 3, marketplace shops filters): tests 25 to 30

Six tests appended at the end of the file, for the two new endpoints. They share the same world of five shops. Every shop name contains the number `rand`, so `q=<rand>` limits a search to exactly this test's shops even when other test files leave shops behind.

| Test | Name as a sentence | Who is hurt if it fails | Urgency |
|---|---|---|---|
| 25 | shop search finds by name and never shows hidden shops | a shopper finds a suspended or opted-out shop | High: a privacy rule |
| 26 | category filter shows shops that sell in that category, with their categories | shoppers see the wrong shops under a category | Medium |
| 27 | town and verified switches work | "verified shops in Nairobi" gives wrong results | Medium |
| 28 | both sorts order correctly and paging walks them all | Show more repeats or skips shops | Medium |
| 29 | a shop in the search shows only public fields | private data leaks on a public page | High: a privacy rule |
| 30 | towns list shows listed shops only, and bad input gets a 400 | town chips show hidden shops, or bad input crashes the page | Medium |

How to use this when a test fails: read the name as a sentence, find its row, see who is hurt, fix the High rows first.


## ADDED (Week 30 Day 3, shops search words): test 31

| Test | Name as a sentence | Who is hurt if it fails | Urgency |
|---|---|---|---|
| 31 | shop search also matches products, towns and category names | a shopper types "dress" or "Nairobi" and finds no shops, or a hidden shop appears | High for the hidden-shop part, medium otherwise |

## ADDED (Week 30 Day 3, filters that scale): test 32

| Test | Name as a sentence | Who is hurt if it fails | Urgency |
|---|---|---|---|
| 32 | the town counts follow the search word, category and verified switch | A shopper types "dress", sees "Nairobi (3)", taps it and finds nothing. They stop trusting the filters. | Medium: nothing leaks, but the shop list feels broken |

How to use it when it fails: read the failing line. If `Nairobi` shows up for the dress word, the `HAVING` in `listMarketplaceShopTowns` lost its search condition. If the category or verified line fails, the matching condition for that switch was removed. If the town word makes other towns vanish, the town was turned into a filter by mistake. If it returns 500, the `WITH matching` query has a typo.

## UPDATE (Week 31 Day 5, products search by town and the same filters as Explore shops)

- **Test 13b (new):** the product search also finds by the shop town (`q=Kitengela`). **Test 13c (new):** `verified=1` or `verified=true` keeps only shop A's products (shop A is the verified one); `verified=0` still shows shop B's.
- **These need the test database**, like every test in this file. If 13b fails, look at the `b.town ILIKE $1` line in `marketplace.service.js`; if 13c fails, look at the `$8` verified line. Nothing else in this guide changed.

Nothing was removed from this guide by this update.
