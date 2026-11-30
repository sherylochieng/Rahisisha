**FILE: apps/api/scripts/fake-daraja.js**

## RELATED FILES

- [apps/api/scripts/fake-daraja.js](../../scripts/fake-daraja.js) (the code this guide explains)
- apps/api/docs/scripts/fake-daraja.md (its guide: how to run it, line by line)
- [apps/api/src/services/daraja.service.js](../../src/services/daraja.service.js) (the ONE caller: stkPush and queryStkStatus; it reads DARAJA_API_BASE to find us)
- [apps/api/src/controllers/mpesa.callback.controller.js](../../src/controllers/mpesa.callback.controller.js) (receives the callback this script posts, then asks us "paid?")
- [apps/api/src/controllers/payments.controller.js](../../src/controllers/payments.controller.js) (the pay route: starts the STK push, checks payments)
- [apps/api/scripts/seed-daraja-demo.js](../../scripts/seed-daraja-demo.js) (gives the demo shops their (fake or sandbox) Daraja settings)
- [apps/api/tests/daraja.service.test.js](../../tests/daraja.service.test.js) (proves DARAJA_API_BASE is ignored when NODE_ENV is production)
- [apps/web/src/components/shop/PaymentStatus.js](../../../web/src/components/shop/PaymentStatus.js) (the screen you will watch while this runs)

## WHY THIS FILE EXISTS

Safaricom's sandbox does not reliably send the payment reply (the "callback") to your computer, and it never rings a real
phone. So you cannot see a payment finish. This file is a PRETEND SAFARICOM that runs on your computer. It answers the same
three questions the real one answers (log in, send a prompt, "was it paid?") and, like the real one, posts the callback to
your API. Everything else, the real payment code, runs for real: stkPush, the callback, the double check, the wallet credit.

## WHY IMPORTANT

It lets you test, in the browser, every ending of a payment: paid, cancelled, and "no prompt ever arrived" (the screen that
used to spin for ever). No real money, no phone, no waiting for Safaricom.

## DANGER

1. LOCAL ONLY. It refuses to start when NODE_ENV is production, and it listens on 127.0.0.1 only (nobody else on the
   network can reach it). Never run it on Render.
2. To use it you put DARAJA_API_BASE=http://localhost:4010 in apps/api/.env. NEVER leave that line in a live environment.
   (As a second lock, the API now ignores DARAJA_API_BASE when NODE_ENV is production.)
3. It "pays" for ANY order, so it must never stand in front of a shop with real customers.
4. It prints no keys (it never sees them: the API sends them, we ignore them) and shows phone numbers with the middle hidden.

## WHAT IT SOLVES

Real life: you type 0700000002 at checkout. No prompt ever comes, exactly like a wrong number. After 20 seconds the screen
offers "Send to a different number". You type 0700000001 and 10 seconds later the order is paid and the receipt appears.

## SYSTEM DESIGN

Architecture: a tiny stand-in service (a "fake" at the system boundary). Layer: development tooling, outside the app.
Flow:  your API (daraja.service) --login/push/query--> THIS SCRIPT (127.0.0.1:4010)
       THIS SCRIPT --callback (after a delay)--> your API (/callbacks/mpesa/:shopId) --"paid?" query--> THIS SCRIPT
In: the same JSON Safaricom receives. Out: the same JSON Safaricom returns (ResponseCode, CheckoutRequestID, ResultCode).
Must never: touch your database, read your keys, or run in production.
Scaling: one process, in memory, forgets everything when stopped. Fine for testing by hand, not for load.
Where it sits in Rahisisha: next to seed-daraja-demo.js (which prepares the shops) as the second half of local payment testing.

## SYSTEM DESIGN PRINCIPLE

Fake the boundary, keep the core real (the production code path is the one under test); least privilege (loopback only,
no secrets); fail-safe default (refuses to run in production).

## RULES

1. The phone number you type chooses what happens (magic numbers below). Any other number behaves like 0700000001.
2. 254700000001 pays: after PAY_DELAY seconds the callback says "paid" and the query says "paid".
3. 254700000002 never answers: no callback; the query says "still processing" for 60 seconds, then "request timed out" (1037).
4. 254700000003 cancels: after PAY_DELAY seconds the callback and the query say "cancelled by user" (1032).
5. The "answered" flag is set BEFORE the callback is posted, so when your API asks "paid?" the answer is already ready.

## DECISIONS

Alternative: a switch in the real code that says "paid" (rejected: a payment shortcut inside production code is the most
dangerous kind of bug). Alternative: write "paid" straight into the database (rejected: skips the very code we want to test).
Chosen: fake only Safaricom; every line of your own code runs for real.

## WHERE USED

By hand, from a second terminal: node scripts/fake-daraja.js

## TRADEOFFS

Gain: every payment ending, offline, repeatable. Cost: it is OUR idea of Safaricom, so a surprise from the real Safaricom
(a late callback, a different error code) cannot show up here. Always do one final check against the real sandbox.

