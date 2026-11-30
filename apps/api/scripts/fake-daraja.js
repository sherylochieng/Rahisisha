// =============================================================================
// FILE: apps/api/scripts/fake-daraja.js   (Week 30 Day 3, payment screen: test the whole payment flow on your own computer)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/scripts/fake-daraja.md  (its guide: how to run it, line by line)
//   apps/api/src/services/daraja.service.js  (the ONE caller: stkPush and queryStkStatus; it reads DARAJA_API_BASE to find us)
//   apps/api/src/controllers/mpesa.callback.controller.js  (receives the callback this script posts, then asks us "paid?")
//   apps/api/src/controllers/payments.controller.js  (the pay route: starts the STK push, checks payments)
//   apps/api/scripts/seed-daraja-demo.js  (gives the demo shops their (fake or sandbox) Daraja settings)
//   apps/api/tests/daraja.service.test.js  (proves DARAJA_API_BASE is ignored when NODE_ENV is production)
//   apps/web/src/components/shop/PaymentStatus.js  (the screen you will watch while this runs)
//
// WHY THIS FILE EXISTS
//   Safaricom's sandbox does not reliably send the payment reply (the "callback") to your computer, and it never rings a real
//   phone. So you cannot see a payment finish. This file is a PRETEND SAFARICOM that runs on your computer. It answers the same
//   three questions the real one answers (log in, send a prompt, "was it paid?") and, like the real one, posts the callback to
//   your API. Everything else, the real payment code, runs for real: stkPush, the callback, the double check, the wallet credit.
//
// WHY IMPORTANT
//   It lets you test, in the browser, every ending of a payment: paid, cancelled, and "no prompt ever arrived" (the screen that
//   used to spin for ever). No real money, no phone, no waiting for Safaricom.
//
// DANGER
//   1. LOCAL ONLY. It refuses to start when NODE_ENV is production, and it listens on 127.0.0.1 only (nobody else on the
//      network can reach it). Never run it on Render.
//   2. To use it you put DARAJA_API_BASE=http://localhost:4010 in apps/api/.env. NEVER leave that line in a live environment.
//      (As a second lock, the API now ignores DARAJA_API_BASE when NODE_ENV is production.)
//   3. It "pays" for ANY order, so it must never stand in front of a shop with real customers.
//   4. It prints no keys (it never sees them: the API sends them, we ignore them) and shows phone numbers with the middle hidden.
//
// WHAT IT SOLVES
//   Real life: you type 0700000002 at checkout. No prompt ever comes, exactly like a wrong number. After 20 seconds the screen
//   offers "Send to a different number". You type 0700000001 and 10 seconds later the order is paid and the receipt appears.
//
// SYSTEM DESIGN
//   Architecture: a tiny stand-in service (a "fake" at the system boundary). Layer: development tooling, outside the app.
//   Flow:  your API (daraja.service) --login/push/query--> THIS SCRIPT (127.0.0.1:4010)
//          THIS SCRIPT --callback (after a delay)--> your API (/callbacks/mpesa/:shopId) --"paid?" query--> THIS SCRIPT
//   In: the same JSON Safaricom receives. Out: the same JSON Safaricom returns (ResponseCode, CheckoutRequestID, ResultCode).
//   Must never: touch your database, read your keys, or run in production.
//   Scaling: one process, in memory, forgets everything when stopped. Fine for testing by hand, not for load.
//   Where it sits in Rahisisha: next to seed-daraja-demo.js (which prepares the shops) as the second half of local payment testing.
//
// SYSTEM DESIGN PRINCIPLE
//   Fake the boundary, keep the core real (the production code path is the one under test); least privilege (loopback only,
//   no secrets); fail-safe default (refuses to run in production).
//
// RULES
//   1. The phone number you type chooses what happens (magic numbers below). Any other number behaves like 0700000001.
//   2. 254700000001 pays: after PAY_DELAY seconds the callback says "paid" and the query says "paid".
//   3. 254700000002 never answers: no callback; the query says "still processing" for 60 seconds, then "request timed out" (1037).
//   4. 254700000003 cancels: after PAY_DELAY seconds the callback and the query say "cancelled by user" (1032).
//   5. The "answered" flag is set BEFORE the callback is posted, so when your API asks "paid?" the answer is already ready.
//
// DECISIONS
//   Alternative: a switch in the real code that says "paid" (rejected: a payment shortcut inside production code is the most
//   dangerous kind of bug). Alternative: write "paid" straight into the database (rejected: skips the very code we want to test).
//   Chosen: fake only Safaricom; every line of your own code runs for real.
//
// WHERE USED
//   By hand, from a second terminal: node scripts/fake-daraja.js
//
// TRADEOFFS
//   Gain: every payment ending, offline, repeatable. Cost: it is OUR idea of Safaricom, so a surprise from the real Safaricom
//   (a late callback, a different error code) cannot show up here. Always do one final check against the real sandbox.
//
// HOW TO USE
//   1. apps/api/.env: add  DARAJA_API_BASE=http://localhost:4010   (and restart the API).
//   2. Terminal 2, in apps/api:  node scripts/fake-daraja.js
//   3. Checkout with 0700000001 (pays), 0700000002 (never answers) or 0700000003 (cancels).
//   4. When finished: remove the DARAJA_API_BASE line (or put # in front) and restart the API.
//   Optional settings (environment variables when you start it):
//     FAKE_DARAJA_PORT=4010   FAKE_DARAJA_PAY_DELAY_SECONDS=10   FAKE_DARAJA_CALLBACK_ORIGIN=http://localhost:3000
//     FAKE_DARAJA_PROMPT_LIFETIME_SECONDS=60  (how long a "never answers" prompt stays pending before it times out)
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a school fees app on M-Pesa paybill: copy this file, keep the three routes, change the amounts and the magic
//   numbers. Example 2, a booking app with card payments: rename the routes to your provider's (create payment, get payment,
//   webhook) and keep the "answered flag first, then webhook" idea. Rahisisha specific: the Daraja paths and field names.
//   General: a loopback fake with magic inputs. Copy checklist: this file, a base-URL setting in your payment service that the
//   production build ignores, and one test that proves it is ignored. First test: start it and run curl on /oauth/v1/generate.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: "M-Pesa login failed" in the API window. Cause: DARAJA_API_BASE not set or the API was not restarted; or this
//   script is not running. Symptom: the screen says paid never arrives. Cause: the callback could not reach your API; check
//   FAKE_DARAJA_CALLBACK_ORIGIN (must be the API address, http://localhost:3000) and look for "callback -> 200" here.
//   Symptom: "Refusing to run: NODE_ENV is production". Cause: correct, do not run it there.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   guard: refuse to run in production. MODES: which phone number does what. attempts: a notebook of the prompts we "sent".
//   handlers: login, push (writes a notebook line and plans the ending), query (reads the notebook). sendCallback: posts the
//   result to your API the way Safaricom does. The server at the bottom picks the handler by address.
// =============================================================================

