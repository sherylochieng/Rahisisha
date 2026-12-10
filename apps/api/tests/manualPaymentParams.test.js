// =============================================================================
// FILE: apps/api/tests/manualPaymentParams.test.js   (Week 31 Day 3, how customers buy)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/manualPaymentParams.test.md  its own guide
//   apps/api/src/services/manualPaymentParams.js  the file under test
//   apps/api/tests/manualPayment.happy-path.test.js  the same rules through the real URLs
//
// WHY THIS FILE EXISTS
//   Proves the optional M-Pesa code and the Payments filters are checked the way the owner's screens expect, without a database.
//
// WHY IMPORTANT
//   A code saved in lower case or with spaces would never match the Orders search; a bad filter word would show an error page.
//
// DANGER
//   If these tests are loosened, junk codes get stored and the search for "QWE12ABCD3" misses the order.
//
// WHAT IT SOLVES
//   Real life: Zawadi pastes "qwe12abcd3 " from her message; the test proves it is saved as QWE12ABCD3.
//
// SYSTEM DESIGN
//   Architecture: pure unit tests. Layer: test. Flow: runner -> manualPaymentParams.js. No database. Scale: milliseconds.
//
// SYSTEM DESIGN PRINCIPLE
//   One behaviour per test, test the decision not the plumbing.
//
// RULES
//   Each test name reads as a sentence.
//
// WHY IT IS USED
//   Runs with npm test and CI.
//
// PRACTICAL EXAMPLE
//   expect(parseMarkPaid({ code: ' qwe12abcd3 ' }).value.code).toBe('QWE12ABCD3')
//
// DECISIONS
//   No mocks needed.
//
// WHERE USED
//   npm test, CI.
//
// TRADEOFFS
//   Gain: instant. Cost: no database proof; manualPayment.happy-path.test.js covers it.
//
// HOW TO USE
//   node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/manualPaymentParams.test.js
//
// REUSE IN FUTURE PROJECTS
//   1. School fee tracker: receipt-number tests. 2. Farm marketplace: transfer-reference tests. Rename the pattern.
//
// WHEN SOMETHING GOES WRONG
//   Read the test name, open the rule in manualPaymentParams.js, decide whether the rule or the test is wrong.
//
// EXPLAINED PIECE BY PIECE
//   One describe for parseMarkPaid, one for parsePaymentsFilter.
// =============================================================================

import { parseMarkPaid, parsePaymentsFilter } from '../src/services/manualPaymentParams.js';

describe('parseMarkPaid', () => {
  // REAL LIFE: the code is optional; an owner in a hurry taps Mark as paid with nothing typed.
  test('1. no code is fine', () => {
    expect(parseMarkPaid({})).toEqual({ ok: true, value: { code: null } });
    expect(parseMarkPaid(undefined)).toEqual({ ok: true, value: { code: null } });
    expect(parseMarkPaid({ code: '   ' })).toEqual({ ok: true, value: { code: null } });
  });

  // REAL LIFE: pasted codes carry spaces and lower case; the Orders search looks for upper case.
  test('2. a pasted code is trimmed and upper-cased', () => {
    expect(parseMarkPaid({ code: ' qwe12abcd3 ' })).toEqual({ ok: true, value: { code: 'QWE12ABCD3' } });
  });

  // REAL LIFE: "paid ok" in the code box is not a code and would never be found by search.
  test('3. words, symbols and wrong lengths are refused', () => {
    for (const code of ['paid ok', 'ABC', 'ABCDEFGHIJKLM', 'QWE-12ABCD3', 12345678]) {
      const r = parseMarkPaid({ code });
      expect(r.ok).toBe(false);
      expect(r.details.code).toBe('An M-Pesa code is 8 to 12 letters and numbers');
    }
  });

  // REAL LIFE: a typo'd field name must be named, not ignored.
  test('4. an unknown field is named', () => {
    const r = parseMarkPaid({ code: 'QWE12ABCD3', note: 'x' });
    expect(r.ok).toBe(false);
    expect(r.details.note).toBe('Not a known field');
  });
});

describe('parsePaymentsFilter', () => {
  // REAL LIFE: the Payments page opened with no chips selected.
  test('5. no filters means all methods, all confirmers, 50 per page', () => {
    expect(parsePaymentsFilter({})).toEqual({ ok: true, value: { method: null, confirmedBy: null, limit: 50, search: null, from: null, to: null } }); // (Week 31 Day 4) widened: the answer now also carries search, from and to (all null when not given)
    expect(parsePaymentsFilter({ method: 'all' }).value.method).toBeNull();
  });

  // REAL LIFE: the "Till" and "Confirmed by me" chips.
  test('6. a known method and confirmer are accepted', () => {
    expect(parsePaymentsFilter({ method: 'till', confirmedBy: 'owner' })).toEqual({ ok: true, value: { method: 'till', confirmedBy: 'owner', limit: 50, search: null, from: null, to: null } }); // (Week 31 Day 4) widened, same reason
  });

  // REAL LIFE: a made-up chip must be a kind 400, not a database error.
  test('7. an unknown method or confirmer is refused', () => {
    const r = parsePaymentsFilter({ method: 'cash', confirmedBy: 'bank' });
    expect(r.ok).toBe(false);
    expect(r.details.method).toMatch(/method must be one of/);
    expect(r.details.confirmedBy).toMatch(/confirmedBy must be one of/);
  });

  // REAL LIFE: a huge limit must not let one request read the whole table.
  test('8. limit is kept between 1 and 100', () => {
    expect(parsePaymentsFilter({ limit: '5000' }).value.limit).toBe(100);
    expect(parsePaymentsFilter({ limit: '0' }).value.limit).toBe(1);
    expect(parsePaymentsFilter({ limit: 'abc' }).value.limit).toBe(50);
  });
});