## HOW TO USE (worked example)

```js
1. apps/api/.env: add  DARAJA_API_BASE=http://localhost:4010   (and restart the API).
2. Terminal 2, in apps/api:  node scripts/fake-daraja.js
3. Checkout with 0700000001 (pays), 0700000002 (never answers) or 0700000003 (cancels).
4. When finished: remove the DARAJA_API_BASE line (or put # in front) and restart the API.
Optional settings (environment variables when you start it):
  FAKE_DARAJA_PORT=4010   FAKE_DARAJA_PAY_DELAY_SECONDS=10   FAKE_DARAJA_CALLBACK_ORIGIN=http://localhost:3000
  FAKE_DARAJA_PROMPT_LIFETIME_SECONDS=60  (how long a "never answers" prompt stays pending before it times out)
```

## REUSE IN FUTURE PROJECTS

Example 1, a school fees app on M-Pesa paybill: copy this file, keep the three routes, change the amounts and the magic
numbers. Example 2, a booking app with card payments: rename the routes to your provider's (create payment, get payment,
webhook) and keep the "answered flag first, then webhook" idea. Rahisisha specific: the Daraja paths and field names.
General: a loopback fake with magic inputs. Copy checklist: this file, a base-URL setting in your payment service that the
production build ignores, and one test that proves it is ignored. First test: start it and run curl on /oauth/v1/generate.

## WHEN SOMETHING GOES WRONG

