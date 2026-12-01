// =============================================================================
// FILE: apps/web/tests/stickyBar.test.mjs   (Week 30 Day 3, About and Contact page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/stickyBar.test.md   its guide
//   apps/web/src/lib/stickyBar.js           the rule tested here
//
// WHY THIS FILE EXISTS: proves the pinned bar tucks away on the way down and returns on the way up.
// WHY IMPORTANT: this decides whether shoppers can see the full product cards while scrolling.
// DANGER: plain node --test, imports must end in .js.
// WHAT IT SOLVES: catches a bar that covers the cards, or one that flickers.
// HOW TO USE: cd apps/web && npm test
// WHEN A TEST FAILS: read the name as a sentence; the REAL LIFE line says who is hurt.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldHideBar } from '../src/lib/stickyBar.js';

// REAL LIFE: at the top of the page the shopper always sees the search.
test('near the top the bar is always shown', () => {
  assert.equal(shouldHideBar({ y: 50, lastY: 0, hidden: true }), false);
  assert.equal(shouldHideBar({ y: 120, lastY: 100, hidden: true }), false);
});
// REAL LIFE: scrolling down through the products shows every card in full.
test('scrolling down tucks the bar away', () => {
  assert.equal(shouldHideBar({ y: 400, lastY: 300, hidden: false }), true);
});
// REAL LIFE: a small flick up brings search back.
test('scrolling up brings the bar back', () => {
  assert.equal(shouldHideBar({ y: 380, lastY: 400, hidden: true }), false);
});
// REAL LIFE: a trembling finger must not make the bar flicker.
test('a tiny move keeps the bar as it was', () => {
  assert.equal(shouldHideBar({ y: 403, lastY: 400, hidden: true }), true);
  assert.equal(shouldHideBar({ y: 397, lastY: 400, hidden: false }), false);
});