import http from 'node:http';
import crypto from 'node:crypto';

// guard(): refuse to start in production. Real life: a fire drill must never ring the real alarm.
function guard() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run: NODE_ENV is production');
  }
}

// Settings (all optional). Port 4010 is unlikely to clash with the API (3000) or the website (3001).
const PORT = Number(process.env.FAKE_DARAJA_PORT || 4010);
const PAY_DELAY_SECONDS = Number(process.env.FAKE_DARAJA_PAY_DELAY_SECONDS || 10);
const CALLBACK_ORIGIN = (process.env.FAKE_DARAJA_CALLBACK_ORIGIN || 'http://localhost:3000').replace(/\/+$/, '');
// How long a real prompt lives before Safaricom says "timed out" (code 1037). Matches PROMPT_SECONDS in the website.
// (Settable only so the automatic test does not have to wait a whole minute.)
const PROMPT_LIFETIME_SECONDS = Number(process.env.FAKE_DARAJA_PROMPT_LIFETIME_SECONDS || 60);

// MODES: the phone number decides the ending. Numbers are the normalised form the API sends (254 plus nine digits).
// Real life: a test card number that always declines.
const MODES = {
  '254700000002': 'never',    // no prompt ever arrives (wrong number, phone off)
  '254700000003': 'cancel',   // the customer presses cancel
};
const modeFor = (phone) => MODES[phone] || 'pay';   // everything else pays

