// =============================================================================
// FILE: apps/api/tests/salesPeriods.test.js   (Week 30 Day 5)
// RELATED FILES: apps/api/src/services/salesPeriods.js (code under test), apps/api/docs/tests/salesPeriods.test.md (guide)
// WHY THIS FILE EXISTS: the four period words decide which days the owner's money numbers cover. Pure rules, no database.
// WHEN SOMETHING GOES WRONG: see the guide; each test name reads as a sentence.
// =============================================================================

import { COUNTED_STATUSES } from '../src/services/salesStats.service.js';
import { PERIODS, DEFAULT_PERIOD, parsePeriod, PERIOD_SQL } from '../src/services/salesPeriods.js';

describe('salesPeriods (pure rules)', () => {
  // REAL LIFE: the Sales page opens before any tab is tapped; it must show the last 7 days, not an error.
  test('1. no word means the last 7 days', () => {
    expect(DEFAULT_PERIOD).toBe('7d');
    expect(parsePeriod(undefined)).toBe('7d');
    expect(parsePeriod('')).toBe('7d');
  });

  // REAL LIFE: every tab the owner can tap must be accepted.
  test('2. every allowed word is accepted', () => {
    for (const w of PERIODS) expect(parsePeriod(w)).toBe(w);
  });

  // REAL LIFE: a typo in the address must be refused, not turned into another period.
  test('3. an unknown or repeated word is refused (null)', () => {
    expect(parsePeriod('year')).toBeNull();
    expect(parsePeriod(['7d', '30d'])).toBeNull();
    expect(parsePeriod('7D')).toBeNull();
  });

  // REAL LIFE: a period in the list without SQL would crash the page for that tab only.
  test('4. every period has its SQL pieces, and nothing extra', () => {
    expect(Object.keys(PERIOD_SQL).sort()).toEqual([...PERIODS].sort());
    for (const w of PERIODS) {
      expect(typeof PERIOD_SQL[w].start).toBe('string');
      expect(typeof PERIOD_SQL[w].days).toBe('string');
    }
  });

  // REAL LIFE: days must be Nairobi days, or a late evening sale lands on the wrong day.
  test('5. every period uses the Nairobi clock', () => {
    for (const w of PERIODS) expect(PERIOD_SQL[w].start).toContain('Africa/Nairobi');
  });

  // REAL LIFE (Week 31 Day 1, Sales page): All time starts at the first counted order. Its SQL writes the statuses out (to avoid a
  // circular import), so this test keeps that list equal to the real one: otherwise All time would start on the wrong day.
  test('6. all time lists exactly the counted statuses and starts from the first order', () => {
    expect(PERIODS).toContain('all');
    const written = PERIOD_SQL.all.start.match(/IN \(([^)]*)\)/)[1].replace(/'/g, '').split(',');
    expect(written.sort()).toEqual([...COUNTED_STATUSES].sort());
    expect(PERIOD_SQL.all.start).toContain('MIN(');
  });
});
