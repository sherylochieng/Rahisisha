// =============================================================================
// FILE: apps/api/tests/payments.stock.test.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/tests/payments.stock.test.md
//   tests        : apps/api/src/controllers/mpesa.callback.controller.js (stock effects)
//                  apps/api/src/services/reconcile.service.js (stock effects)
//   uses         : apps/api/tests/helpers/stockKit.js
//   sibling      : apps/api/tests/mpesa.callback.test.js, reconcile.service.test.js (money rules)
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   Proves that BOTH real payment paths (Safaricom's callback and the reconcile "did it
//   go through?" check) take the stock when the money arrives, and release the hold when
//   it does not. The older callback and reconcile tests prove the MONEY rules; this file
//   proves the STOCK rules on the same paths.
//
// WHY IMPORTANT
//   Stock is only correct if it follows money on every path. A path that marks orders
//   paid without taking stock is the original bug of this batch.
//
// DANGER (what breaks without it)
//   Someone edits one payment path and forgets the stock; only this file notices.
//
// WHAT IT SOLVES
//   9 checks across the callback and reconcile: paid takes stock, failed releases the
//   hold, repeats are safe, a wrong amount changes nothing, a second pending payment
//   keeps the hold.
//
// SYSTEM DESIGN
//   Layer: integration test: HTTP callback (supertest) and the reconcile service, both
//   against a real database and a pretend Safaricom (a mocked global fetch).
//
// SYSTEM DESIGN PRINCIPLE
//   Test the behaviour at both entry points of a rule that was deliberately moved into
//   one shared function (orderPayment.service.js): same outcome from both doors.
//
// RULES
//   1. The pretend Safaricom answers the status query with queryAnswer ('paid'/'failed').
//   2. Real secrets are replaced with throw-away keys; the real fetch is restored afterAll.
//   3. Console output is silenced during tests.
//
// WHY IT IS USED
//   It is the proof that the DRY refactor (one shared "mark paid") did not leave a path behind.
//
// PRACTICAL EXAMPLE
//   Order for 1 dress M (stock 2). Safaricom confirms. Stock becomes 1, a 'sale' is logged.
//
// DECISIONS
//   A new file rather than editing the two older test files, so their money tests stay
//   exactly as they were.
//
// WHERE USED
//   npm test in apps/api, and CI.
//
// TRADEOFFS
//   + Both doors, one file. - Repeats a little setup from the older payment tests.
//
// HOW TO USE
//   cd apps/api ; npm test -- payments.stock
//
// REUSE IN FUTURE PROJECTS
//   Any app with two ways a payment can be confirmed (webhook and polling): copy this
//   shape, one assertion list, two doors.
//
// WHEN SOMETHING GOES WRONG
//   - "paid" tests fail but older callback tests pass: markOrderPaid is not called in that path.
//   - "failed" tests fail: releaseOrderHold is not called after the attempt is closed.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   fakeSafaricom = the pretend bank answering the "did it happen?" question.
//   scene()       = an order with one dress line, a hold and a pending payment.
//   callback tests= Safaricom calls us.   reconcile tests = we call Safaricom.

import crypto from 'node:crypto';
import request from 'supertest';
import { jest } from '@jest/globals';

import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { encryptSecret } from '../src/utils/kms.js';
import { reconcileAttempt } from '../src/services/reconcile.service.js';
import { placeHolds } from '../src/services/stockReservation.service.js';
import {
  withLock, makeTenant, makeProduct, makeOrder, makeAttempt,
  stockOf, holdsOf, movementsOf, orderRow, cleanup, closeStockKit,
} from './helpers/stockKit.js';

const rand = crypto.randomBytes(4).toString('hex');
let T; let realKey; let realFetch; let realBase;
let queryAnswer;      // 'paid' or 'failed': what the pretend Safaricom says to a status query
const spies = [];

// WHAT THIS IS: the pretend Safaricom (a token for login, then queryAnswer for status).
const reply = (status, body) => ({ status, json: async () => body });
function fakeSafaricom(url, opts) {
  if (String(url).includes('/oauth/')) return Promise.resolve(reply(200, { access_token: `TOKEN-${rand}` }));
  const body = JSON.parse(opts.body);
  return Promise.resolve(reply(200, {
    ResponseCode: '0',
    CheckoutRequestID: body.CheckoutRequestID,
    ResultCode: queryAnswer === 'paid' ? '0' : '1032',
    ResultDesc: 'x',
  }));
}

// WHAT THIS IS: Safaricom's callback messages, in Daraja's exact shape. The amount is in
// shillings (2500 = 250000 cents).
const successBody = (checkout, amount = 2500) => ({ Body: { stkCallback: {
  MerchantRequestID: 'mr', CheckoutRequestID: checkout, ResultCode: 0, ResultDesc: 'ok',
  CallbackMetadata: { Item: [
    { Name: 'Amount', Value: amount },
    { Name: 'MpesaReceiptNumber', Value: `R${crypto.randomBytes(5).toString('hex').toUpperCase()}` },
    { Name: 'TransactionDate', Value: 20261115210000 },
    { Name: 'PhoneNumber', Value: 254711111111 },
  ] },
} } });
const failedBody = (checkout) => ({ Body: { stkCallback: {
  MerchantRequestID: 'mr', CheckoutRequestID: checkout, ResultCode: 1032, ResultDesc: 'Request cancelled by user',
} } });
const post = (body) => request(app).post(`/callbacks/mpesa/${T}`).send(body);

// WHAT THIS IS: one dress (size M, `stock` in stock), an order for 1, its hold, and a
// pending payment attempt of KES 2,500.
async function scene(stock = 2) {
  const { ids } = await makeProduct(T, { sizes: [{ label: 'M', stock }] });
  const orderId = await makeOrder(T, [{ variantId: ids.M, quantity: 1, label: 'M' }]);
  await withLock(T, (db) => placeHolds(db, orderId, [{ variantId: ids.M, quantity: 1 }]));
  const attempt = await makeAttempt(T, orderId, { amountCents: 250000 });
  return { variantId: ids.M, orderId, attempt };
}

beforeAll(async () => {
  realKey = process.env.KMS_KEY; realFetch = global.fetch; realBase = process.env.DARAJA_API_BASE;
  process.env.KMS_KEY = crypto.randomBytes(32).toString('base64');
  delete process.env.DARAJA_API_BASE;
  T = await makeTenant('PayStock');
  // M-Pesa settings for this shop, with throw-away secrets.
  await withLock(T, (db) => db.query(
    `INSERT INTO daraja_configs
       (tenant_id, env, consumer_key_encrypted, consumer_secret_encrypted,
        shortcode, passkey_encrypted, callback_url)
     VALUES ($1,'sandbox',$2,$3,'333333',$4,$5)`,
    [T, encryptSecret(`K-${rand}`, T), encryptSecret(`S-${rand}`, T),
      encryptSecret(`P-${rand}`, T), `https://ps-${rand}.example/callbacks/mpesa/${T}`]));
});

beforeEach(() => {
  queryAnswer = 'paid';
  global.fetch = jest.fn(fakeSafaricom);
  for (const m of ['log', 'info', 'warn', 'error', 'debug']) {
    spies.push(jest.spyOn(console, m).mockImplementation(() => {}));
  }
});
afterEach(() => { while (spies.length) spies.pop().mockRestore(); });

afterAll(async () => {
  global.fetch = realFetch;
  if (realBase === undefined) delete process.env.DARAJA_API_BASE; else process.env.DARAJA_API_BASE = realBase;
  if (realKey === undefined) delete process.env.KMS_KEY; else process.env.KMS_KEY = realKey;
  await cleanup([T]);
  await closeStockKit();
  await pool.end();
});

describe('M-Pesa callback and stock', () => {
  // REAL LIFE: Safaricom says "paid": the shelf count drops, the book says why, the hold is done.
  test('1. a real payment takes the stock and confirms the hold', async () => {
    const { variantId, orderId, attempt } = await scene(2);
    await post(successBody(attempt.checkout));
    expect((await orderRow(T, orderId)).status).toBe('paid');
    expect(await stockOf(T, variantId)).toBe(1);
    expect(await movementsOf(T, orderId)).toEqual([{ variant_id: variantId, type: 'sale', quantity: -1 }]);
    expect((await holdsOf(T, orderId))[0].status).toBe('confirmed');
  });

  // REAL LIFE: Safaricom sends the same message twice: the dress is sold once.
  test('2. the same callback twice sells once', async () => {
    const { variantId, attempt } = await scene(3);
    await post(successBody(attempt.checkout));
    await post(successBody(attempt.checkout));
    expect(await stockOf(T, variantId)).toBe(2);
  });

  // REAL LIFE: the shopper cancelled the prompt: the dress goes back on the shelf at once.
  test('3. a failed payment releases the hold and leaves stock alone', async () => {
    queryAnswer = 'failed';
    const { variantId, orderId, attempt } = await scene(2);
    await post(failedBody(attempt.checkout));
    expect((await holdsOf(T, orderId))[0].status).toBe('released');
    expect(await stockOf(T, variantId)).toBe(2);
    expect((await orderRow(T, orderId)).status).toBe('created');
  });

  // REAL LIFE: the shopper paid less than the price: nothing is sold, the order stays open.
  test('4. a wrong amount changes no stock', async () => {
    const { variantId, orderId, attempt } = await scene(2);
    await post(successBody(attempt.checkout, 100)); // KES 100, not 2,500
    expect(await stockOf(T, variantId)).toBe(2);
    expect((await orderRow(T, orderId)).status).toBe('created');
  });

  // REAL LIFE: a second phone is still waiting for its PIN; the first failed. Keep the dress.
  test('5. a failed payment keeps the hold while another payment is still pending', async () => {
    queryAnswer = 'failed';
    const { orderId, attempt } = await scene(2);
    await makeAttempt(T, orderId, { amountCents: 250000 }); // a second pending attempt
    await post(failedBody(attempt.checkout));
    expect((await holdsOf(T, orderId))[0].status).toBe('pending');
  });
});

describe('reconcile and stock', () => {
  // WHAT THIS IS: run reconcileAttempt the way a request does, under the shop lock.
  const reconcile = (attempt) => withLock(T, (db) => reconcileAttempt(db, {
    id: attempt.id, checkout_request_id: attempt.checkout,
  }));

  // REAL LIFE: the callback was lost, the shopper tapped "I've paid, check": same result as a callback.
  test('6. a payment found paid takes the stock', async () => {
    const { variantId, orderId, attempt } = await scene(2);
    expect(await reconcile(attempt)).toBe('paid');
    expect((await orderRow(T, orderId)).status).toBe('paid');
    expect(await stockOf(T, variantId)).toBe(1);
    expect((await holdsOf(T, orderId))[0].status).toBe('confirmed');
  });

  // REAL LIFE: the reconcile check can run twice (two taps): the dress is sold once.
  test('7. checking twice sells once', async () => {
    const { variantId, attempt } = await scene(3);
    await reconcile(attempt);
    await reconcile(attempt);
    expect(await stockOf(T, variantId)).toBe(2);
  });

  // REAL LIFE: Safaricom says it failed: the hold is released, as with a callback.
  test('8. a payment found failed releases the hold', async () => {
    queryAnswer = 'failed';
    const { variantId, orderId, attempt } = await scene(2);
    expect(await reconcile(attempt)).toBe('failed');
    expect((await holdsOf(T, orderId))[0].status).toBe('released');
    expect(await stockOf(T, variantId)).toBe(2);
  });

  // REAL LIFE: the item sold out before the late payment: the order is paid, flagged for a refund.
  test('9. a paid answer after the item is gone flags the order and does not fail', async () => {
    const { variantId, orderId, attempt } = await scene(0);
    expect(await reconcile(attempt)).toBe('paid');
    expect((await orderRow(T, orderId)).status).toBe('paid');
    expect((await orderRow(T, orderId)).stock_issue).toMatch(/STOCK SHORT/);
    expect(await stockOf(T, variantId)).toBe(0);
  });
});
