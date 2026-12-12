// =============================================================================
// FILE: apps/api/tests/fakeDaraja.test.js   (Week 30 Day 3, payment screen: test the whole payment flow on your own computer)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/fakeDaraja.test.md  (its guide: how to read a failure)
//   apps/api/scripts/fake-daraja.js  (the pretend Safaricom under test; started here as a real child process)
//   apps/api/src/services/daraja.service.js  (the real caller whose request shapes the fake copies)
//   apps/api/src/controllers/mpesa.callback.controller.js  (the receiver of the callback shape checked here)
//
// WHY THIS FILE EXISTS
//   Proves the pretend Safaricom behaves like the real one in the three ways the payment screen needs: it pays, it cancels and it
//   never answers. If it drifted, you would be testing the screen against a lie.
//
// WHY IMPORTANT
//   The pretend Safaricom is only useful if its answers match what the real payment code expects (ResponseCode '0', a
//   CheckoutRequestID, ResultCode '0'/'1032'/'1037', HTTP 500 for "still processing"). These tests pin those shapes.
//
// DANGER
//   Needs no database and never calls Safaricom. It starts a child process on a random local port and stops it at the end.
//   If a test hangs, a stray `node scripts/fake-daraja.js` may be left running; close it in Task Manager.
//
// WHAT IT SOLVES
//   Real life: a shopper on the payment screen must see "paid" after the callback and "timed out" only when the prompt really
//   died. These tests make sure the pretend one says exactly that.
//
// SYSTEM DESIGN PRINCIPLE
//   Contract test of a fake against the shapes the real consumer relies on; the process boundary is real (child process + HTTP).
//
// RULES
//   1. The fake refuses to start in production. 2. Login gives a token. 3. A "pay" number: still processing, then a success
//   callback with amount and receipt, then the query says ResultCode 0. 4. A "cancel" number: callback and query say 1032.
//   5. A "never" number: no callback; the query says processing, then 1037 once the prompt lifetime has passed.
//   6. A bad phone is a 400.
//
// HOW TO USE
//   cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/fakeDaraja.test.js --runInBand --forceExit
//
// WHEN SOMETHING GOES WRONG
//   Read the test name as a sentence. "never answers" failing = a timing rule changed in scripts/fake-daraja.js; "callback"
//   failing = the callback body shape changed (compare with parseCallback in mpesa.callback.controller.js).
// =============================================================================

import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(here, '..', 'scripts', 'fake-daraja.js');

let child;            // the running pretend Safaricom
let receiver;         // a tiny server that plays "your API" and records the callbacks it gets
let base;             // http://127.0.0.1:<port> of the pretend Safaricom
const callbacks = []; // every callback posted to our receiver: { url, body }

// WHAT THIS IS: waits for the child to print its "listening" line. REAL LIFE: wait for the shop to open before knocking.
function waitListening(proc) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('fake-daraja did not start')), 5000);
    proc.stdout.on('data', (d) => {
      if (String(d).includes('listening')) { clearTimeout(timer); resolve(); }
    });
    proc.on('exit', (code) => { clearTimeout(timer); reject(new Error(`fake-daraja exited early (${code})`)); });
  });
}

// WHAT THIS IS: POST JSON to the fake and return { status, body }. REAL LIFE: the API's call to Safaricom.
async function post(route, body) {
  const res = await fetch(`${base}${route}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

// WHAT THIS IS: ask the fake to send a prompt for a phone; returns its CheckoutRequestID.
async function push(phone, amount = 370) {
  const r = await post('/mpesa/stkpush/v1/processrequest', {
    PhoneNumber: phone, Amount: amount, CallBackURL: 'https://example.ngrok-free.dev/callbacks/mpesa/shop-1',
  });
  expect(r.status).toBe(200);
  expect(r.body.ResponseCode).toBe('0');
  return r.body.CheckoutRequestID;
}

const query = (id) => post('/mpesa/stkpushquery/v1/query', { CheckoutRequestID: id });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

beforeAll(async () => {
  // "Your API": records callbacks.
  receiver = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => { callbacks.push({ url: req.url, body: JSON.parse(raw) }); res.writeHead(200); res.end('{}'); });
  });
  await new Promise((r) => receiver.listen(0, '127.0.0.1', r));
  const receiverPort = receiver.address().port;

  // (Week 31 Day 5) Start at 4200, not 4100. fetch() refuses a short list of "bad ports" on purpose, and 4190 is one
  // of them. A port between 4100 and 4899 landed on 4190 about 1 run in 800 and failed with "fetch failed ... bad port".
  // Real life: a lottery ticket where one number in 800 always loses. 4200 to 4899 holds no bad port.
  const port = 4200 + Math.floor(Math.random() * 700);
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [SCRIPT], {
    env: {
      ...process.env, NODE_ENV: 'test', FAKE_DARAJA_PORT: String(port),
      FAKE_DARAJA_PAY_DELAY_SECONDS: '1', FAKE_DARAJA_PROMPT_LIFETIME_SECONDS: '2',
      FAKE_DARAJA_CALLBACK_ORIGIN: `http://127.0.0.1:${receiverPort}`,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await waitListening(child);
}, 15000);

