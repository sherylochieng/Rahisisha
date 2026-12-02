// =============================================================================
// FILE: apps/web/tests/unconfirmedPayment.test.mjs   (Week 30 Day 3, stuck payments: when "waiting" becomes "could not confirm")
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/unconfirmedPayment.test.md  (its guide: how to read a failure)
//   apps/web/src/lib/unconfirmedPayment.js  (the file under test)
//   apps/web/src/components/market/MyOrdersView.js  (uses the rule)
//
// WHY THIS FILE EXISTS: locks the 5-minute rule with plain `node --test` (no browser, no React).
// WHY IMPORTANT: too early scares shoppers with a normal slow payment; never or too late leaves them stranded.
// DANGER: imports must end in .js. No React here.
// SYSTEM DESIGN (layer: web test): node --test -> unconfirmedPayment.js (pure). Nothing else is touched.
// SYSTEM DESIGN PRINCIPLE: test the pure core; the card stays thin.
// RULES: one behaviour per test; names read as sentences.
// HOW TO USE: cd apps/web && npm test
// REUSE IN FUTURE PROJECTS: copy for a booking or fee app; change the minutes. First test to run: this file.
// WHEN SOMETHING GOES WRONG: see apps/web/docs/tests/unconfirmedPayment.test.md
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { isUnconfirmed, UNCONFIRMED_AFTER_MINUTES } from '../src/lib/unconfirmedPayment.js';

const start = '2026-12-02T08:55:00Z';
const after = (min) => new Date(Date.parse(start) + min * 60 * 1000);

// REAL LIFE: the number is the promise we made to the shopper; changing it changes how long they wait.
test('the wait is five minutes', () => {
  assert.equal(UNCONFIRMED_AFTER_MINUTES, 5);
});

// REAL LIFE: a normal slow payment must NOT look broken.
test('a waiting order under five minutes is not unconfirmed', () => {
  assert.equal(isUnconfirmed({ state: 'waiting', whenIso: start }, after(2)), false);
  assert.equal(isUnconfirmed({ state: 'waiting', whenIso: start }, after(4.9)), false);
});

// REAL LIFE: at five minutes the shopper gets the shop's contacts instead of more waiting.
test('a waiting order at five minutes or more is unconfirmed', () => {
  assert.equal(isUnconfirmed({ state: 'waiting', whenIso: start }, after(5)), true);
  assert.equal(isUnconfirmed({ state: 'waiting', whenIso: start }, after(90)), true);
});

// REAL LIFE: a paid or failed card must never be relabelled "could not confirm".
test('paid and failed orders are never unconfirmed', () => {
  assert.equal(isUnconfirmed({ state: 'paid', whenIso: start }, after(60)), false);
  assert.equal(isUnconfirmed({ state: 'failed', whenIso: start }, after(60)), false);
});

// REAL LIFE: a damaged saved date must not crash the orders page or claim a fake problem.
test('a missing or broken date is not unconfirmed', () => {
  for (const bad of [null, undefined, {}, { state: 'waiting' }, { state: 'waiting', whenIso: 'nope' }]) {
    assert.equal(isUnconfirmed(bad, after(60)), false);
  }
});

// REAL LIFE: a phone clock set wrongly (order "in the future") must not look stuck.
test('an order that starts in the future is not unconfirmed', () => {
  assert.equal(isUnconfirmed({ state: 'waiting', whenIso: start }, after(-10)), false);
});
