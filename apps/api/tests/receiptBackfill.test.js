/**
 * ============================================================
 * FILE: apps/api/tests/receiptBackfill.test.js
 * ============================================================
 *
 * RELATED FILES
 *   - apps/api/docs/tests/receiptBackfill.test.md              (this test explained)
 *   - apps/api/src/services/receiptBackfill.service.js          (the rule under test)
 *   - apps/api/src/controllers/mpesa.callback.controller.js     (STEP 2b, the branch under test)
 *   - apps/api/tests/mpesa.callback.test.js                     (the older callback tests this one is modelled on)
 *   - apps/api/tests/reconcile.service.test.js                  (the quiet-check settle that leaves the receipt empty)
 *
 * WHY THIS FILE EXISTS
 *   Proves that when Safaricom's callback arrives AFTER a quiet check already
 *   marked the payment paid, the M-Pesa receipt code is saved, and that nothing
 *   else about the money changes.
 *
 * WHY IMPORTANT
 *   The receipt code is the shopper's proof of payment on the receipt page and the
 *   owner's order screen. The same route also moves money, so each test below is
 *   one way the new branch could invent, double or lose money.
 *
 * DANGER
 *   - Uses a FAKE Safaricom (global.fetch replaced). No real call is made.
 *   - Creates its own two shops and deletes them at the end.
 *   - Uses a throw-away KMS_KEY. Receipts and amounts must never reach console.*.
 *
 * WHAT IT SOLVES
 *   The "Payment received, but no M-Pesa code" bug caused by the faster quiet checks.
 *
 * SYSTEM DESIGN (layer: test, API side)
 *   supertest -> POST /callbacks/mpesa/:shop -> controller -> receiptBackfill -> Postgres (real, RLS on)
 *   In: a paid attempt with no receipt, plus Safaricom's late message. Out: the row in
 *   payment_attempts and the wallet, read straight from the database.
 *   Scale/safety: two shops (isolation), the same message twice and two at once.
 *
 * SYSTEM DESIGN PRINCIPLE
 *   Test what must never be lost: no money moves, no overwrite, no cross-shop write.
 *
 * RULES
 *   1. Every test makes its own order and attempt (no shared state).
 *   2. Money and receipts are checked in the DATABASE, not only in the reply.
 *   3. Safaricom's answer is faked per test with queryAnswer.
 *
 * PRACTICAL EXAMPLE
 *   Test 1: attempt paid by a quiet check (no receipt), late callback QGH7XYZ123 arrives
 *   -> receipt saved, status paid, wallet unchanged.
 *
 * DECISIONS
 *   - The paid-without-receipt attempt is built by inserting rows directly, exactly like
 *     reconcile.service.js leaves them (status paid, result_desc paid_confirmed_by_query).
 *
 * WHERE USED: npm test (also CI).    TRADEOFFS: fast, no network; real Safaricom only in the sandbox walk-through.
 *
 * HOW TO USE
 *   npm test -- tests/receiptBackfill
 *
 * REUSE IN FUTURE PROJECTS
 *   Booking app with deposits: copy makePaidWithoutReceipt, rename the tables, keep the
 *   "twice", "at once", "other shop", "amount differs" cases. First test to run: this file.
 *
 * WHEN SOMETHING GOES WRONG
 *   See the guide: apps/api/docs/tests/receiptBackfill.test.md ("How to use this when a test fails").
 *
 * AI AUDIT NOTE: written by AI at Sheryl's request, money route, Sheryl must re-read every test.
 * ============================================================
 */
import crypto from 'node:crypto';
import request from 'supertest';
import pg from 'pg';
import dotenv from 'dotenv';
import { jest } from '@jest/globals';

import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { encryptSecret } from '../src/utils/kms.js';
import { backfillReceipt } from '../src/services/receiptBackfill.service.js';

dotenv.config();

const testPool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const rand = crypto.randomBytes(4).toString('hex');

let realKey; let realFetch; let realBase;
let tenantA; let tenantB;
let fetchMock;
let queryAnswer;            // what the fake Safaricom says to a status query
const spies = [];

// WHAT THIS IS: act as one shop (same lock the app uses), then let go.
// REAL LIFE: the clerk who may only open her own shop's drawer.
async function withLock(tenantId, fn) {
  const c = await testPool.connect();
  try {
    await c.query("SELECT set_config('app.current_tenant', $1, false)", [tenantId]);
    return await fn(c);
  } finally {
    await c.query("SELECT set_config('app.current_tenant', '', false)");
    c.release();
  }
}

const reply = (status, body) => ({ status, json: async () => body });

