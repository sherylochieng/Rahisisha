# scrollOnNavigate.test.mjs

**FILE: apps/web/tests/scrollOnNavigate.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/scrollOnNavigate.test.mjs](../../tests/scrollOnNavigate.test.mjs) : the code itself.
- [apps/web/docs/tests/scrollOnNavigate.test.md](scrollOnNavigate.test.md) : .. the guide for this file
- [apps/web/src/lib/scrollOnNavigate.js](../../src/lib/scrollOnNavigate.js) : .. the rule under test
- [apps/web/src/hooks/useScrollToTopOnPage.js](../../src/hooks/useScrollToTopOnPage.js) : .. read as text
- [apps/web/src/components/shared/ScrollToTop.js](../../src/components/shared/ScrollToTop.js) : .. read as text
- [apps/web/src/app/(authed)/layout.js](../../src/app/%28authed%29/layout.js) : .. read as text

## WHY THIS FILE EXISTS

Pins when a page change jumps to the top, and that the layout really switches it on.

## WHY IMPORTANT

If the rule drifts, pages start mid-screen again, or the list jumps while you filter.

## DANGER

Weakening this test could bring back pages that start halfway down, or lose your place on Back.

## WHAT IT SOLVES

Real life: you open Orders from a long Products page and it starts at the top.

## SYSTEM DESIGN PRINCIPLE

Test the real source; one reason per test.

## SYSTEM DESIGN

Layer: test (plain node --test).
  Flow: test -> imports the rule, reads hook and layout as text -> asserts.
  Never changes any file.

## RULES

- Imports end in .js.
  - Comments are stripped before text checks.
  - Each test has a REAL LIFE line.

## WHY IT IS USED

Runs in npm test and before every push.

## PRACTICAL EXAMPLE

node --test tests/scrollOnNavigate.test.mjs

## DECISIONS

Pure checks for the rule, text checks for wiring (no browser needed).

## WHERE USED

npm test in apps/web.

## TRADEOFFS

Cannot see a real scroll; a phone check does that.

## HOW TO USE

Run node --test tests/scrollOnNavigate.test.mjs from apps/web.

## REUSE IN FUTURE PROJECTS

1. Salon app: copy, same file names.
  2. School fee tracker: same.
  Copy checklist: this file + the lib; first run: node --test tests/scrollOnNavigate.test.mjs.

## WHEN SOMETHING GOES WRONG

Read the test name as a sentence, open the file in RELATED FILES, fix the source unless the change was intended.

## EXPLAINED PIECE BY PIECE

Five rule tests, then two wiring tests.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shouldScrollToTop } from '../src/lib/scrollOnNavigate.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const src = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*') && !l.trim().startsWith('{/*'))
    .join('\n');

// REAL LIFE: tapping Orders from Products must start Orders at the top.
test('1. a different page scrolls to the top', () => {
  assert.equal(shouldScrollToTop('/products', '/orders', false), true);
  assert.equal(shouldScrollToTop('/orders', '/orders/12', false), true);
});

// REAL LIFE: typing in a filter must not make the list jump up.
test('2. the same page does not scroll', () => {
  assert.equal(shouldScrollToTop('/products', '/products', false), false);
});

// REAL LIFE: Back must return you to where you were reading.
test('3. Back and Forward do not scroll', () => {
  assert.equal(shouldScrollToTop('/products', '/orders', true), false);
});

// REAL LIFE: the very first page of a visit already starts at the top.
test('4. the first page load does not scroll', () => {
  assert.equal(shouldScrollToTop(null, '/dashboard', false), false);
  assert.equal(shouldScrollToTop(undefined, '/dashboard', false), false);
});

// REAL LIFE: bad input must never crash a page.
test('5. bad input is a plain no', () => {
  assert.equal(shouldScrollToTop(5, {}, false), false);
});

// REAL LIFE: without the hook calling the rule, nothing scrolls.
test('6. the hook asks the rule, listens for popstate and scrolls to 0,0 safely', () => {
  const hook = src('src/hooks/useScrollToTopOnPage.js');
  assert.match(hook, /shouldScrollToTop\(last\.current, pathname, historyMove\.current\)/);
  assert.match(hook, /popstate/);
  assert.match(hook, /window\.scrollTo\(\{ top: 0, left: 0, behavior: 'instant' \}\)/);
  assert.match(hook, /catch/);
});

// REAL LIFE: without the layout line, every page keeps starting mid-screen.
test('7. the layout renders ScrollToTop once', () => {
  const layout = src('src/app/(authed)/layout.js');
  assert.equal((layout.match(/<ScrollToTop \/>/g) || []).length, 1);
  assert.match(src('src/components/shared/ScrollToTop.js'), /useScrollToTopOnPage\(\)/);
});
```

WHAT THIS IS: reads a source file with comment lines removed, so commented-out code does not count.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, open the file in RELATED FILES, fix the source unless the change was intended.

## If you only read this part

- **Why This File Exists:**   Pins when a page change jumps to the top, and that the layout really switches it on.
- **What It Solves:**   Real life: you open Orders from a long Products page and it starts at the top.
- **How To Use:**   Run node --test tests/scrollOnNavigate.test.mjs from apps/web.
