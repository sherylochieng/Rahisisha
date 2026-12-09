// =============================================================================
// FILE: apps/api/tests/buying.happy-path.test.js   (Week 31 Day 3, how customers buy)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/buying.happy-path.test.md  its own guide
//   apps/api/src/services/buying.service.js, buyingParams.js  the rules under test
//   apps/api/src/controllers/buying.controller.js, apps/api/src/routes/buying.routes.js  the URLs under test
//   apps/api/src/services/setup.service.js  savePayment keeps the Order now switch in step (tested here too)
//   apps/api/src/controllers/checkout.controller.js  createCheckout refuses when Order now is off
//   apps/api/tests/isolation/buying.cross-tenant.test.js  the two-shop version
//
// WHY THIS FILE EXISTS
//   Proves, through the real URLs and a real database, that an owner can choose how customers buy, that shoppers see only the minimum, and that a shop with Order now off really refuses web orders.
//
// WHY IMPORTANT
//   These are the settings every shopper meets on every product page.
//
// DANGER
//   If the public-answer test is removed, a future change could leak the shop's till number to anyone.
//
// WHAT IT SOLVES
//   Real life: Zawadi turns Order now and WhatsApp on; Mama Mboga turns on Call only; both must work and neither may show pay details to strangers.
//
// SYSTEM DESIGN
//   Architecture: integration tests (real Express app, real Postgres with row-level security). Layer: test. Flow: supertest -> app.js -> controller -> service -> Postgres.
//   Must never: share data between tests except through the one shop built in beforeAll. Scale: a handful of requests.
//
// SYSTEM DESIGN PRINCIPLE
//   Test through the public door, one behaviour per test, order-dependent tests are numbered and explained.
//
// RULES
//   Tests run in order against one shop; each builds on the last (numbers show the story).
//
// WHY IT IS USED
//   npm test and CI.
//
// PRACTICAL EXAMPLE
//   PUT /v1/buying { checkout:true, inquiry:true, call:false, pay:{kind:'till',number:'5123456'} } -> 200
//
// DECISIONS
//   One shop for the whole file, because the story (profile numbers, then switches) is the real order an owner follows.
//
// WHERE USED
//   npm test, CI.
//
// TRADEOFFS
//   Gain: realistic. Cost: tests depend on order; keep the numbering.
//
// HOW TO USE
//   node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/buying.happy-path.test.js
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: "Book online / Message / Call" settings. 2. Farm marketplace: ordering options. Rename routes and fields.
//
// WHEN SOMETHING GOES WRONG
//   Test 1 fails with 500: migration 045 columns missing, rebuild the test database from SCHEMA.sql. Test 3 fails: the profile numbers did not save, run the shop profile tests first.
//
// EXPLAINED PIECE BY PIECE
//   helpers (get/put), beforeAll (one shop), then tests 1 to 12.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop, readShopSlug } from './helpers/categoryKit.js';
import { asShop } from './helpers/orderKit.js';

dotenv.config();

let cookie;
let t;
let slug;

// WHAT THIS IS: three tiny callers so every test reads like a sentence.
const getBuying = (c = cookie) => request(app).get('/v1/buying').set('Cookie', c);
const putBuying = (body, c = cookie) => request(app).put('/v1/buying').set('Cookie', c).send(body);
const publicBuying = () => request(app).get(`/v1/storefront/${slug}/buying`);

const TILL = { kind: 'till', number: '5123456' };

beforeAll(async () => {
  const shop = await signupTestShop('Buying');
  cookie = shop.cookie;
  t = shop.tenantId;
  slug = await readShopSlug(t);
});