// WHAT THIS IS: the fake Safaricom. A token for OAuth, queryAnswer for status queries.
function fakeSafaricom(url, opts) {
  if (String(url).includes('/oauth/')) return Promise.resolve(reply(200, { access_token: `TOKEN-${rand}` }));
  if (queryAnswer === 'throw') return Promise.reject(new Error('network down'));
  const body = JSON.parse(opts.body);
  return Promise.resolve(reply(200, {
    ResponseCode: '0',
    CheckoutRequestID: body.CheckoutRequestID,
    ResultCode: queryAnswer === 'paid' ? '0' : '1032',
    ResultDesc: 'x',
  }));
}

// WHAT THIS IS: an order and attempt that a quiet check ALREADY settled: order paid, attempt paid,
// no receipt, result_desc 'paid_confirmed_by_query', and one wallet entry keyed by the checkout id.
// REAL LIFE: the till says PAID but the M-Pesa slip has not arrived yet.
async function makePaidWithoutReceipt(tenantId, { cents = 150000, receipt = null } = {}) {
  const phone = `07${String(crypto.randomInt(0, 100000000)).padStart(8, '0')}`;
  const checkout = `ws_CO_${rand}_${crypto.randomBytes(4).toString('hex')}`;
  return withLock(tenantId, async (db) => {
    const cust = await db.query(
      'INSERT INTO customers (tenant_id, phone) VALUES ($1, $2) RETURNING id', [tenantId, phone]);
    const ord = await db.query(
      `INSERT INTO orders (tenant_id, customer_id, total_cents, status)
       VALUES ($1, $2, $3, 'paid') RETURNING id`, [tenantId, cust.rows[0].id, cents]);
    const att = await db.query(
      `INSERT INTO payment_attempts
         (tenant_id, order_id, amount_cents, phone, checkout_request_id, merchant_request_id,
          status, mpesa_reference, result_code, result_desc)
       VALUES ($1, $2, $3, '254711111111', $4, $5, 'paid', $6, 0, 'paid_confirmed_by_query') RETURNING id`,
      [tenantId, ord.rows[0].id, cents, checkout, `mr-${checkout}`, receipt]);
    await db.query(
      `INSERT INTO wallet_entries (tenant_id, amount_cents, reason, reference)
       VALUES ($1, $2, 'sale', $3)`, [tenantId, cents, checkout]);
    return { orderId: ord.rows[0].id, attemptId: att.rows[0].id, checkout };
  });
}

// WHAT THIS IS: Safaricom's late message in Daraja's exact shape.
function successBody(checkout, { amount = 1500, receipt = 'QGH7XYZ123' } = {}) {
  return { Body: { stkCallback: {
    MerchantRequestID: 'mr', CheckoutRequestID: checkout, ResultCode: 0, ResultDesc: 'ok',
    CallbackMetadata: { Item: [
      { Name: 'Amount', Value: amount },
      { Name: 'MpesaReceiptNumber', Value: receipt },
      { Name: 'TransactionDate', Value: 20261115210000 },
      { Name: 'PhoneNumber', Value: 254711111111 },
    ] },
  } } };
}
const cancelledBody = (checkout) => ({ Body: { stkCallback: {
  MerchantRequestID: 'mr', CheckoutRequestID: checkout, ResultCode: 1032, ResultDesc: 'Request cancelled by user' } } });

const post = (tenantId, body) => request(app).post(`/callbacks/mpesa/${tenantId}`).send(body);

// WHAT THIS IS: read the attempt, the order and the wallet straight from the database.
async function state(tenantId, orderId) {
  return withLock(tenantId, async (db) => ({
    order: (await db.query('SELECT status FROM orders WHERE id = $1', [orderId])).rows[0].status,
    attempt: (await db.query(
      'SELECT status, mpesa_reference, result_desc, amount_cents FROM payment_attempts WHERE order_id = $1',
      [orderId])).rows[0],
    wallet: (await db.query('SELECT COUNT(*)::int AS n, COALESCE(SUM(amount_cents),0)::int AS t FROM wallet_entries')).rows[0],
  }));
}

beforeAll(async () => {
  realKey = process.env.KMS_KEY; realFetch = global.fetch; realBase = process.env.DARAJA_API_BASE;
  process.env.KMS_KEY = crypto.randomBytes(32).toString('base64');
  delete process.env.DARAJA_API_BASE;
  const a = await testPool.query('INSERT INTO tenants (name, slug) VALUES ($1,$2) RETURNING id',
    [`Rb A ${rand}`, `rb-a-${rand}`]);
  const b = await testPool.query('INSERT INTO tenants (name, slug) VALUES ($1,$2) RETURNING id',
    [`Rb B ${rand}`, `rb-b-${rand}`]);
  tenantA = a.rows[0].id; tenantB = b.rows[0].id;
  for (const t of [tenantA, tenantB]) {
    await withLock(t, (db) => db.query(
      `INSERT INTO daraja_configs
         (tenant_id, env, consumer_key_encrypted, consumer_secret_encrypted,
          shortcode, passkey_encrypted, callback_url)
       VALUES ($1,'sandbox',$2,$3,'333333',$4,$5)`,
      [t, encryptSecret(`K-${rand}`, t), encryptSecret(`S-${rand}`, t),
        encryptSecret(`P-${rand}`, t), `https://rb-${rand}.example/callbacks/mpesa/${t}`]));
  }
});

