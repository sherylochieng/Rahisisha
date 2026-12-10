# interest.happy-path.test.js

**FILE: apps/api/tests/interest.happy-path.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/interest.happy-path.test.js](../../tests/interest.happy-path.test.js) : the code itself.
- [apps/api/docs/tests/interest.happy-path.test.md](interest.happy-path.test.md) : its own guide
- [apps/api/src/controllers/shopEvents.controller.js](../../src/controllers/shopEvents.controller.js) : the public door
- [apps/api/src/services/shopEvents.service.js](../../src/services/shopEvents.service.js) : saves
- [apps/api/src/services/interestReport.service.js](../../src/services/interestReport.service.js) : counts
- [apps/api/src/controllers/reportsInterest.controller.js](../../src/controllers/reportsInterest.controller.js) : the owner endpoint
- [apps/api/tests/helpers/orderKit.js](../../tests/helpers/orderKit.js) : asShop and makeOrder
- [apps/api/tests/helpers/categoryKit.js](../../tests/helpers/categoryKit.js) : signupTestShop and readShopSlug

## WHY THIS FILE EXISTS

Pins the public tracking door and the report numbers, with two shops.

## WHY IMPORTANT

Real life: an owner must see her own numbers only, and a stranger must not be able to plant events in another shop.

## DANGER

If these tests are weakened, a wrong count, a leak between shops or an open public door can reach owners unnoticed.

## WHAT IT SOLVES

Real life: an owner must see her own numbers only, and a stranger must not be able to plant events in another shop.

## SYSTEM DESIGN PRINCIPLE

Test through the public door the way a shopper uses it; two shops to prove isolation.

## SYSTEM DESIGN

Layer: test. Flow: jest -> [this file] -> the real API and database (row level security on). Must never: touch real shops.

## RULES

Every test has a REAL LIFE comment; shops are created fresh per run.

## WHY IT IS USED

Runs in the API suite before every commit.

## PRACTICAL EXAMPLE

cd apps/api ; node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/interest.happy-path.test.js --runInBand

## DECISIONS

Real database instead of mocks, because row level security is the point.

## WHERE USED

API test suite.

## TRADEOFFS

Gain: real proof. Cost: slower than pure tests.

## HOW TO USE

cd apps/api ; node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/interest.happy-path.test.js --runInBand

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find its REAL LIFE comment to see who is hurt, then fix the code (not the test) unless the rule really changed.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: copy the structure to test tap and booking counts. 2. A farm marketplace: same for Contact farmer taps and orders. Change the kinds and the slugs.

## WHEN SOMETHING GOES WRONG

Read the failing test name; test 7 and 8 are the isolation ones (most urgent).

## EXPLAINED PIECE BY PIECE