describe('How customers buy (owner settings)', () => {
  // REAL LIFE: needs a login; a stranger must not read or change a shop's settings.
  test('1. no login means 401', async () => {
    expect((await request(app).get('/v1/buying')).status).toBe(401);
    expect((await request(app).put('/v1/buying').send({})).status).toBe(401);
  });

  // REAL LIFE: every shop made before this feature must behave as before: Order now on.
  test('2. a brand-new shop has Order now on and nothing else', async () => {
    const res = await getBuying();
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ checkout: true, inquiry: false, call: false, pay: null, hasWhatsapp: false, hasCallNumber: false });
  });

  // REAL LIFE: a chat button with no chat number would open WhatsApp to nobody.
  test('3. Ask on WhatsApp and Call shop need numbers on the profile first', async () => {
    const res = await putBuying({ checkout: true, inquiry: true, call: true, pay: TILL });
    expect(res.status).toBe(400);
    expect(res.body.error.details.inquiry).toMatch(/WhatsApp number/);
    expect(res.body.error.details.call).toMatch(/call number/);
  });

  // REAL LIFE: the normal case, Zawadi turns on Order now and Ask on WhatsApp.
  test('4. with numbers saved, Order now plus WhatsApp plus Call saves and reads back', async () => {
    const prof = await request(app).put('/v1/shop/profile').set('Cookie', cookie)
      .send({ whatsappNumber: '0712345678', callNumber: '0722345678' });
    expect(prof.status).toBe(200);
    const res = await putBuying({ checkout: true, inquiry: true, call: true, pay: { ...TILL } });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ checkout: true, inquiry: true, call: true, pay: { kind: 'till', number: '5123456', account: null }, hasWhatsapp: true, hasCallNumber: true });
    expect((await getBuying()).body.data.pay.number).toBe('5123456');
  });

  // REAL LIFE: the setup checklist's Payment step must tick for the same choice.
  test('5. the setup checklist sees the same choice', async () => {
    const res = await request(app).get('/v1/setup').set('Cookie', cookie);
    expect(res.body.data.payment).toMatchObject({ method: 'manual', kind: 'till', number: '5123456' });
  });

  // REAL LIFE: a shop with every button off cannot sell.
  test('6. turning all three off is refused', async () => {
    const res = await putBuying({ checkout: false, inquiry: false, call: false });
    expect(res.status).toBe(400);
    expect(res.body.error.details.inquiry).toMatch(/at least one/);
  });

  // REAL LIFE: the public product page asks which buttons to draw; strangers must never learn the till.
  test('7. the public answer shows buttons and the call number, but never the till', async () => {
    const res = await publicBuying();
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ checkout: true, inquiry: true, call: true, whatsappNumber: '254712345678', callNumber: '254722345678', handPay: true });
    expect(JSON.stringify(res.body)).not.toContain('5123456');
  });

  // REAL LIFE: Mama Mboga: only a phone number, Call shop alone.
  test('8. Call shop alone saves, drops the till and turns Order now off', async () => {
    const res = await putBuying({ checkout: false, inquiry: false, call: true });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ checkout: false, inquiry: false, call: true, pay: null });
    const row = await asShop(t, 'SELECT pay_method, pay_kind, pay_number FROM brand_profiles');
    expect(row.rows[0]).toEqual({ pay_method: 'whatsapp', pay_kind: null, pay_number: null });
  });

  // REAL LIFE: when only Call is on, the public answer hides Order now and Ask on WhatsApp.
  test('9. the public answer follows the switches', async () => {
    expect((await publicBuying()).body.data).toEqual({ checkout: false, inquiry: false, call: true, whatsappNumber: null, callNumber: '254722345678', handPay: true });
  });

  // REAL LIFE: a stale page or a hand-made request must not create web orders for a shop that said "ask first".
  test('10. a shop with Order now off refuses a web order', async () => {
    const res = await request(app).post(`/v1/storefront/${slug}/checkout`)
      .send({ name: 'Amina', phone: '0711111111', items: [{ productId: '00000000-0000-4000-8000-000000000000', quantity: 1 }] });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('checkout_off');
  });

  // REAL LIFE: choosing WhatsApp in the setup checklist must also switch Order now off, so the two pages never disagree.
  test('11. the setup checklist WhatsApp choice turns Order now off', async () => {
    await putBuying({ checkout: true, inquiry: false, call: true, pay: TILL });
    const set = await request(app).put('/v1/setup/payment').set('Cookie', cookie).send({ method: 'whatsapp' });
    expect(set.status).toBe(200);
    expect((await getBuying()).body.data).toMatchObject({ checkout: false, inquiry: true, call: true, pay: null });
  });

  // REAL LIFE: choosing a till in the setup checklist turns Order now on again.
  test('12. the setup checklist till choice turns Order now on', async () => {
    const set = await request(app).put('/v1/setup/payment').set('Cookie', cookie).send({ method: 'manual', kind: 'till', number: '5123456' });
    expect(set.status).toBe(200);
    expect((await getBuying()).body.data).toMatchObject({ checkout: true, pay: { kind: 'till', number: '5123456' } });
  });
  // REAL LIFE: Amina's shop has automatic M-Pesa. She turns Order now on with no till and it stays on (it must not read as WhatsApp only).
  test('13. a shop with M-Pesa keys can turn Order now on without a till', async () => {
    const shop = await signupTestShop('BuyingKeys');
    await asShop(shop.tenantId,
      `INSERT INTO daraja_configs (tenant_id, env, consumer_key_encrypted, consumer_secret_encrypted, shortcode, passkey_encrypted, callback_url)
       VALUES ($1, 'sandbox', 'x', 'x', '174379', 'x', 'https://example.com/cb')`, [shop.tenantId]);
    const res = await putBuying({ checkout: true, inquiry: false, call: false }, shop.cookie);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ checkout: true, pay: null });
    expect((await getBuying(shop.cookie)).body.data).toMatchObject({ checkout: true, inquiry: false });
    // a shop WITHOUT keys is still refused
    const bare = await putBuying({ checkout: true, inquiry: false, call: false });
    expect(bare.status).toBe(400);
  });
});
