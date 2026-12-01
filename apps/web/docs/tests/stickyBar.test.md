**FILE: apps/web/tests/stickyBar.test.mjs**

## RELATED FILES

- [apps/web/tests/stickyBar.test.mjs](../../tests/stickyBar.test.mjs) the file itself
- [apps/web/docs/tests/stickyBar.test.md](stickyBar.test.md) its guide
- [apps/web/src/lib/stickyBar.js](../../src/lib/stickyBar.js) the rule tested here

## WHY THIS FILE EXISTS

proves the pinned bar tucks away on the way down and returns on the way up.

## WHY IMPORTANT

this decides whether shoppers can see the full product cards while scrolling.

## DANGER

plain node --test, imports must end in .js.

## WHAT IT SOLVES

catches a bar that covers the cards, or one that flickers.

## HOW TO USE (worked example)

```js
cd apps/web && npm test
```

## LINE BY LINE

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldHideBar } from '../src/lib/stickyBar.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
test('near the top the bar is always shown', () => {
  assert.equal(shouldHideBar({ y: 50, lastY: 0, hidden: true }), false);
  assert.equal(shouldHideBar({ y: 120, lastY: 100, hidden: true }), false);
});
test('scrolling down tucks the bar away', () => {
  assert.equal(shouldHideBar({ y: 400, lastY: 300, hidden: false }), true);
});
test('scrolling up brings the bar back', () => {
  assert.equal(shouldHideBar({ y: 380, lastY: 400, hidden: true }), false);
});
test('a tiny move keeps the bar as it was', () => {
  assert.equal(shouldHideBar({ y: 403, lastY: 400, hidden: true }), true);
  assert.equal(shouldHideBar({ y: 397, lastY: 400, hidden: false }), false);
});
```
REAL LIFE: at the top of the page the shopper always sees the search. REAL LIFE: scrolling down through the products shows every card in full. REAL LIFE: a small flick up brings search back. REAL LIFE: a trembling finger must not make the bar flicker.

## IF YOU ONLY READ THIS PART

this decides whether shoppers can see the full product cards while scrolling.

Use it like this: `cd apps/web && npm test`


## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| near the top the bar is always shown | at the top of the page the shopper always sees the search. |
| scrolling down tucks the bar away | scrolling down through the products shows every card in full. |
| scrolling up brings the bar back | a small flick up brings search back. |
| a tiny move keeps the bar as it was | a trembling finger must not make the bar flicker. |
