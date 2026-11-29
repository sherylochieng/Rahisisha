// =============================================================================
// FILE: apps/api/tests/stockHold.test.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/tests/stockHold.test.md
//   tests        : apps/api/src/utils/stockHold.js
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   Pins the hold time rule: 5 minutes by default, changeable by one setting, and always
//   inside a safe range.
//
// WHY IMPORTANT
//   The hold time decides whether an honest shopper loses the last dress while typing a
//   PIN, or an abandoned basket locks stock for hours.
//
// DANGER (what breaks without it)
//   A typo in the setting ("0" or "9999") could switch holds off or lock stock for days,
//   and nothing else would fail.
//
// WHAT IT SOLVES
//   7 checks of holdMinutes(): default, valid setting, bounds, junk values.
//
// SYSTEM DESIGN
//   Layer: unit test of a pure function (no database, no Express). Runs in milliseconds.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the pure core directly; pass in a fake settings object instead of touching the
//   real environment.
//
// RULES
//   One behaviour per test. Never read or change process.env in this file.
//
// WHY IT IS USED
//   It protects utils/stockHold.js, which every hold uses.
//
// PRACTICAL EXAMPLE
//   holdMinutes({ STOCK_HOLD_MINUTES: '3' }) must be 3; '9999' must fall back to 5.
//
// DECISIONS
//   Hand-made settings objects, so each test shows its whole story.
//
// WHERE USED
//   npm test in apps/api, and CI.
//
// TRADEOFFS
//   + Instant. - Does not prove the SQL uses the number (the service test does).
//
// HOW TO USE
//   cd apps/api ; npm test -- stockHold
//
// REUSE IN FUTURE PROJECTS
//   Any setting with a default and safe bounds (retry counts, page sizes, timeouts):
//   copy this file, change the function name and the numbers.
//
// WHEN SOMETHING GOES WRONG
//   A failure here means the rule in stockHold.js changed. Read the test name, then the
//   REAL LIFE line above it to see who is affected.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   import        = the function and the three numbers under test.
//   each test()   = one sentence about how the hold time must behave.

import {
  holdMinutes,
  DEFAULT_HOLD_MINUTES,
  MIN_HOLD_MINUTES,
  MAX_HOLD_MINUTES,
} from '../src/utils/stockHold.js';

describe('holdMinutes (Batch 2)', () => {
  // REAL LIFE: nobody set anything on Render, so shoppers get the agreed 5 minutes.
  test('1. no setting gives the default of 5 minutes', () => {
    expect(holdMinutes({})).toBe(5);
    expect(DEFAULT_HOLD_MINUTES).toBe(5);
  });

  // REAL LIFE: you decide 3 minutes is enough and set STOCK_HOLD_MINUTES=3 on Render.
  test('2. a valid setting is used', () => {
    expect(holdMinutes({ STOCK_HOLD_MINUTES: '3' })).toBe(3);
    expect(holdMinutes({ STOCK_HOLD_MINUTES: '12' })).toBe(12);
  });

  // REAL LIFE: the edges of the safe range (1 minute and half an hour) are allowed.
  test('3. the edges of the range are allowed', () => {
    expect(holdMinutes({ STOCK_HOLD_MINUTES: String(MIN_HOLD_MINUTES) })).toBe(1);
    expect(holdMinutes({ STOCK_HOLD_MINUTES: String(MAX_HOLD_MINUTES) })).toBe(30);
  });

  // REAL LIFE: a typo of 0 would mean "no hold at all"; it is ignored and 5 is used.
  test('4. 0 or negative falls back to the default', () => {
    expect(holdMinutes({ STOCK_HOLD_MINUTES: '0' })).toBe(5);
    expect(holdMinutes({ STOCK_HOLD_MINUTES: '-4' })).toBe(5);
  });

  // REAL LIFE: a typo of 9999 would lock the last dress for a week; it is ignored.
  test('5. too big falls back to the default', () => {
    expect(holdMinutes({ STOCK_HOLD_MINUTES: '31' })).toBe(5);
    expect(holdMinutes({ STOCK_HOLD_MINUTES: '9999' })).toBe(5);
  });

  // REAL LIFE: text or a decimal in the setting never crashes the shop.
  test('6. junk falls back to the default', () => {
    expect(holdMinutes({ STOCK_HOLD_MINUTES: 'abc' })).toBe(5);
    expect(holdMinutes({ STOCK_HOLD_MINUTES: '2.5' })).toBe(5);
    expect(holdMinutes({ STOCK_HOLD_MINUTES: '' })).toBe(5);
  });

  // REAL LIFE: the default must itself sit inside the safe range, or the rule contradicts itself.
  test('7. the default is inside the allowed range', () => {
    expect(DEFAULT_HOLD_MINUTES).toBeGreaterThanOrEqual(MIN_HOLD_MINUTES);
    expect(DEFAULT_HOLD_MINUTES).toBeLessThanOrEqual(MAX_HOLD_MINUTES);
  });
});
