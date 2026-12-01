// =============================================================================
// FILE: apps/web/tests/paymentWait.test.mjs   (Week 30 Day 3, payment screen: a way out of "waiting")
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/paymentWait.test.md  (its guide: how to read a failure)
//   apps/web/src/lib/paymentWait.js  (the file under test)
//   apps/web/src/components/shop/PaymentStatus.js  (the screen that depends on these rules)
//
// WHY THIS FILE EXISTS
//   Locks the timing and wording rules of the payment waiting screen with plain `node --test` (no browser, no React).
//
// WHY IMPORTANT
//   If a rule here breaks, a real shopper either gets stuck on a spinner (no help button, no auto check) or is told the wrong
//   thing about a payment that may still be live.
//
// DANGER
//   These tests never touch the network or money. A pass here does NOT prove a payment worked; the API tests do that.
//
// WHAT IT SOLVES
//   Real life: the shopper at second 20 must see the "different number" box; at second 75 the screen must ask M-Pesa once.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure core; keep the React shell thin. Each test is one rule, named as a sentence.
//
// RULES
//   One rule per test. Imports end in .js. No clock mocking needed: the functions take seconds as input.
//
// HOW TO USE
//   cd apps/web && npm test        Expect: all tests pass (the paymentWait ones are listed with their sentences).
//
// WHEN SOMETHING GOES WRONG
//   Read the failing test name as a sentence, open src/lib/paymentWait.js, find the function it names, compare with the
//   expected value in the test. Fix the rule, or (if the rule was changed on purpose) change the test and the guide together.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROMPT_SECONDS,
  HELP_AFTER_SECONDS,
  AUTO_CHECK_AT_SECONDS,
  waitStage,
  secondsLeft,
  formatCountdown,
  shouldAutoCheck,
  describePayError,
  QUIET_CHECK_FIRST_SECONDS,
  QUIET_CHECK_EVERY_SECONDS,
  elapsedSeconds,
  quietCheckDue,
} from '../src/lib/paymentWait.js';

// REAL LIFE: if the numbers drift apart (auto check earlier than the prompt's life), we would ask M-Pesa while a prompt is still
// alive, and tell a shopper "expired" too soon.
test('the auto check comes after the prompt has died, and help comes before', () => {
  assert.ok(HELP_AFTER_SECONDS < PROMPT_SECONDS);
  assert.ok(AUTO_CHECK_AT_SECONDS > PROMPT_SECONDS);
});

// REAL LIFE: Amina's first 19 seconds are quiet patience; at 20 she is offered the other-number box; at 75 the request is dead.
test('waitStage: waiting, then help at 20 seconds, then expired at 75', () => {
  assert.equal(waitStage(0), 'waiting');
  assert.equal(waitStage(19), 'waiting');
  assert.equal(waitStage(20), 'help');
  assert.equal(waitStage(74), 'help');
  assert.equal(waitStage(75), 'expired');
  assert.equal(waitStage(500), 'expired');
});

// REAL LIFE: a bug that passes text or a negative clock must not crash the payment screen.
test('waitStage and secondsLeft survive odd input (text, NaN, negative, undefined)', () => {
  assert.equal(waitStage('abc'), 'waiting');
  assert.equal(waitStage(NaN), 'waiting');
  assert.equal(waitStage(-5), 'waiting');
  assert.equal(waitStage(undefined), 'waiting');
  assert.equal(secondsLeft(-5), PROMPT_SECONDS);
  assert.equal(secondsLeft(undefined), PROMPT_SECONDS);
});

// REAL LIFE: the "0:42" under the spinner must count down and stop at 0:00, never show negative time.
test('secondsLeft and formatCountdown count down and stop at zero', () => {
  assert.equal(secondsLeft(0), 60);
  assert.equal(secondsLeft(18), 42);
  assert.equal(secondsLeft(60), 0);
  assert.equal(secondsLeft(200), 0);
  assert.equal(formatCountdown(0), '1:00');
  assert.equal(formatCountdown(18), '0:42');
  assert.equal(formatCountdown(55), '0:05');
  assert.equal(formatCountdown(100), '0:00');
});

