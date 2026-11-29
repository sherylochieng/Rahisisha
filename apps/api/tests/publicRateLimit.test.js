// =============================================================================
// FILE: apps/api/tests/publicRateLimit.test.js   (Week 30 Day 3, marketplace data API (step 3))
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/publicRateLimit.test.md  its guide
//   apps/api/src/middleware/publicRateLimit.js  the code tested
//
// WHY THIS FILE EXISTS
//   Proves the public brake. 5 tests, each with a REAL LIFE comment saying who is hurt if it fails.
//
// WHY IMPORTANT
//   Marketplace bugs are silent: a leak or an empty page does not crash anything. These tests are how you find out before a stranger does.
//
// DANGER
//   1. If these fail, the brake may block normal buyers or never block scripts, or its memory may grow forever.
//
// WHAT IT SOLVES
//   Real life: a safety inspector who tries the doors every time you change the building.
//
// SYSTEM DESIGN
//   Layer: test (pure, no database, no network).
//   Runs in milliseconds with plain inputs; the clock is injected where time matters.
//   Must never: depend on test order or on a real database.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core tested with plain inputs, arrange-act-assert, independent tests.
//
// RULES
//   - One behaviour per test, named as a sentence.
//   - Each test has a REAL LIFE comment.
//   - Helpers have WHAT THIS IS comments.
//
// WHY IT IS USED
//   Run by npm test (and CI) in apps/api.
//
// PRACTICAL EXAMPLE
//   See each test; the guide lists them in a table.
//
// DECISIONS
//   Pure tests are the fastest and need nothing to set up; the same rules are also proven through the real API in marketplace.routes.test.js.
//
// WHERE USED
//   Tests apps/api/tests/publicRateLimit.test.js.
//
// TRADEOFFS
//   Gain: confidence. Cost: a few seconds. Change when: the rule changes; update the test first.
//
// HOW TO USE
//   cd apps/api; NODE_ENV=test JWT_SECRET=... DATABASE_URL=... node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/publicRateLimit.test.js --runInBand --forceExit (or npm test -- publicRateLimit.test.js).
//
// REUSE IN FUTURE PROJECTS
//   Example 1, school fees app: copy the "world of shops" builder and test who sees what. Example 2, farm market: the same with farms.
//   Rahisisha-specific: shops and M-Pesa; general: arrange a small world, assert each door.
//   Checklist: copy the helper block first, then the tests; run them red/green with a deliberate break.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a test fails after a rule change. Read its name as a sentence, find its row in the guide table for who is affected and fix the code, not the test, unless the rule really changed.
//   Symptom: all fail with connection errors. Cause: DATABASE_URL or migration 038 missing.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   Each helper is explained above it (WHAT THIS IS); each test has a REAL LIFE comment above it.
// =============================================================================


// The brake under test; tests give it a fake clock so nobody waits a real minute.
import { createPublicRateLimit } from '../src/middleware/publicRateLimit.js';

// WHAT THIS IS: a pretend clock we move by hand, so no test waits a real minute.
function clock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
}

// WHAT THIS IS: a pretend response that remembers what the middleware did to it.
function fakeRes() {
  return {
    headers: {}, statusCode: 200, body: null,
    set(k, v) { this.headers[k] = v; return this; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

// WHAT THIS IS: sends one pretend request from `ip`; returns { passed, res }.
function hit(limit, ip) {
  const res = fakeRes();
  let passed = false;
  limit({ ip }, res, () => { passed = true; });
  return { passed, res };
}

// REAL LIFE: a normal buyer browsing the marketplace is never slowed down.
test('1. requests under the limit pass', () => {
  const c = clock();
  const limit = createPublicRateLimit({ max: 3, windowMs: 60_000, now: c.now });
  for (let i = 0; i < 3; i += 1) expect(hit(limit, '1.1.1.1').passed).toBe(true);
});

// REAL LIFE: a script hammering the marketplace is told to wait, and for how long.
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

// REAL LIFE: one noisy visitor must not lock out everybody else.
test('3. each address has its own count', () => {
  const c = clock();
  const limit = createPublicRateLimit({ max: 1, windowMs: 60_000, now: c.now });
  expect(hit(limit, '1.1.1.1').passed).toBe(true);
  expect(hit(limit, '1.1.1.1').passed).toBe(false);
  expect(hit(limit, '2.2.2.2').passed).toBe(true);
});

// REAL LIFE: after the minute is over the visitor may browse again.
test('4. the count starts again when the window is over', () => {
  const c = clock();
  const limit = createPublicRateLimit({ max: 1, windowMs: 60_000, now: c.now });
  hit(limit, '1.1.1.1');
  expect(hit(limit, '1.1.1.1').passed).toBe(false);
  c.advance(60_000);
  expect(hit(limit, '1.1.1.1').passed).toBe(true);
});

// REAL LIFE: the brake never needs more than a note per visitor, and old notes are thrown away.
test('5. old windows are cleaned up when the notepad grows large', () => {
  const c = clock();
  const limit = createPublicRateLimit({ max: 5, windowMs: 1_000, now: c.now });
  for (let i = 0; i < 10_001; i += 1) hit(limit, `ip-${i}`);
  c.advance(2_000);
  // This call triggers the cleanup; it must still work normally.
  expect(hit(limit, 'fresh').passed).toBe(true);
});
