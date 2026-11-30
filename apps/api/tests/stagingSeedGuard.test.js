// =============================================================================
// FILE: apps/api/tests/stagingSeedGuard.test.js   (Week 30 Day 3, tests for the staging seed safety rules)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/stagingSeedGuard.test.md  (its guide)
//   apps/api/scripts/stagingSeedGuard.js  (the rules these tests check)
//   apps/api/scripts/seed-daraja-staging.js  (the script that obeys the rules)
//
// WHY THIS FILE EXISTS
//   The staging seed writes payment keys to a hosted database. Its safety rules are the only thing standing between a typo and
//   a wrong write, so each rule has a test. They are pure, so no database or secret is needed.
//
// WHY IMPORTANT
//   If a rule silently stops working, a seed run could write to the wrong database or save a dead callback address.
//
// DANGER
//   Loosening a test hides exactly the mistakes the guard exists to catch.
//
// WHAT IT SOLVES
//   Each test is one promise, for example "an ngrok callback address is refused".
//
// SYSTEM DESIGN
//   Layer: unit test of a script helper. No database, no network, no environment reading. In: plain values. Out: assertions.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the functional core with plain data; one behaviour per test.
//
// RULES
//   Every test has a REAL LIFE comment and a sentence-like name.
//
// DECISIONS
//   A helper builds a fully valid input so each test breaks exactly one thing.
//
// WHERE USED
//   `npm test` in apps/api and CI.
//
// TRADEOFFS
//   Does not run the script against a database (that would need a real staging database); the script is a thin shell over these rules.
//
// HOW TO USE
//   cd apps/api ; npm test   (this file alone: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stagingSeedGuard.test.js)
//
// REUSE IN FUTURE PROJECTS
//   Any guarded seed or migration script: copy the "valid input, break one thing" helper. First test: "valid input has no problems".
//
// WHEN SOMETHING GOES WRONG
//   Read the failing test name as a sentence, see who is hurt in the guide, fix the guard rule rather than the test.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   valid() builds a fully correct input. Each test changes one field and checks the guard complains about exactly that.
// =============================================================================

import { describe, test, expect } from '@jest/globals';
import { ALLOWED_SLUGS, CALLBACK_BASE, CONFIRM_WORD, checkStagingSeed, hostOf } from '../scripts/stagingSeedGuard.js';

// WHAT THIS IS: a fully valid input (a made-up Neon host, no real password), so each test breaks one thing.
const valid = (over = {}) => ({
  confirm: CONFIRM_WORD,
  databaseUrl: 'postgres://user:pw@ep-test-123.eu-central-1.aws.neon.tech/db?sslmode=require',
  slugs: ALLOWED_SLUGS,
  callbackBase: CALLBACK_BASE,
  ...over,
});

describe('checkStagingSeed', () => {
  // REAL LIFE: the correct run must go through, or the staging test can never start.
  test('valid input has no problems', () => {
    expect(checkStagingSeed(valid())).toEqual([]);
  });

  // REAL LIFE: running from command history or by accident must not write to staging.
  test('a missing or wrong confirmation word is refused', () => {
    expect(checkStagingSeed(valid({ confirm: undefined }))).toHaveLength(1);
    expect(checkStagingSeed(valid({ confirm: 'yes' }))).toHaveLength(1);
  });

  // REAL LIFE: DATABASE_URL left pointing at the laptop must never be treated as staging.
  test('a localhost database is refused', () => {
    const p = checkStagingSeed(valid({ databaseUrl: 'postgres://u:p@localhost:5432/rahisisha' }));
    expect(p).toHaveLength(1);
    expect(p[0]).toMatch(/not Neon staging/);
  });

  // REAL LIFE: a host that merely contains neon.tech in its name (a trick or a typo) is not staging.
  test('a host that only contains neon.tech in the middle is refused', () => {
    expect(checkStagingSeed(valid({ databaseUrl: 'postgres://u:p@neon.tech.evil.example/db' }))).toHaveLength(1);
  });

  // REAL LIFE: an empty or broken address must stop the run, not crash or pass.
  test('a missing or unreadable database address is refused', () => {
    expect(checkStagingSeed(valid({ databaseUrl: undefined }))).toHaveLength(1);
    expect(checkStagingSeed(valid({ databaseUrl: 'not a url' }))).toHaveLength(1);
  });

  // REAL LIFE: this script must never touch a real shop's payment keys.
  test('a shop outside the allow-list is refused, and so is an empty list', () => {
    expect(checkStagingSeed(valid({ slugs: ['aminas-boutique', 'real-customer-shop'] }))).toHaveLength(1);
    expect(checkStagingSeed(valid({ slugs: [] }))).toHaveLength(1);
    expect(checkStagingSeed(valid({ slugs: undefined }))).toHaveLength(1);
  });

  // REAL LIFE: an ngrok address left in .env would save a callback that confirms nothing once the tunnel is gone.
  test('an ngrok or local callback address is refused', () => {
    expect(checkStagingSeed(valid({ callbackBase: 'https://abc.ngrok-free.dev' }))).toHaveLength(1);
    expect(checkStagingSeed(valid({ callbackBase: 'http://localhost:3000' }))).toHaveLength(1);
    expect(checkStagingSeed(valid({ callbackBase: undefined }))).toHaveLength(1);
  });

  // REAL LIFE: a harmless trailing slash should not block the correct address.
  test('a trailing slash on the live address is forgiven', () => {
    expect(checkStagingSeed(valid({ callbackBase: `${CALLBACK_BASE}/` }))).toEqual([]);
  });

  // REAL LIFE: you should see every mistake at once, not fix them one at a time.
  test('every problem is reported together', () => {
    expect(checkStagingSeed({})).toHaveLength(4);
  });

  // REAL LIFE: a password must never end up in a screenshot of the error.
  test('no message ever contains the password or the user', () => {
    const text = checkStagingSeed(valid({ confirm: 'no', databaseUrl: 'postgres://secretuser:secretpw@localhost/db' })).join(' ');
    expect(text).not.toMatch(/secretpw|secretuser/);
  });
});

describe('hostOf', () => {
  // REAL LIFE: the script prints the host so you can see it is staging, never the password.
  test('returns only the host name', () => {
    expect(hostOf('postgres://u:pw@ep-x.neon.tech/db')).toBe('ep-x.neon.tech');
    expect(hostOf('garbage')).toBe('');
    expect(hostOf(undefined)).toBe('');
  });
});