Symptom: "M-Pesa login failed" in the API window. Cause: DARAJA_API_BASE not set or the API was not restarted; or this
script is not running. Symptom: the screen says paid never arrives. Cause: the callback could not reach your API; check
FAKE_DARAJA_CALLBACK_ORIGIN (must be the API address, http://localhost:3000) and look for "callback -> 200" here.
Symptom: "Refusing to run: NODE_ENV is production". Cause: correct, do not run it there.

## LINE BY LINE

```js
function guard() { if (process.env.NODE_ENV === 'production') throw new Error('Refusing to run: NODE_ENV is production'); }
```
The first lock. On a live server NODE_ENV is `production`, so the script refuses to start. Real life: a fire drill must never ring the real alarm. It runs once, just before the server starts.

```js
const PORT = Number(process.env.FAKE_DARAJA_PORT || 4010);
const PAY_DELAY_SECONDS = Number(process.env.FAKE_DARAJA_PAY_DELAY_SECONDS || 10);
const CALLBACK_ORIGIN = (process.env.FAKE_DARAJA_CALLBACK_ORIGIN || 'http://localhost:3000').replace(/\/+$/, '');
const PROMPT_LIFETIME_SECONDS = Number(process.env.FAKE_DARAJA_PROMPT_LIFETIME_SECONDS || 60);
```
The four settings, all optional. 4010 is the port the pretend Safaricom listens on. 10 seconds is how long a "paying" number takes to answer (enough to see the waiting screen). CALLBACK_ORIGIN is where your API listens (the trailing slash is removed so we never build `//callbacks`). 60 seconds is how long a "never answers" prompt stays pending before M-Pesa says "timed out". The last one is settable only so the automatic test does not wait a minute.

```js
const MODES = { '254700000002': 'never', '254700000003': 'cancel' };
const modeFor = (phone) => MODES[phone] || 'pay';
```
The magic numbers. Your API turns what you type (0700000002) into `254700000002` before sending, so we match on that form. Any other number pays, so a real number never gets stuck by accident.

```js
const attempts = new Map();
```
The notebook: for every prompt we "sent", what we promised (phone, amount, mode, receipt, whether we have answered). It lives in memory, so stopping the script forgets everything. A shop's real data is never touched.

```js
const mask = (phone) => String(phone || '').replace(/^(\d{4})\d+(\d{4})$/, '$1****$2');
```
Hides the middle of a phone number in what we print. 254700000001 becomes 2547****0001.

`json(res, status, body)` writes a JSON answer with the right headers. `readJson(req)` reads the request (at most 100 KB, so nobody can flood it) and parses it; a broken body becomes `{}` and is then refused by the checks below.

```js
const receipt = () => `SIM${crypto.randomBytes(5).toString('hex').toUpperCase().slice(0, 7)}`;
```
A receipt like `SIM3F9A1C2`: ten capital letters and digits, which passes the API's rule (6 to 20 letters and digits), and starting with SIM so you can tell a test receipt from a real one on the receipt page.

```js
async function sendCallback(entry, resultCode) {
  entry.answered = true;
  entry.resultCode = resultCode;
  ...
  const res = await fetch(`${CALLBACK_ORIGIN}${entry.callbackPath}`, { method: 'POST', ... });
```
This is Safaricom's "I'm telling you the result". The two flag lines come FIRST on purpose: your API, as soon as it receives the callback, asks "was it really paid?" (that double check is a safety rule of the real code). If our notebook did not already say "answered", we would reply "still processing" and your API would ignore the callback. The body has the exact shape the real callback has: `Body.stkCallback` with `CheckoutRequestID`, `ResultCode`, and for a success the `CallbackMetadata` items (Amount in shillings, MpesaReceiptNumber, TransactionDate, PhoneNumber). A cancel (1032) has no metadata. The result is printed as "API answered 200" so you can see the callback arrived. If your API is not reachable the error is printed and nothing crashes.

`handleLogin` answers Safaricom's "give me a token" with a fixed fake token. We never look at the keys the API sends.

```js
async function handlePush(req, res) {
  const b = await readJson(req);
  const phone = String(b.PhoneNumber || '');
  ...
  if (!/^254\d{9}$/.test(phone) || !Number.isFinite(amount) || amount < 1 || typeof b.CallBackURL !== 'string') return json(res, 400, {...});
```
"Send a prompt to this phone." Like the real one it refuses a phone that is not 254 plus nine digits, an amount below 1, or a missing callback address with a 400. Your API only sends good requests, so this is a safety net.

```js
callbackPath = new URL(b.CallBackURL).pathname;
```
Your shop's stored callback address ends in `/callbacks/mpesa/<shop id>`, and its host is your ngrok address. We keep only the PATH and send the callback to CALLBACK_ORIGIN instead, so the test works even if ngrok is off.

```js
const mode = modeFor(phone);
const entry = { checkoutRequestId: `ws_CO_FAKE_${id}`, ..., answered: false, resultCode: null };
attempts.set(entry.checkoutRequestId, entry);
if (mode === 'pay') setTimeout(() => sendCallback(entry, 0), PAY_DELAY_SECONDS * 1000);
if (mode === 'cancel') setTimeout(() => sendCallback(entry, 1032), PAY_DELAY_SECONDS * 1000);
```
Write the notebook line and plan the ending. The id starts with `ws_CO_FAKE_` and uses only letters, digits and underscores, which passes the API's id rule (`^[A-Za-z0-9_-]{1,100}$`). "pay" and "cancel" plan a callback after the delay; "never" plans nothing at all, which is exactly what a wrong number does. The answer to the API is the real shape: `ResponseCode: '0'` (prompt accepted, NOT paid yet), `CheckoutRequestID`, `MerchantRequestID`.

```js
async function handleQuery(req, res) {
  const entry = attempts.get(b.CheckoutRequestID);
  const processing = () => json(res, 500, { errorCode: '500.001.1001', errorMessage: 'The transaction is being processed' });
  if (!entry) return processing();
  ...
  if (entry.answered) resultCode = entry.resultCode;
  else if (entry.mode === 'never' && ageSeconds >= PROMPT_LIFETIME_SECONDS) resultCode = 1037;
  if (resultCode === null) return processing();
  return json(res, 200, { ResponseCode: '0', ..., ResultCode: String(resultCode), ... });
```
"What happened to this prompt?" This is what your API asks to double-check a payment, and what "I've paid, check my payment" and the automatic check use. While Safaricom does not know yet, the real one answers HTTP 500 "being processed"; the API reads that as "cannot confirm" and changes nothing, so we copy it. Once answered it gives ResultCode `'0'` (paid) or `'1032'` (cancelled). A "never" number answers `'1037'` (timed out) only after the prompt lifetime, which is the answer that lets the screen finally say "expired" and offer another number.

```js
guard();
http.createServer((req, res) => { ... }).listen(PORT, '127.0.0.1', () => { console.log(...) });
```
The server: it picks the handler by address (`/oauth/v1/generate`, `/mpesa/stkpush/v1/processrequest`, `/mpesa/stkpushquery/v1/query`), everything else is a 404. `'127.0.0.1'` means only this computer can reach it. The three printed lines remind you which numbers do what and which setting the API needs.

## WHEN SOMETHING GOES WRONG, RECAP

API window says "M-Pesa login failed": DARAJA_API_BASE is missing or the API was not restarted, or this script is not running. No payment ever arrives: check that the script printed "callback ... API answered 200"; if it says it could not reach, fix FAKE_DARAJA_CALLBACK_ORIGIN. The script exits with "Refusing to run": NODE_ENV is production, which is correct.

## IF YOU ONLY READ THIS PART

- It is a pretend Safaricom for your computer only. Your real payment code runs for real; only Safaricom's part is faked.
- Setup: `DARAJA_API_BASE=http://localhost:4010` in `apps/api/.env`, restart the API, then `node scripts/fake-daraja.js` in a second terminal.
- 0700000001 pays after 10 seconds, 0700000002 never answers (then times out after 60 seconds), 0700000003 cancels. Any other number pays.
- When you are finished, remove the `DARAJA_API_BASE` line. Production ignores it anyway, but do not rely on that alone.
