// =============================================================================
// FILE: apps/web/tests/paymentCheckAnswer.test.mjs   (Week 30 Day 3, stuck payments: the kind answer to "check my payment")
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/paymentCheckAnswer.test.md  (its guide: how to read a failure)
//   apps/web/src/lib/paymentCheckAnswer.js  (the file under test)
//   apps/web/src/lib/myOrders.js  (classifyOrderStatus, which decides paid / failed / waiting)
//   apps/web/src/hooks/useMyOrders.js  (the hook that depends on answerData)
//
// WHY THIS FILE EXISTS
//   Locks the answers of the "Check my payment" button with plain `node --test`, and the unwrap step that a real bug skipped.
//
// WHY IMPORTANT
//   A wrong answer misleads a shopper about money, or leaves an order card stuck on Waiting for ever.
//
// DANGER: imports must end in .js. No React here.
//
// SYSTEM DESIGN (layer: web test): node --test -> paymentCheckAnswer.js (pure) -> myOrders.js (pure). Nothing else is touched.
// SYSTEM DESIGN PRINCIPLE: test the pure core; the card and hook stay thin.
// RULES: one behaviour per test; names read as sentences.
// HOW TO USE: cd apps/web && npm test
// REUSE IN FUTURE PROJECTS: copy for a booking or fee app, change the words. First test to run: this file.
// WHEN SOMETHING GOES WRONG: see apps/web/docs/tests/paymentCheckAnswer.test.md
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerData, describeCheck } from '../src/lib/paymentCheckAnswer.js';

const ok = (data) => ({ ok: true, data });
const refuse = (code) => ({ ok: false, error: { code, message: 'x' } });

// REAL LIFE: this is the exact bug: the orders page used the envelope as if it were the data, so every card read "waiting".
test('answerData opens the envelope and gives the data', () => {
  assert.deepEqual(answerData(ok({ orderStatus: 'paid' })), { orderStatus: 'paid' });
});

// REAL LIFE: a refusal or an empty reply has no data; it must not be treated as an order.
test('answerData gives null for a refusal, an empty reply or junk', () => {
  for (const bad of [null, undefined, {}, refuse('too_soon'), { ok: true, data: null }, { ok: true, data: 'x' }]) {
    assert.equal(answerData(bad), null);
  }
});

// REAL LIFE: M-Pesa confirmed: the card must turn Paid.
test('a paid payment answers paid', () => {
  assert.equal(describeCheck(ok({ orderStatus: 'paid', payment: { status: 'paid' } })).kind, 'paid');
});

// REAL LIFE: the server says paid through the order status alone (packed): still paid.
test('a packed order also answers paid', () => {
  assert.equal(describeCheck(ok({ orderStatus: 'packed', payment: { status: 'pending' } })).kind, 'paid');
});

// REAL LIFE: M-Pesa says nothing was paid: the shopper may pay again.
test('a failed payment says it did not go through and that she can pay again', () => {
  const a = describeCheck(ok({ orderStatus: 'created', payment: { status: 'failed' } }));
  assert.equal(a.kind, 'failed');
  assert.match(a.text, /pay again/i);
});

// REAL LIFE: still processing. She must be told her payment is safe and NOT to pay again.
test('not confirmed yet says the payment is safe and never tells her to pay again', () => {
  const a = describeCheck(ok({ orderStatus: 'created', payment: { status: 'pending' } }));
  assert.equal(a.kind, 'notYet');
  assert.match(a.text, /payment is safe/i);
  assert.doesNotMatch(a.text, /pay again/i);
});

// REAL LIFE: the shop cancelled the order.
test('a cancelled order answers gone', () => {
  assert.equal(describeCheck(ok({ orderStatus: 'cancelled', payment: { status: 'pending' } })).kind, 'gone');
});

// REAL LIFE: she tapped twice quickly; the server allows one check per 5 seconds.
test('too_soon says to wait a few seconds', () => {
  const a = describeCheck(refuse('too_soon'));
  assert.equal(a.kind, 'tooSoon');
  assert.match(a.text, /few seconds/i);
});

// REAL LIFE: an old order id on the phone.
test('not_found answers gone', () => {
  assert.equal(describeCheck(refuse('not_found')).kind, 'gone');
});

// REAL LIFE: no internet, timeout or any other refusal: one kind sentence, never a raw error.
test('anything else is offline with a kind sentence', () => {
  for (const bad of [refuse('network'), refuse('server_error'), null, undefined, {}]) {
    const a = describeCheck(bad);
    assert.equal(a.kind, 'offline');
    assert.match(a.text, /try again/i);
  }
});