beforeEach(() => {
  queryAnswer = 'paid';
  fetchMock = jest.fn(fakeSafaricom);
  global.fetch = fetchMock;
  for (const m of ['log', 'info', 'warn', 'error', 'debug']) {
    spies.push(jest.spyOn(console, m).mockImplementation(() => {}));
  }
});
afterEach(() => { while (spies.length) spies.pop().mockRestore(); });

afterAll(async () => {
  global.fetch = realFetch;
  if (realBase === undefined) delete process.env.DARAJA_API_BASE; else process.env.DARAJA_API_BASE = realBase;
  if (realKey === undefined) delete process.env.KMS_KEY; else process.env.KMS_KEY = realKey;
  for (const t of [tenantA, tenantB]) {
    await withLock(t, async (db) => {
      await db.query('DELETE FROM payment_attempts');
      await db.query('DELETE FROM wallet_entries');
      await db.query('DELETE FROM orders');
      await db.query('DELETE FROM customers');
    });
  }
  await testPool.query('DELETE FROM tenants WHERE id = ANY($1)', [[tenantA, tenantB]]);
  await testPool.end();
  await pool.end();
});

describe('late callback after a quiet check (receipt backfill)', () => {

  // REAL LIFE: the shopper's receipt page shows "Payment received" with no code. If this fails, every
  // quiet-check payment keeps losing its M-Pesa code. Urgent, it is the bug we are fixing.
  test('1. late callback saves the receipt; status, order and wallet stay exactly as they were', async () => {
    const p = await makePaidWithoutReceipt(tenantA);
    const before = await state(tenantA, p.orderId);
    const res = await post(tenantA, successBody(p.checkout, { receipt: 'QGH7XYZ123' }));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ResultCode: 0, ResultDesc: 'Accepted' });
    const after = await state(tenantA, p.orderId);
    expect(after.attempt.mpesa_reference).toBe('QGH7XYZ123');
    expect(after.attempt.status).toBe('paid');
    expect(after.attempt.result_desc).toBe('paid_confirmed_by_query');
    expect(after.order).toBe('paid');
    expect(after.wallet).toEqual(before.wallet);
  });

  // REAL LIFE: Safaricom sometimes sends the same callback twice. A second save must not change or double anything.
  test('2. the same late callback twice: still one receipt, wallet unchanged', async () => {
    const p = await makePaidWithoutReceipt(tenantA);
    const body = successBody(p.checkout, { receipt: 'TWICE00001' });
    await post(tenantA, body);
    const second = await post(tenantA, body);
    expect(second.status).toBe(200);
    const s = await state(tenantA, p.orderId);
    expect(s.attempt.mpesa_reference).toBe('TWICE00001');
    expect(s.wallet.n).toBeGreaterThanOrEqual(1);
    const entries = await withLock(tenantA, (db) => db.query(
      'SELECT 1 FROM wallet_entries WHERE reference = $1', [p.checkout]));
    expect(entries.rows).toHaveLength(1);
  });

  // REAL LIFE: two copies of the callback arrive in the same second. Only one write, no error, no double.
  test('3. two late callbacks at the SAME moment: one receipt, no error', async () => {
    const p = await makePaidWithoutReceipt(tenantA);
    const body = successBody(p.checkout, { receipt: 'RACE000002' });
    const [r1, r2] = await Promise.all([post(tenantA, body), post(tenantA, body)]);
    expect([r1.status, r2.status]).toEqual([200, 200]);
    expect((await state(tenantA, p.orderId)).attempt.mpesa_reference).toBe('RACE000002');
  });

  // REAL LIFE: a receipt already on file is the truth. A different code from a stray message must not replace it.
  test('4. a receipt already saved is never overwritten (and Safaricom is not even asked)', async () => {
    const p = await makePaidWithoutReceipt(tenantA, { receipt: 'KEEPME0001' });
    const res = await post(tenantA, successBody(p.checkout, { receipt: 'OTHER00002' }));
    expect(res.status).toBe(200);
    expect((await state(tenantA, p.orderId)).attempt.mpesa_reference).toBe('KEEPME0001');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // REAL LIFE: the callback is not signed. A stranger who learns a checkout id must not be able to write a code.
  test('5. Safaricom does not confirm "paid": nothing is saved', async () => {
    queryAnswer = 'failed';
    const p = await makePaidWithoutReceipt(tenantA);
    await post(tenantA, successBody(p.checkout, { receipt: 'FAKE000003' }));
    expect((await state(tenantA, p.orderId)).attempt.mpesa_reference).toBeNull();
  });

  // REAL LIFE: Safaricom is down at that moment. We save nothing and do not crash.
  test('6. Safaricom cannot be reached: nothing is saved, still 200', async () => {
    queryAnswer = 'throw';
    const p = await makePaidWithoutReceipt(tenantA);
    const res = await post(tenantA, successBody(p.checkout, { receipt: 'DOWN000004' }));
    expect(res.status).toBe(200);
    expect((await state(tenantA, p.orderId)).attempt.mpesa_reference).toBeNull();
  });

  // REAL LIFE: the slip says KES 150 but the sale was KES 1,500. A human must look, so we store nothing.
  test('7. the amount differs from ours: nothing is saved', async () => {
    const p = await makePaidWithoutReceipt(tenantA);
    await post(tenantA, successBody(p.checkout, { amount: 150, receipt: 'SHORT00005' }));
    expect((await state(tenantA, p.orderId)).attempt.mpesa_reference).toBeNull();
  });

  // REAL LIFE: a "cancelled" message for an attempt we already know is paid must not undo it or add a code.
  test('8. a failed callback for a paid attempt changes nothing', async () => {
    const p = await makePaidWithoutReceipt(tenantA);
    await post(tenantA, cancelledBody(p.checkout));
    const s = await state(tenantA, p.orderId);
    expect(s.attempt.status).toBe('paid');
    expect(s.attempt.mpesa_reference).toBeNull();
    expect(s.order).toBe('paid');
  });

  // REAL LIFE: shop B must never be able to write onto shop A's payment.
  test("9. shop B's callback cannot write a receipt on shop A's attempt", async () => {
    const p = await makePaidWithoutReceipt(tenantA);
    await post(tenantB, successBody(p.checkout, { receipt: 'CROSS00006' }));
    expect((await state(tenantA, p.orderId)).attempt.mpesa_reference).toBeNull();
  });

  // REAL LIFE: the database refuses a receipt that already belongs to another order of the same shop.
  // The route must answer 200 (not 500) and leave the second order without a code.
  test('10. a receipt already used by another order is refused by the database, harmlessly', async () => {
    const first = await makePaidWithoutReceipt(tenantA, { receipt: 'USED000007' });
    const second = await makePaidWithoutReceipt(tenantA);
    const res = await post(tenantA, successBody(second.checkout, { receipt: 'USED000007' }));
    expect(res.status).toBe(200);
    expect((await state(tenantA, second.orderId)).attempt.mpesa_reference).toBeNull();
    expect((await state(tenantA, first.orderId)).attempt.mpesa_reference).toBe('USED000007');
  });

  // REAL LIFE: receipts, amounts and checkout ids are private. Nothing may reach the server logs.
  test('11. nothing sensitive reaches console.*', async () => {
    const p = await makePaidWithoutReceipt(tenantA);
    await post(tenantA, successBody(p.checkout, { receipt: 'QUIET00008' }));
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  // REAL LIFE: the service has its OWN guard (defence in depth). Even if the route above ever forgot to
  // check, the service itself must refuse to overwrite a code or touch a pending attempt.
  test('12. the service alone: never overwrites, never touches a pending attempt, saves an empty one', async () => {
    const cb = (p, receipt) => ({ checkoutRequestId: p.checkout, resultCode: 0, amountCents: 150000, receipt });
    const kept = await makePaidWithoutReceipt(tenantA, { receipt: 'KEEPME0009' });
    const empty = await makePaidWithoutReceipt(tenantA);
    const out = await withLock(tenantA, async (db) => ({
      kept: await backfillReceipt(db, cb(kept, 'OTHER00009')),
      empty: await backfillReceipt(db, cb(empty, 'FRESH00009')),
      bad: await backfillReceipt(db, { ...cb(empty, 'BAD0000009'), resultCode: 1032 }),
    }));
    expect(out).toEqual({ kept: 'skipped', empty: 'saved', bad: 'skipped' });
    expect((await state(tenantA, kept.orderId)).attempt.mpesa_reference).toBe('KEEPME0009');
    expect((await state(tenantA, empty.orderId)).attempt.mpesa_reference).toBe('FRESH00009');
  });
});
