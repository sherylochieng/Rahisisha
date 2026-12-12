**FILE: apps/api/tests/fakeDaraja.test.js**

## RELATED FILES

- [apps/api/tests/fakeDaraja.test.js](../../tests/fakeDaraja.test.js) (the code this guide explains)
- apps/api/docs/tests/fakeDaraja.test.md (its guide: how to read a failure)
- [apps/api/scripts/fake-daraja.js](../../scripts/fake-daraja.js) (the pretend Safaricom under test; started here as a real child process)
- [apps/api/src/services/daraja.service.js](../../src/services/daraja.service.js) (the real caller whose request shapes the fake copies)
- [apps/api/src/controllers/mpesa.callback.controller.js](../../src/controllers/mpesa.callback.controller.js) (the receiver of the callback shape checked here)

## WHY THIS FILE EXISTS

Proves the pretend Safaricom behaves like the real one in the three ways the payment screen needs: it pays, it cancels and it
never answers. If it drifted, you would be testing the screen against a lie.

## WHY IMPORTANT

The pretend Safaricom is only useful if its answers match what the real payment code expects (ResponseCode '0', a
CheckoutRequestID, ResultCode '0'/'1032'/'1037', HTTP 500 for "still processing"). These tests pin those shapes.

## DANGER

Needs no database and never calls Safaricom. It starts a child process on a random local port and stops it at the end.
If a test hangs, a stray `node scripts/fake-daraja.js` may be left running; close it in Task Manager.

## WHAT IT SOLVES

Real life: a shopper on the payment screen must see "paid" after the callback and "timed out" only when the prompt really
died. These tests make sure the pretend one says exactly that.

## SYSTEM DESIGN PRINCIPLE

Contract test of a fake against the shapes the real consumer relies on; the process boundary is real (child process + HTTP).

## RULES

1. The fake refuses to start in production. 2. Login gives a token. 3. A "pay" number: still processing, then a success
callback with amount and receipt, then the query says ResultCode 0. 4. A "cancel" number: callback and query say 1032.
5. A "never" number: no callback; the query says processing, then 1037 once the prompt lifetime has passed.
6. A bad phone is a 400.

## HOW TO USE (worked example)

```js
cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/fakeDaraja.test.js --runInBand --forceExit
```

## WHEN SOMETHING GOES WRONG

Read the test name as a sentence. "never answers" failing = a timing rule changed in scripts/fake-daraja.js; "callback"
failing = the callback body shape changed (compare with parseCallback in mpesa.callback.controller.js).

## LINE BY LINE

| Test (read it as a sentence) | Who is hurt if it fails | What to look at |
|---|---|---|
| 1. it refuses to start when NODE_ENV is production | A live shop could be "paid" by a pretend Safaricom | `guard()` in `scripts/fake-daraja.js` |
| 2. the login route gives a token | Your payment code stops at "M-Pesa login failed" while testing | `handleLogin` |
| 3. a bad phone number is refused with 400 | A bad number silently creates a prompt | the check at the top of `handlePush` |
| 4. a paying number: still processing, then a success callback, then the query says paid | You cannot test the happy ending: the shop is never credited | `handlePush` (plan), `sendCallback`, `handleQuery`; also the shape in `parseCallback` of `mpesa.callback.controller.js` |
| 5. a cancelling number: a 1032 callback and the query says cancelled | You cannot test "the shopper cancelled" | the `cancel` branch in `handlePush` and `handleQuery` |
| 6. a never-answering number: no callback, processing, then 1037 after the lifetime | You cannot test the screen that used to spin for ever | `modeFor`, `PROMPT_LIFETIME_SECONDS`, the `never` branch in `handleQuery` |

**How to use this when a test fails:** read the test name as a sentence, find its row, see who is affected, then open the function in the last column. These tests only protect your own testing tool, so nothing live breaks if one fails, but a wrong pretend Safaricom makes every later browser test misleading, so fix it first. If a test hangs, a stray `node scripts/fake-daraja.js` may still be running; close it in Task Manager.

**Also covered here:** two tests in `daraja.service.test.js` (22 and 23) prove that `DARAJA_API_BASE` works outside production and is IGNORED in production.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

- Six tests start the real script as a child process on a random port and talk to it over HTTP, with a small receiver standing in for your API.
- They pin the answers the real payment code relies on: ResponseCode '0', a CheckoutRequestID, ResultCode '0' / '1032' / '1037', HTTP 500 for "still processing".
- They need no database and never reach Safaricom.

---

## UPDATE (Week 31 Day 5): the random port can no longer be a "bad port"

The test starts the pretend Safaricom on a random port. fetch() refuses a short list of ports on purpose, and 4190 is on it. The old range 4100 to 4899 hit 4190 about 1 run in 800, and CI failed with "fetch failed ... bad port". The range is now 4200 to 4899, which has no bad port. If you see "bad port" again, check the port range in beforeAll.