// attempts: our notebook. checkoutRequestId -> what we promised. Lives in memory only.
const attempts = new Map();

// mask(phone): '254700000001' -> '2547****0001'. We never print a full number.
const mask = (phone) => String(phone || '').replace(/^(\d{4})\d+(\d{4})$/, '$1****$2');

// json(res, status, body): write a JSON answer.
function json(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text) });
  res.end(text);
}

// readJson(req): read the request body (max 100 KB) and parse it; a bad body becomes {}.
function readJson(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) req.destroy();
    });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); } catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

// receipt(): a believable M-Pesa receipt, 10 capital letters and digits starting with SIM so you can spot test receipts.
const receipt = () => `SIM${crypto.randomBytes(5).toString('hex').toUpperCase().slice(0, 7)}`;

// sendCallback(entry, resultCode): post the result to your API, the way Safaricom does.
// Why the "answered" flag is set first: your API, on receiving the callback, immediately asks us "was it paid?". The answer
// must already be ready, or the API would see "still processing" and ignore the callback.
async function sendCallback(entry, resultCode) {
  entry.answered = true;
  entry.resultCode = resultCode;
  const body = {
    Body: {
      stkCallback: {
        MerchantRequestID: entry.merchantRequestId,
        CheckoutRequestID: entry.checkoutRequestId,
        ResultCode: resultCode,
        ResultDesc: resultCode === 0 ? 'The service request is processed successfully.' : 'Request cancelled by user',
        ...(resultCode === 0
          ? {
              CallbackMetadata: {
                Item: [
                  { Name: 'Amount', Value: entry.amount },
                  { Name: 'MpesaReceiptNumber', Value: entry.receipt },
                  { Name: 'TransactionDate', Value: 20261130120000 },
                  { Name: 'PhoneNumber', Value: Number(entry.phone) },
                ],
              },
            }
          : {}),
      },
    },
  };
  try {
    const res = await fetch(`${CALLBACK_ORIGIN}${entry.callbackPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    console.log(`[fake-daraja] callback ${resultCode === 0 ? 'paid' : 'cancelled'} -> API answered ${res.status}`);
  } catch (err) {
    console.log(`[fake-daraja] callback could not reach ${CALLBACK_ORIGIN}: ${err.message}`);
  }
}

// handleLogin: Safaricom's "give me a token". We accept anything.
function handleLogin(res) {
  json(res, 200, { access_token: 'FAKE-DARAJA-TOKEN', expires_in: '3599' });
}

// handlePush: Safaricom's "send a prompt to this phone". We write it in the notebook and plan the ending.
async function handlePush(req, res) {
  const b = await readJson(req);
  const phone = String(b.PhoneNumber || '');
  const amount = Number(b.Amount);
  // Real Safaricom refuses a bad request with 400; the API only sends good ones, so this is a safety net.
  if (!/^254\d{9}$/.test(phone) || !Number.isFinite(amount) || amount < 1 || typeof b.CallBackURL !== 'string') {
    return json(res, 400, { errorCode: '400.002.02', errorMessage: 'Bad Request - Invalid PhoneNumber or Amount' });
  }

  // Only the PATH of the callback URL is used; the host is replaced by CALLBACK_ORIGIN so you do not need the tunnel.
  let callbackPath;
  try { callbackPath = new URL(b.CallBackURL).pathname; } catch { return json(res, 400, { errorMessage: 'Bad CallBackURL' }); }

  const mode = modeFor(phone);
  const id = crypto.randomBytes(6).toString('hex');
  const entry = {
    checkoutRequestId: `ws_CO_FAKE_${id}`,
    merchantRequestId: `fake-mr-${id}`,
    phone, amount, mode, callbackPath,
    createdAt: Date.now(),
    receipt: receipt(),
    answered: false,
    resultCode: null,
  };
  attempts.set(entry.checkoutRequestId, entry);

  // Plan the ending.
  if (mode === 'pay') setTimeout(() => sendCallback(entry, 0), PAY_DELAY_SECONDS * 1000);
  if (mode === 'cancel') setTimeout(() => sendCallback(entry, 1032), PAY_DELAY_SECONDS * 1000);
  const plan = {
    pay: `will PAY in ${PAY_DELAY_SECONDS}s`,
    cancel: `will be CANCELLED in ${PAY_DELAY_SECONDS}s`,
    never: `will NEVER answer (times out after ${PROMPT_LIFETIME_SECONDS}s)`,
  }[mode];
  console.log(`[fake-daraja] prompt to ${mask(phone)} for KES ${amount}: ${plan}`);

  return json(res, 200, {
    MerchantRequestID: entry.merchantRequestId,
    CheckoutRequestID: entry.checkoutRequestId,
    ResponseCode: '0',
    ResponseDescription: 'Success. Request accepted for processing',
    CustomerMessage: 'Success. Request accepted for processing',
  });
}

// handleQuery: Safaricom's "what happened to this prompt?". Reads the notebook.
async function handleQuery(req, res) {
  const b = await readJson(req);
  const entry = attempts.get(b.CheckoutRequestID);
  // Real Safaricom answers HTTP 500 "being processed" while it does not know the result yet. The API treats that as "cannot
  // confirm yet" and changes nothing, which is exactly the behaviour we want to exercise.
  const processing = () => json(res, 500, {
    requestId: 'fake', errorCode: '500.001.1001', errorMessage: 'The transaction is being processed',
  });
  if (!entry) return processing();

  const ageSeconds = (Date.now() - entry.createdAt) / 1000;
  let resultCode = null;
  if (entry.answered) resultCode = entry.resultCode;                                  // pay / cancel, after the callback
  else if (entry.mode === 'never' && ageSeconds >= PROMPT_LIFETIME_SECONDS) resultCode = 1037;  // the prompt timed out
  if (resultCode === null) return processing();

  return json(res, 200, {
    ResponseCode: '0',
    ResponseDescription: 'The service request has been accepted successfully',
    MerchantRequestID: entry.merchantRequestId,
    CheckoutRequestID: entry.checkoutRequestId,
    ResultCode: String(resultCode),
    ResultDesc: resultCode === 0 ? 'The service request is processed successfully.'
      : resultCode === 1037 ? 'DS timeout user cannot be reached' : 'Request cancelled by user',
  });
}

guard();

// The server: pick the handler by address. Listens on 127.0.0.1 only, so nobody else on the network can use it.
http.createServer((req, res) => {
  const path = (req.url || '').split('?')[0];
  if (path === '/oauth/v1/generate') return handleLogin(res);
  if (path === '/mpesa/stkpush/v1/processrequest' && req.method === 'POST') return handlePush(req, res);
  if (path === '/mpesa/stkpushquery/v1/query' && req.method === 'POST') return handleQuery(req, res);
  return json(res, 404, { errorMessage: 'Not found' });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`[fake-daraja] pretend Safaricom is listening on http://localhost:${PORT}`);
  console.log('[fake-daraja] 0700000001 pays | 0700000002 never answers | 0700000003 cancels | any other number pays');
  console.log(`[fake-daraja] callbacks go to ${CALLBACK_ORIGIN}. Remember: DARAJA_API_BASE=http://localhost:${PORT} in apps/api/.env`);
});