afterAll(async () => {
  if (child) child.kill();
  if (receiver) await new Promise((r) => receiver.close(r));
});

describe('fake-daraja (the pretend Safaricom)', () => {
  // REAL LIFE: the pretend Safaricom running on Render would "pay" for any order: the worst possible mistake.
  test('1. it refuses to start when NODE_ENV is production', async () => {
    const p = spawn(process.execPath, [SCRIPT], {
      env: { ...process.env, NODE_ENV: 'production', FAKE_DARAJA_PORT: '4999' }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    const [code] = await once(p, 'exit');
    expect(code).not.toBe(0);
    expect(err).toMatch(/Refusing to run: NODE_ENV is production/);
  });

  // REAL LIFE: without a token the real payment code stops at "M-Pesa login failed".
  test('2. the login route gives a token', async () => {
    const res = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`);
    expect(res.status).toBe(200);
    expect((await res.json()).access_token).toEqual(expect.any(String));
  });

  // REAL LIFE: a bad number must never create a prompt.
  test('3. a bad phone number is refused with 400', async () => {
    const r = await post('/mpesa/stkpush/v1/processrequest', {
      PhoneNumber: '12345', Amount: 10, CallBackURL: 'https://x.example/callbacks/mpesa/s',
    });
    expect(r.status).toBe(400);
  });

  // REAL LIFE: the happy ending. The shopper presses their PIN; the shop is credited once, with a receipt.
  test('4. a paying number: still processing, then a success callback, then the query says paid', async () => {
    const id = await push('254700000001', 370);
    const before = await query(id);
    expect(before.status).toBe(500);                       // "being processed", like the real one
    await sleep(1600);                                     // delay is 1 second
    const cb = callbacks.find((c) => c.body.Body.stkCallback.CheckoutRequestID === id);
    expect(cb).toBeTruthy();
    expect(cb.url).toBe('/callbacks/mpesa/shop-1');        // path kept, host replaced by our receiver
    const s = cb.body.Body.stkCallback;
    expect(s.ResultCode).toBe(0);
    const items = Object.fromEntries(s.CallbackMetadata.Item.map((i) => [i.Name, i.Value]));
    expect(items.Amount).toBe(370);
    expect(items.MpesaReceiptNumber).toMatch(/^[A-Za-z0-9]{6,20}$/);
    const after = await query(id);
    expect(after.status).toBe(200);
    expect(after.body.ResultCode).toBe('0');
    expect(after.body.CheckoutRequestID).toBe(id);
  });

  // REAL LIFE: the shopper presses Cancel on their phone: no money, the screen offers "Try again".
  test('5. a cancelling number: a 1032 callback and the query says cancelled', async () => {
    const id = await push('254700000003');
    await sleep(1600);
    const cb = callbacks.find((c) => c.body.Body.stkCallback.CheckoutRequestID === id);
    expect(cb.body.Body.stkCallback.ResultCode).toBe(1032);
    const after = await query(id);
    expect(after.body.ResultCode).toBe('1032');
  });

  // REAL LIFE: the wrong number. No prompt, no callback. The screen used to spin for ever; now it offers another number,
  // and after the prompt's lifetime M-Pesa itself answers "timed out" (1037).
  test('6. a never-answering number: no callback, processing, then 1037 after the lifetime', async () => {
    const id = await push('254700000002');
    await sleep(1500);
    expect(callbacks.find((c) => c.body.Body.stkCallback.CheckoutRequestID === id)).toBeUndefined();
    expect((await query(id)).status).toBe(500);
    await sleep(1000);                                     // now older than 2 seconds
    const after = await query(id);
    expect(after.status).toBe(200);
    expect(after.body.ResultCode).toBe('1037');
  });
});
