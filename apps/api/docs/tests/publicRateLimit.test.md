# publicRateLimit.test.js: the public brake

**FILE:** `apps/api/tests/publicRateLimit.test.js`   **Added in:** Week 30 Day 3, marketplace data API (step 3)
**RELATED FILES:** [publicRateLimit.test.md](publicRateLimit.test.md) its guide · [publicRateLimit.js](../../src/middleware/publicRateLimit.js) the code tested

## 1. WHY THIS FILE EXISTS
Proves the public brake. 5 tests, each with a REAL LIFE comment saying who is hurt if it fails.

## 2. WHY IMPORTANT
Marketplace bugs are silent: a leak or an empty page does not crash anything. These tests are how you find out before a stranger does.

## 3. DANGER
1. If these fail, the brake may block normal buyers or never block scripts, or its memory may grow forever.

## 4. WHAT IT SOLVES
Real life: a safety inspector who tries the doors every time you change the building.

## 5. SYSTEM DESIGN
Layer: test (pure, no database, no network).
Runs in milliseconds with plain inputs; the clock is injected where time matters.
Must never: depend on test order or on a real database.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core tested with plain inputs, arrange-act-assert, independent tests.

## 7. RULES
- One behaviour per test, named as a sentence.
- Each test has a REAL LIFE comment.
- Helpers have WHAT THIS IS comments.

## 8. WHY IT IS USED
Run by npm test (and CI) in apps/api.

## 9. PRACTICAL EXAMPLE
See each test; the guide lists them in a table.

## 10. DECISIONS
Pure tests are the fastest and need nothing to set up; the same rules are also proven through the real API in marketplace.routes.test.js.

## 11. WHERE USED
Tests apps/api/tests/publicRateLimit.test.js.

## 12. TRADEOFFS
Gain: confidence. Cost: a few seconds. Change when: the rule changes; update the test first.

## 13. HOW TO USE
cd apps/api; NODE_ENV=test JWT_SECRET=... DATABASE_URL=... node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/publicRateLimit.test.js --runInBand --forceExit (or npm test -- publicRateLimit.test.js).

## 14. REUSE IN FUTURE PROJECTS
Example 1, school fees app: copy the "world of shops" builder and test who sees what. Example 2, farm market: the same with farms.
Rahisisha-specific: shops and M-Pesa; general: arrange a small world, assert each door.
Checklist: copy the helper block first, then the tests; run them red/green with a deliberate break.

## 15. WHEN SOMETHING GOES WRONG
Symptom: a test fails after a rule change. Read its name as a sentence, find its row in the guide table for who is affected and fix the code, not the test, unless the rule really changed.
Symptom: all fail with connection errors. Cause: DATABASE_URL or migration 038 missing.

## 16. LINE BY LINE
| Test name (read it as a sentence) | Who is hurt if it fails |
|---|---|
| 1. requests under the limit pass | a normal buyer browsing the marketplace is never slowed down. |
| 2. the request over the limit gets 429 with Retry-After | a script hammering the marketplace is told to wait, and for how long. |
| 3. each address has its own count | one noisy visitor must not lock out everybody else. |
| 4. the count starts again when the window is over | after the minute is over the visitor may browse again. |
| 5. old windows are cleaned up when the notepad grows large | the brake never needs more than a note per visitor, and old notes are thrown away. |

How to use this when a test fails: (1) read the test name as a sentence, (2) find its row, (3) the right column says who is affected and how urgent it is, (4) fix the code first, change the test only if the rule really changed. Anything touching hidden products, other shops, or writes is urgent: do not deploy.

See the table of tests in the guide.

```js
import { createPublicRateLimit } from '../src/middleware/publicRateLimit.js';
```
In plain words: The brake under test; tests give it a fake clock so nobody waits a real minute.

```js
function clock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
}
```
In plain words: WHAT THIS IS: a pretend clock we move by hand, so no test waits a real minute.

```js
function fakeRes() {
  return {
    headers: {}, statusCode: 200, body: null,
    set(k, v) { this.headers[k] = v; return this; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}
```
In plain words: WHAT THIS IS: a pretend response that remembers what the middleware did to it.

```js
function hit(limit, ip) {
  const res = fakeRes();
  let passed = false;
  limit({ ip }, res, () => { passed = true; });
  return { passed, res };
}
```
In plain words: WHAT THIS IS: sends one pretend request from `ip`; returns { passed, res }.

```js
test('1. requests under the limit pass', () => {
  const c = clock();
  const limit = createPublicRateLimit({ max: 3, windowMs: 60_000, now: c.now });
  for (let i = 0; i < 3; i += 1) expect(hit(limit, '1.1.1.1').passed).toBe(true);
});
```
In plain words: REAL LIFE: a normal buyer browsing the marketplace is never slowed down.

```js
test('2. the request over the limit gets 429 with Retry-After', () => {
  const c = clock();
  const limit = createPublicRateLimit({ max: 2, windowMs: 60_000, now: c.now });
  hit(limit, '1.1.1.1'); hit(limit, '1.1.1.1');
  c.advance(10_000);
  const { passed, res } = hit(limit, '1.1.1.1');
  expect(passed).toBe(false);
  expect(res.statusCode).toBe(429);
  expect(res.body.error.code).toBe('rate_limited');
  expect(res.headers['Retry-After']).toBe('50');
});
```
In plain words: REAL LIFE: a script hammering the marketplace is told to wait, and for how long.

```js
test('3. each address has its own count', () => {
  const c = clock();
  const limit = createPublicRateLimit({ max: 1, windowMs: 60_000, now: c.now });
  expect(hit(limit, '1.1.1.1').passed).toBe(true);
  expect(hit(limit, '1.1.1.1').passed).toBe(false);
  expect(hit(limit, '2.2.2.2').passed).toBe(true);
});
```
In plain words: REAL LIFE: one noisy visitor must not lock out everybody else.

```js
test('4. the count starts again when the window is over', () => {
  const c = clock();
  const limit = createPublicRateLimit({ max: 1, windowMs: 60_000, now: c.now });
  hit(limit, '1.1.1.1');
  expect(hit(limit, '1.1.1.1').passed).toBe(false);
  c.advance(60_000);
  expect(hit(limit, '1.1.1.1').passed).toBe(true);
});
```
In plain words: REAL LIFE: after the minute is over the visitor may browse again.

```js
test('5. old windows are cleaned up when the notepad grows large', () => {
  const c = clock();
  const limit = createPublicRateLimit({ max: 5, windowMs: 1_000, now: c.now });
  for (let i = 0; i < 10_001; i += 1) hit(limit, `ip-${i}`);
  c.advance(2_000);
  expect(hit(limit, 'fresh').passed).toBe(true);
});
```
In plain words: REAL LIFE: the brake never needs more than a note per visitor, and old notes are thrown away. This call triggers the cleanup; it must still work normally.

## 17. IF YOU ONLY READ THIS PART
Read the failing test name as a sentence, find its row, fix the rule.
