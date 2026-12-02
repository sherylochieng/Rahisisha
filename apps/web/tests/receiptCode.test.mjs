// =============================================================================
// FILE: apps/web/tests/receiptCode.test.mjs   (Week 30 Day 3, receipt page: the M-Pesa code)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/receiptCode.test.md  (its guide: how to read a failure)
//   apps/web/src/lib/receiptCode.js  (the file under test)
//   apps/web/src/hooks/useReceiptCode.js  (uses the phase words tested here)
//   apps/web/src/components/shop/ReceiptCodeBox.js  (draws the looks tested here)
//
// WHY THIS FILE EXISTS
//   Locks the receipt-code rules with plain `node --test` (no browser, no React).
//
// WHY IMPORTANT
//   If a rule here breaks, a shopper sees no proof of payment or a button that never goes away.
//
// DANGER
//   Imports must end in .js. Do not import React here.
//
// SYSTEM DESIGN (layer: web test)
//   node --test -> receiptCode.js (pure). In: texts and phase words. Out: booleans and strings. Nothing else is touched.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure core; the thin hook and component stay simple enough not to need a browser test.
//
// RULES
//   1. One behaviour per test. 2. Names read as sentences.
//
// HOW TO USE
//   cd apps/web && npm test
//
// REUSE IN FUTURE PROJECTS
//   Booking or fee app: copy this file, change the sample codes. First test to run: this file.
//
// WHEN SOMETHING GOES WRONG
//   See apps/web/docs/tests/receiptCode.test.md ("How to use this when a test fails").
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanReceipt, receiptView, RECEIPT_AUTO_TRY_SECONDS } from '../src/lib/receiptCode.js';

// REAL LIFE: the page must try once by itself at 20 seconds, no sooner (the callback needs a moment).
test('the page tries once by itself after 20 seconds', () => {
  assert.equal(RECEIPT_AUTO_TRY_SECONDS, 20);
});

// REAL LIFE: a normal M-Pesa code is shown as the shopper will screenshot it.
test('a real code is kept and written in capitals', () => {
  assert.equal(cleanReceipt('QGH7XYZ123'), 'QGH7XYZ123');
  assert.equal(cleanReceipt('  qgh7xyz123 '), 'QGH7XYZ123');
});

// REAL LIFE: odd text must never be shown as a payment code.
test('anything that is not a code is treated as no code', () => {
  for (const bad of [null, undefined, 42, '', '   ', 'ABC', 'has space1', 'no-dash-123', '<b>X1234567</b>', 'A'.repeat(21)]) {
    assert.equal(cleanReceipt(bad), '', String(bad));
  }
});

// REAL LIFE: with a code, the shopper always sees the code, whatever the phase was.
test('with a real code the look is always code', () => {
  for (const phase of ['idle', 'looking', 'gaveUp', undefined]) {
    assert.equal(receiptView('QGH7XYZ123', phase), 'code');
  }
});

// REAL LIFE: the quiet pill is the first thing a shopper sees when the code has not arrived.
test('no code and nothing asked yet shows the pill', () => {
  assert.equal(receiptView(null, 'idle'), 'pill');
  assert.equal(receiptView('', undefined), 'pill');
});

// REAL LIFE: after a tap, the shopper sees that we are looking.
test('while asking shows looking', () => {
  assert.equal(receiptView(null, 'looking'), 'looking');
});

// REAL LIFE: after a failed tap the shopper gets a calm line and NO button, so there is no loop.
test('after a tap that found nothing shows the sms line', () => {
  assert.equal(receiptView(null, 'gaveUp'), 'sms');
});

// REAL LIFE: a junk value from the server must not count as a code.
test('a junk value counts as no code', () => {
  assert.equal(receiptView('???', 'idle'), 'pill');
});