Helpers first, then one test per rule.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop, readShopSlug } from './helpers/categoryKit.js';
import { asShop, makeOrder } from './helpers/orderKit.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
dotenv.config();
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const track = (slug, body) => request(app).post(`/v1/storefront/${slug}/events`).send(body);
```

WHAT THIS IS: the shopper's phone telling the shop window something happened (public, no login).

```js
const get = (shop, url) => request(app).get(url).set('Cookie', shop.cookie);
```

WHAT THIS IS: the owner reading a report (cookie).

```js
async function product(shop, name) {
  const r = await asShop(shop.tenantId, 'INSERT INTO products (tenant_id, name, price_cents) VALUES ($1, $2, 10000) RETURNING id', [shop.tenantId, name]);
  return r.rows[0].id;
}
```

WHAT THIS IS: makes a product in one shop and returns its id.

```js
async function many(slug, body, times) {
  for (let i = 0; i < times; i += 1) expect((await track(slug, body)).status).toBe(204);
}
```

WHAT THIS IS: sends the same event several times.

```js
let shop;
let other;
let slug;
let otherSlug;
let heels;
let dress;
let hat;
let boots;
let foreign;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
beforeAll(async () => {
  shop = await signupTestShop('Interest');
  other = await signupTestShop('InterestOther');
  slug = await readShopSlug(shop.tenantId);
  otherSlug = await readShopSlug(other.tenantId);
  heels = await product(shop, 'Black heels');
  dress = await product(shop, 'Floral dress');
  hat = await product(shop, 'Zulu hat');
  boots = await product(shop, 'Ankle boots');
  foreign = await product(other, 'Other shop item');
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('Interest and visits', () => {
  // REAL LIFE: someone who is not logged in must never read a shop's visit numbers.
  test('1. the report needs a login', async () => {
    expect((await request(app).get('/v1/reports/interest')).status).toBe(401);
  });

  // REAL LIFE: a shopper has no login; the phone must be able to say "I looked" and get a plain 204.
  test('2. the tracking door is public and answers 204 with nothing', async () => {
    const res = await track(slug, { kind: 'visit' });
    expect(res.status).toBe(204);
    expect(res.text || '').toBe('');
  });

  // REAL LIFE: junk sent to the public door is a kind 400, never a 500, and saves nothing.
  test('3. bad events are refused with 400', async () => {
    for (const body of [{}, { kind: 'hack' }, { kind: 'whatsapp_tap', productId: 'nope' }, { kind: 5 }]) {
      const res = await track(slug, body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('validation');
    }
  });

  // REAL LIFE: a wrong shop word must not create events anywhere.
  test('4. an unknown shop answers 404', async () => {
    expect((await track('no-such-shop-xyz', { kind: 'visit' })).status).toBe(404);
  });

  // REAL LIFE: the owner sees 3 visits, 5 WhatsApp taps, 1 call and the black heels on top.
  test('5. the report counts events and ranks the products asked about', async () => {
    await many(slug, { kind: 'visit' }, 2); // one visit was already sent in test 2
    await many(slug, { kind: 'product_view', productId: heels }, 2);
    await many(slug, { kind: 'whatsapp_tap', productId: heels }, 2);
    await many(slug, { kind: 'call_tap', productId: heels }, 1);
    await many(slug, { kind: 'whatsapp_tap', productId: dress }, 1);
    await many(slug, { kind: 'whatsapp_tap' }, 1); // from the Contact tab: counted, not tied to a product
    // The hat is opened often and asked about once; the boots are opened often but never asked about (they must not be listed).
    await many(slug, { kind: 'product_view', productId: hat }, 3);
    await many(slug, { kind: 'whatsapp_tap', productId: hat }, 1);
    await many(slug, { kind: 'product_view', productId: boots }, 5);
    const res = await get(shop, '/v1/reports/interest?period=month');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    const t = res.body.data.totals;
    expect(t.visits).toBe(3);
    expect(t.whatsappTaps).toBe(5);
    expect(t.callTaps).toBe(1);
    expect(t.productViews).toBe(10);
    expect(res.body.data.topProducts[0]).toEqual({ productId: heels, name: 'Black heels', taps: 3, views: 2 });
    // Same taps: the hat (3 views) comes before the dress (0 views). The boots have no taps, so they are not listed.
    expect(res.body.data.topProducts).toEqual([
      { productId: heels, name: 'Black heels', taps: 3, views: 2 },
      { productId: hat, name: 'Zulu hat', taps: 1, views: 3 },
      { productId: dress, name: 'Floral dress', taps: 1, views: 0 },
    ]);
    expect(res.body.data.topProducts.map((p) => p.productId)).not.toContain(boots);
    expect(res.body.data.byDay).toHaveLength(1);
  });

  // REAL LIFE: someone plants another shop's product id; it must never link across shops.
  test('6. a product of another shop is stored as no product', async () => {
    expect((await track(slug, { kind: 'whatsapp_tap', productId: foreign })).status).toBe(204);
    const rows = await asShop(shop.tenantId, "SELECT product_id FROM shop_events WHERE kind = 'whatsapp_tap' ORDER BY created_at DESC LIMIT 1");
    expect(rows.rows[0].product_id).toBeNull();
    const res = await get(shop, '/v1/reports/interest?period=month');
    expect(res.body.data.totals.whatsappTaps).toBe(6);
    expect(res.body.data.topProducts.map((p) => p.name)).not.toContain('Other shop item');
  });

  // REAL LIFE: Zawadi's numbers must never include another shop's visitors, and the other way round.
  test('7. two shops never see each other\'s numbers', async () => {
    const mine = (await get(shop, '/v1/reports/interest?period=month')).body.data.totals;
    const theirs = (await get(other, '/v1/reports/interest?period=month')).body.data.totals;
    expect(theirs).toEqual({ visits: 0, whatsappTaps: 0, callTaps: 0, productViews: 0, orders: 0 });
    expect(mine.visits).toBe(3);
    await many(otherSlug, { kind: 'visit' }, 2);
    const after = (await get(shop, '/v1/reports/interest?period=month')).body.data.totals;
    expect(after.visits).toBe(3);
    expect((await get(other, '/v1/reports/interest?period=month')).body.data.totals.visits).toBe(2);
  });

  // REAL LIFE: the funnel must count real checkouts (paid or waiting) and ignore abandoned baskets.
  test('8. orders count paid and waiting orders, not abandoned baskets', async () => {
    const paid = await makeOrder(shop.tenantId, { status: 'paid', name: 'Wanjiru', items: [{ name: 'Scarf', price: 100000, qty: 1 }] });
    const waiting = await makeOrder(shop.tenantId, { status: 'created', name: 'Amina', items: [{ name: 'Hat', price: 50000, qty: 1 }] });
    await asShop(shop.tenantId, 'UPDATE orders SET awaiting_payment_at = now() WHERE id = $1', [waiting.orderId]);
    await makeOrder(shop.tenantId, { status: 'created', name: 'Basket', items: [{ name: 'Abandoned', price: 50000, qty: 1 }] });
    expect(paid.orderId).toBeTruthy();
    const res = await get(shop, '/v1/reports/interest?period=month');
    expect(res.body.data.totals.orders).toBe(2);
  });

  // REAL LIFE: choosing "Last month" must not count this month's taps, and a custom range must find old ones.
  test('9. the period decides which events count', async () => {
    await asShop(shop.tenantId, "UPDATE shop_events SET created_at = now() - interval '40 days' WHERE kind = 'call_tap'");
    const month = (await get(shop, '/v1/reports/interest?period=month')).body.data.totals;
    expect(month.callTaps).toBe(0);
    const day = new Date(Date.now() - 40 * 86400000 + 3 * 3600000).toISOString().slice(0, 10);
    const custom = (await get(shop, `/v1/reports/interest?period=custom&from=${day}&to=${day}`)).body.data.totals;
    expect(custom.callTaps).toBe(1);
  });

  // REAL LIFE: a half-chosen custom range must be a kind 400, like the money reports.
  test('10. a bad custom range answers 400', async () => {
    expect((await get(shop, '/v1/reports/interest?period=custom&from=2026-12-01')).status).toBe(400);
    expect((await get(shop, '/v1/reports/interest?period=custom&from=2026-12-05&to=2026-12-01')).status).toBe(400);
  });
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the failing test name; test 7 and 8 are the isolation ones (most urgent).

## If you only read this part

- **Why This File Exists:**   Pins the public tracking door and the report numbers, with two shops.
- **What It Solves:**   Real life: an owner must see her own numbers only, and a stranger must not be able to plant events in another shop.
- **How To Use:**   cd apps/api ; node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/interest.happy-path.test.js --runInBand THIS WHEN A TEST FAILS   Read the test name as a sentence, find its REAL LIFE comment to see who is hurt, then fix the code (not the test) unless the rule really changed.
