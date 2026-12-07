/**
 * FILE: apps/api/tests/costsParams.test.js   (Week 31 Day 2, "Add costs" quick list)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/costsParams.test.md : the guide for this file.
 *  - apps/api/src/services/costsParams.js : the rules under test.
 *
 * WHY THIS FILE EXISTS: proves, with no database, that the Add costs request checks accept good lists and refuse bad ones.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/costsParams.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, read its REAL LIFE line, then the matching rule in costsParams.js.
 */
import { parseCostsQuery, parseSaveCostsBody, MAX_COST_CENTS, MAX_SAVE_ITEMS } from '../src/services/costsParams.js';

// WHAT THIS IS: a good one-product body, copied and changed by the tests.
const good = () => ({ items: [{ name: 'Floral dress', costCents: 120000 }], backfill: true });

describe('parseCostsQuery', () => {
  // REAL LIFE: a hand-typed ?page=abc must show page 1, not crash.
  test('1. page defaults to 1 and ignores junk', () => {
    expect(parseCostsQuery({})).toEqual({ page: 1 });
    expect(parseCostsQuery({ page: 'abc' })).toEqual({ page: 1 });
    expect(parseCostsQuery({ page: '0' })).toEqual({ page: 1 });
    expect(parseCostsQuery(undefined)).toEqual({ page: 1 });
  });
  // REAL LIFE: page 2 of a long list must open page 2.
  test('2. a good page number is kept, the first of a repeated one is used', () => {
    expect(parseCostsQuery({ page: '3' })).toEqual({ page: 3 });
    expect(parseCostsQuery({ page: ['2', '5'] })).toEqual({ page: 2 });
  });
});

describe('parseSaveCostsBody', () => {
  // REAL LIFE: the normal save from the page must pass untouched.
  test('3. a good list passes and keeps backfill', () => {
    expect(parseSaveCostsBody(good())).toEqual({ ok: true, items: [{ name: 'Floral dress', costCents: 120000 }], backfill: true });
  });
  // REAL LIFE: a client that forgets backfill must never rewrite past sales by accident.
  test('4. backfill missing means false; a string is refused', () => {
    expect(parseSaveCostsBody({ items: good().items }).backfill).toBe(false);
    const bad = parseSaveCostsBody({ ...good(), backfill: 'true' });
    expect(bad.ok).toBe(false);
    expect(bad.details.backfill).toBeTruthy();
  });
  // REAL LIFE: an empty or huge list is a bug or an attack; both are refused.
  test('5. 0 items and too many items are refused', () => {
    expect(parseSaveCostsBody({ items: [] }).ok).toBe(false);
    expect(parseSaveCostsBody({}).ok).toBe(false);
    expect(parseSaveCostsBody(null).ok).toBe(false);
    const many = Array.from({ length: MAX_SAVE_ITEMS + 1 }, (_, i) => ({ name: `P${i}`, costCents: 1 }));
    expect(parseSaveCostsBody({ items: many }).ok).toBe(false);
  });
  // REAL LIFE: a negative or decimal cost would make profit lie.
  test('6. a bad cost names the row', () => {
    for (const costCents of [-1, 1.5, '100', null, MAX_COST_CENTS + 1]) {
      const r = parseSaveCostsBody({ items: [{ name: 'A', costCents: 1 }, { name: 'B', costCents }] });
      expect(r.ok).toBe(false);
      expect(r.details['items.1.costCents']).toBeTruthy();
    }
  });
  // REAL LIFE: a cost of 0 is allowed (a gift or free sample); it is a real number, not "blank".
  test('7. cost 0 and the top limit are allowed', () => {
    expect(parseSaveCostsBody({ items: [{ name: 'A', costCents: 0 }] }).ok).toBe(true);
    expect(parseSaveCostsBody({ items: [{ name: 'A', costCents: MAX_COST_CENTS }] }).ok).toBe(true);
  });
  // REAL LIFE: a blank name could never match a product; a long one is junk.
  test('8. names are trimmed, and blank or very long names are refused', () => {
    expect(parseSaveCostsBody({ items: [{ name: '  Floral dress ', costCents: 5 }] }).items[0].name).toBe('Floral dress');
    expect(parseSaveCostsBody({ items: [{ name: '   ', costCents: 5 }] }).details['items.0.name']).toBeTruthy();
    expect(parseSaveCostsBody({ items: [{ name: 'x'.repeat(201), costCents: 5 }] }).ok).toBe(false);
  });
  // REAL LIFE: the same product twice would make two different costs fight each other.
  test('9. the same name twice is refused', () => {
    const r = parseSaveCostsBody({ items: [{ name: 'A', costCents: 1 }, { name: ' A ', costCents: 2 }] });
    expect(r.ok).toBe(false);
    expect(r.details['items.1.name']).toBeTruthy();
  });
});
