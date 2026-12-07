/**
 * FILE: apps/api/tests/setup.happy-path.test.js   (Week 31 Day 2, setup checklist)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/setup.happy-path.test.md : the guide for this file.
 *  - apps/api/src/services/setup.service.js, setupParams.js, controllers/setup.controller.js : the code under test.
 *  - sql/migrations/044_payment_choice.sql : the columns and constraints it relies on.
 *  - apps/api/tests/helpers/categoryKit.js, orderKit.js : signupTestShop and asShop.
 *
 * WHY THIS FILE EXISTS: proves on a real database that the four steps tick for real reasons and that the payment choice is saved and checked.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/setup.happy-path.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the service. Fix order: 4, 2, 5.
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';
import { asShop } from './helpers/orderKit.js';

dotenv.config();

let cookie;
let t;

// WHAT THIS IS: the three setup calls and the shop-profile call, as this shop.
const getSetup = (c = cookie) => request(app).get('/v1/setup').set('Cookie', c);
const putPay = (body, c = cookie) => request(app).put('/v1/setup/payment').set('Cookie', c).send(body);
const keys = (res) => res.body.data.steps.filter((s) => s.done).map((s) => s.key);

// WHAT THIS IS: makes a product (status, photo or not) with one option holding "stock", and returns its id.
async function product({ status = 'active', photo = true, stock = 3, deleted = false } = {}) {
  const p = await asShop(
    t,
    `INSERT INTO products (tenant_id, name, price_cents, status, image_url, deleted_at)
     VALUES ($1, 'Test dress', 250000, $2, $3, $4) RETURNING id`,
    [t, status, photo ? 'https://example.com/a.jpg' : null, deleted ? new Date() : null],
  );
  await asShop(t, 'INSERT INTO product_variants (tenant_id, product_id, stock) VALUES ($1, $2, $3)', [t, p.rows[0].id, stock]);
  return p.rows[0].id;
}

beforeAll(async () => {
  const shop = await signupTestShop('Setup');
  cookie = shop.cookie;
  t = shop.tenantId;
});

describe('GET /v1/setup', () => {
  // REAL LIFE: the first time an owner opens the app nothing is done, and that is not an error.
  test('1. a brand-new shop has nothing done', async () => {
    const res = await getSetup();
    expect(res.status).toBe(200);
    expect(res.body.error).toBeNull();
    expect(res.body.data).toMatchObject({ doneCount: 0, total: 4, complete: false, payment: null });
    expect(res.body.data.steps.map((s) => s.key)).toEqual(['profile', 'product', 'payment', 'share']);
  });

  // REAL LIFE: adding your WhatsApp number on the shop profile page ticks step 1.
  test('2. the WhatsApp number ticks the profile step', async () => {
    const save = await request(app).put('/v1/shop/profile').set('Cookie', cookie).send({ whatsappNumber: '0712345678' });
    expect(save.status).toBe(200);
    expect(keys(await getSetup())).toEqual(['profile']);
  });

  // REAL LIFE: only a product a customer could really buy counts: active, with a photo, and in stock.
  test('3. only a buyable product ticks the product step', async () => {
    await product({ status: 'draft' });
    expect(keys(await getSetup())).not.toContain('product');
    await product({ photo: false });
    expect(keys(await getSetup())).not.toContain('product');
    await product({ stock: 0 });
    expect(keys(await getSetup())).not.toContain('product');
    await product({ deleted: true });
    expect(keys(await getSetup())).not.toContain('product');
    await product();
    expect(keys(await getSetup())).toContain('product');
  });
});

describe('PUT /v1/setup/payment', () => {
  // REAL LIFE: choosing WhatsApp ticks step 3 straight away and keeps everything else on the profile.
  test('4. choosing WhatsApp ticks payment and keeps the rest of the profile', async () => {
    const res = await putPay({ method: 'whatsapp' });
    expect(res.status).toBe(200);
    expect(res.body.data.payment).toEqual({ method: 'whatsapp', kind: null, number: null, account: null });
    const after = await getSetup();
    expect(keys(after)).toEqual(expect.arrayContaining(['profile', 'product', 'payment']));
    const profile = await request(app).get('/v1/shop/profile').set('Cookie', cookie);
    expect(profile.body.data.whatsapp_number).toBe('254712345678');
  });

  // REAL LIFE: the till you type is the till customers are told to pay.
  test('5. a till, a paybill and a phone number are saved as typed, and switching clears the old ones', async () => {
    const till = await putPay({ method: 'manual', kind: 'till', number: '5123 456' });
    expect(till.body.data.payment).toEqual({ method: 'manual', kind: 'till', number: '5123456', account: null });
    const paybill = await putPay({ method: 'manual', kind: 'paybill', number: '400200', account: 'Order number' });
    expect(paybill.body.data.payment).toEqual({ method: 'manual', kind: 'paybill', number: '400200', account: 'Order number' });
    const send = await putPay({ method: 'manual', kind: 'send', number: '0722 198 450' });
    expect(send.body.data.payment).toEqual({ method: 'manual', kind: 'send', number: '254722198450', account: null });
    const back = await putPay({ method: 'whatsapp' });
    expect(back.body.data.payment).toEqual({ method: 'whatsapp', kind: null, number: null, account: null });
    expect((await getSetup()).body.data.payment).toEqual({ method: 'whatsapp', kind: null, number: null, account: null });
  });

  // REAL LIFE: a bad till must be refused with a message that names the box, and must not change what is saved.
  test('6. a bad choice is a 400 that names the box and saves nothing', async () => {
    await putPay({ method: 'manual', kind: 'till', number: '5123456' });
    const bad = await putPay({ method: 'manual', kind: 'till', number: '12' });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toMatchObject({ code: 'validation', details: { number: expect.stringMatching(/5 to 7 digits/) } });
    expect((await getSetup()).body.data.payment.number).toBe('5123456');
    expect((await putPay({ method: 'cash' })).status).toBe(400);
    expect((await putPay({ method: 'manual', kind: 'paybill', number: '400200' })).body.error.details.account).toBeDefined();
    expect((await putPay({ method: 'whatsapp', tenantId: 'x' })).status).toBe(400);
  });

  // REAL LIFE: even a bug or a script that skips the API check cannot leave a "manual" choice without a number.
  test('7. the database itself refuses an inconsistent payment row', async () => {
    await expect(asShop(t, `UPDATE brand_profiles SET pay_method = 'manual', pay_kind = NULL, pay_number = NULL WHERE tenant_id = $1`, [t])).rejects.toThrow();
    await expect(asShop(t, `UPDATE brand_profiles SET pay_method = 'cash' WHERE tenant_id = $1`, [t])).rejects.toThrow();
  });
});

describe('POST /v1/setup/shared', () => {
  // REAL LIFE: sharing your link once ticks step 4, and sharing again changes nothing.
  test('8. sharing the link ticks the share step and stays ticked', async () => {
    expect(keys(await getSetup())).not.toContain('share');
    const first = await request(app).post('/v1/setup/shared').set('Cookie', cookie);
    expect(first.status).toBe(200);
    const stamp = (await asShop(t, 'SELECT link_shared_at FROM brand_profiles WHERE tenant_id = $1', [t])).rows[0].link_shared_at;
    const again = await request(app).post('/v1/setup/shared').set('Cookie', cookie);
    expect(again.status).toBe(200);
    const stamp2 = (await asShop(t, 'SELECT link_shared_at FROM brand_profiles WHERE tenant_id = $1', [t])).rows[0].link_shared_at;
    expect(new Date(stamp2).getTime()).toBe(new Date(stamp).getTime());
    expect(keys(await getSetup())).toContain('share');
  });

  // REAL LIFE: when all four are done the owner is told the shop is ready.
  test('9. all four done means complete', async () => {
    const res = await getSetup();
    expect(res.body.data).toMatchObject({ doneCount: 4, total: 4, complete: true });
  });

  // REAL LIFE: a shop whose only step is "share" (no profile row yet) still works: the row is created on the spot.
  test('10. sharing works for a shop with no profile row yet', async () => {
    const fresh = await signupTestShop('SetupShare');
    const res = await request(app).post('/v1/setup/shared').set('Cookie', fresh.cookie);
    expect(res.status).toBe(200);
    expect(keys(await getSetup(fresh.cookie))).toEqual(['share']);
  });
});

// (Week 31 Day 2, change after feedback) a second shop that only has a call number.
describe('step 1: how customers reach you', () => {
  // REAL LIFE: a shop that gives only a phone number to call (no WhatsApp) must still tick step 1, or the setup card never goes away.
  test('11. a call number alone ticks the profile step', async () => {
    const other = await signupTestShop('SetupCall');
    const before = await request(app).get('/v1/setup').set('Cookie', other.cookie);
    expect(before.body.data.steps.find((s) => s.key === 'profile').done).toBe(false);
    const save = await request(app).put('/v1/shop/profile').set('Cookie', other.cookie).send({ callNumber: '0712345678' });
    expect(save.status).toBe(200);
    const after = await request(app).get('/v1/setup').set('Cookie', other.cookie);
    expect(after.body.data.steps.find((s) => s.key === 'profile').done).toBe(true);
  });
});
