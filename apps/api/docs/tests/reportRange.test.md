# reportRange.test.js

**FILE: apps/api/tests/reportRange.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/reportRange.test.js](../../tests/reportRange.test.js) : the code itself.
- [apps/api/docs/tests/reportRange.test.md](reportRange.test.md) : its own guide
- [apps/api/src/services/reportRange.js](../../src/services/reportRange.js) : the code under test
- [apps/api/src/controllers/reportsMoney.controller.js](../../src/controllers/reportsMoney.controller.js) : uses parseReportRange
- [apps/api/src/services/manualPaymentParams.js](../../src/services/manualPaymentParams.js) : uses parseIsoDay and daysBetween

## WHY THIS FILE EXISTS

Every report depends on the right first and last day. These tests pin Nairobi midnight, the named periods and the limits.

## WHY IMPORTANT

A day off by one near midnight changes the money an owner sees.

## DANGER

If test 1 is removed, a change to the clock handling could shift every report after 9pm and nobody would see it in daytime tests.

## WHAT IT SOLVES

Real life: it is 11pm on 31 December in Nairobi; This month must still mean December.

## SYSTEM DESIGN PRINCIPLE

Inject the clock so a test can choose the moment; one behaviour per test.

## SYSTEM DESIGN

Layer: test (pure unit tests, the clock is passed in, no database). Flow: test -> reportRange.js.

## RULES

1. Each test has a REAL LIFE line. 2. Times are fixed dates, never the real clock.

## WHY IT IS USED

Run with every API test run before a push.

## PRACTICAL EXAMPLE

Test 2: Wednesday 9 December 2026 gives this week 7 to 9 December and last month 1 to 30 November.

## DECISIONS

A fixed "now" instead of faking timers: simpler and exact.

## WHERE USED

npm test in apps/api.

## TRADEOFFS

Gain: fast and exact. Cost: it does not test the SQL; reportsMoney.happy-path.test.js does.

## HOW TO USE

cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/reportRange.test.js --runInBand

THIS WHEN A TEST FAILS
  1 midnight (every report near 9pm is wrong), 2 named periods, 3 real dates, 4 custom range limits, 5 bad words.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: same file shape for its own money report. 2. A school fee tracker: same shape for fees. Copy this file, rename the tables and keep the isolation test; first test to run: this file.

## WHEN SOMETHING GOES WRONG

A test fails: compare the received dates with the expected ones in the failure; check NAIROBI_OFFSET_HOURS and namedRange.

## EXPLAINED PIECE BY PIECE

Tests 1-3 check the day helpers, 4 the custom range, 5 the period words.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { nairobiToday, parseIsoDay, daysBetween, namedRange, parseReportRange } from '../src/services/reportRange.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('report date ranges', () => {
  // REAL LIFE: it is 00:30 on 1 January in Nairobi but still 21:30 on 31 December UTC. Reports must already say January.
  test('1. today is the Nairobi day, not the UTC day', () => {
    expect(nairobiToday(new Date('2026-12-31T21:30:00Z'))).toBe('2027-01-01');
    expect(nairobiToday(new Date('2026-12-31T20:59:00Z'))).toBe('2026-12-31');
  });

  // REAL LIFE: Wednesday 9 December 2026, the owner picks each named period.
  test('2. This week, This month and Last month', () => {
    expect(namedRange('this_week', '2026-12-09')).toEqual({ from: '2026-12-07', to: '2026-12-09' });
    expect(namedRange('this_week', '2026-12-07')).toEqual({ from: '2026-12-07', to: '2026-12-07' });
    expect(namedRange('this_week', '2026-12-13')).toEqual({ from: '2026-12-07', to: '2026-12-13' });
    expect(namedRange('month', '2026-12-09')).toEqual({ from: '2026-12-01', to: '2026-12-09' });
    expect(namedRange('last_month', '2026-12-09')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(namedRange('last_month', '2026-01-15')).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  });

  // REAL LIFE: someone types 31 February; it must be refused, not turned into March.
  test('3. parseIsoDay accepts real days only; daysBetween counts both ends', () => {
    expect(parseIsoDay('2026-12-09')).toBe('2026-12-09');
    expect(parseIsoDay('2026-02-31')).toBeNull();
    expect(parseIsoDay('2026-2-3')).toBeNull();
    expect(parseIsoDay(20261209)).toBeNull();
    expect(daysBetween('2026-12-01', '2026-12-01')).toBe(1);
    expect(daysBetween('2026-12-01', '2026-12-09')).toBe(9);
  });

  // REAL LIFE: Pick dates needs both days, in order, and not years of data in one go.
  test('4. a custom range needs real days in order and at most 366 days', () => {
    const now = new Date('2026-12-09T10:00:00Z');
    expect(parseReportRange({ period: 'custom', from: '2026-12-01', to: '2026-12-05' }, now)).toEqual({ ok: true, value: { period: 'custom', from: '2026-12-01', to: '2026-12-05' } });
    expect(parseReportRange({ period: 'custom', from: '2026-12-05', to: '2026-12-01' }, now).details.to).toMatch(/before/);
    expect(parseReportRange({ period: 'custom', from: '2026-12-01' }, now).details.to).toMatch(/YYYY-MM-DD/);
    expect(parseReportRange({ period: 'custom', from: '2024-01-01', to: '2026-12-01' }, now).details.to).toMatch(/366/);
    expect(parseReportRange({ period: 'custom', from: '2026-01-01', to: '2026-12-31' }, now).ok).toBe(true);
  });

  // REAL LIFE: no period means This month; a made-up period is refused with the allowed words.
  test('5. the default is month and unknown words are refused', () => {
    const now = new Date('2026-12-09T10:00:00Z');
    expect(parseReportRange({}, now).value).toEqual({ period: 'month', from: '2026-12-01', to: '2026-12-09' });
    expect(parseReportRange(undefined, now).ok).toBe(true);
    expect(parseReportRange({ period: 'banana' }, now).details.period).toMatch(/this_week/);
    expect(parseReportRange({ period: ['month'] }, now).ok).toBe(false);
  });
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

A test fails: compare the received dates with the expected ones in the failure; check NAIROBI_OFFSET_HOURS and namedRange.

## If you only read this part

- **Why This File Exists:**   Every report depends on the right first and last day. These tests pin Nairobi midnight, the named periods and the limits.
- **What It Solves:**   Real life: it is 11pm on 31 December in Nairobi; This month must still mean December.
- **How To Use:**   cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/reportRange.test.js --runInBand THIS WHEN A TEST FAILS   1 midnight (every report near 9pm is wrong), 2 named periods, 3 real dates, 4 custom range limits, 5 bad words.