// REAL LIFE: asking Safaricom costs a call; we do it once per prompt, never in a loop.
test('shouldAutoCheck is true only at/after 75 seconds and only once', () => {
  assert.equal(shouldAutoCheck(74, false), false);
  assert.equal(shouldAutoCheck(75, false), true);
  assert.equal(shouldAutoCheck(120, false), true);
  assert.equal(shouldAutoCheck(75, true), false);
  assert.equal(shouldAutoCheck(300, true), false);
});

// REAL LIFE: the shopper whose first request is still alive must be told to wait or check, NOT shown a scary red error.
test('describePayError: payment_in_progress is information that says what to do', () => {
  const r = describePayError({ code: 'payment_in_progress', message: 'x' });
  assert.equal(r.kind, 'info');
  assert.match(r.text, /still active/);
  assert.match(r.text, /check my payment/);
});

// REAL LIFE: "too many attempts" must show the server's own sentence, which already says how many minutes to wait.
test('describePayError: too_many_attempts shows the server sentence as an error', () => {
  const msg = 'Too many payment tries for this number. Please wait about 4 minutes, or use a different number';
  const r = describePayError({ code: 'too_many_attempts', message: msg });
  assert.equal(r.kind, 'error');
  assert.equal(r.text, msg);
});

// REAL LIFE: a shopper who already paid is told so calmly, not shown an error.
test('describePayError: order_not_payable is information', () => {
  const r = describePayError({ code: 'order_not_payable', message: 'This order is already paid. No second payment is needed' });
  assert.equal(r.kind, 'info');
  assert.match(r.text, /already paid/);
});

// REAL LIFE: a new or odd error must still give a kind sentence, never a blank box or a crash.
test('describePayError: unknown codes use the message; no message gives a safe default', () => {
  assert.deepEqual(describePayError({ code: 'weird', message: 'Check your connection and try again' }), {
    kind: 'error',
    text: 'Check your connection and try again',
  });
  assert.equal(describePayError({}).kind, 'error');
  assert.match(describePayError(null).text, /try again/i);
  assert.match(describePayError(undefined).text, /try again/i);
});

// ── (Payment speed) quiet checks and the real clock ──

// REAL LIFE: the quiet checks must stay inside the server's one-check-per-5-seconds rule and start before the old 75-second check.
test('quiet check numbers: start early, stay at least 5 seconds apart, finish before the 75-second check', () => {
  assert.equal(QUIET_CHECK_FIRST_SECONDS, 15);
  assert.equal(QUIET_CHECK_EVERY_SECONDS, 10);
  assert.ok(QUIET_CHECK_EVERY_SECONDS >= 5);
  assert.ok(QUIET_CHECK_FIRST_SECONDS < AUTO_CHECK_AT_SECONDS);
});

// REAL LIFE: a laptop tab that slept for a minute must still know how long the shopper really waited.
test('elapsedSeconds: counts real seconds and is never negative or broken by odd input', () => {
  assert.equal(elapsedSeconds(1000, 61999), 60);
  assert.equal(elapsedSeconds(1000, 1000), 0);
  assert.equal(elapsedSeconds(5000, 1000), 0);
  assert.equal(elapsedSeconds('x', 1000), 0);
  assert.equal(elapsedSeconds(undefined, undefined), 0);
});

// REAL LIFE: no quiet check before 15 seconds, so a shopper who is still typing the PIN is not hurried.
test('quietCheckDue: nothing before the first moment, then yes', () => {
  assert.equal(quietCheckDue(0, null), false);
  assert.equal(quietCheckDue(14, null), false);
  assert.equal(quietCheckDue(15, null), true);
  assert.equal(quietCheckDue(15, undefined), true);
});

// REAL LIFE: after one quiet check we wait 10 seconds before the next, so Safaricom and our server are not hammered.
test('quietCheckDue: repeats only every 10 seconds', () => {
  assert.equal(quietCheckDue(16, 15), false);
  assert.equal(quietCheckDue(24, 15), false);
  assert.equal(quietCheckDue(25, 15), true);
  assert.equal(quietCheckDue(40, 25), true);
});

// REAL LIFE: at 75 seconds the older once-only check (which shows its message) takes over, so two checks never collide and
// the server never answers "too soon".
test('quietCheckDue: stops where the older automatic check begins', () => {
  assert.equal(quietCheckDue(74, 64), true);
  assert.equal(quietCheckDue(75, 65), false);
  assert.equal(quietCheckDue(200, null), false);
  assert.equal(quietCheckDue(NaN, null), false);
});
