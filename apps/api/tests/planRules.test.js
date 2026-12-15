// =============================================================================
// FILE: apps/api/tests/planRules.test.js   (Week 31 Day 5, proves the plan price list and limits)
// =============================================================================
//
// RELATED FILES
//
//   apps/api/docs/tests/planRules.test.md  .. the guide for this file
//   apps/api/src/utils/planRules.js  .. the file under test
//   apps/api/tests/plan.routes.test.js  .. the same rules proven through the real API with a database
//   apps/api/tests/orderOwnerRules.test.js  .. a sibling pure-rules test in the same style
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   planRules.js decides prices, limits and the sentence shown at a limit. These tests prove each rule alone, with no database and no network, so they run in milliseconds.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   A wrong number here is a wrong promise to every shop owner, and it is the easiest kind of mistake to make while you adjust prices.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   Never delete the tests about unknown words and unknown kinds to make a change pass: they stop a damaged plan from giving away Pro and a typo from switching limits off.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: proof that Duka is 10 products and KES 199, that exactly 10 of 10 counts as full, and that the limit sentence is the one you approved.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: test (API, jest).
//
//   Flow: Jest -> import planRules -> call a function -> compare. No Express, no Postgres.
//
//   Layer: test (API, pure unit tests).
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   1. One behaviour per test. 2. Every test has a REAL LIFE line. 3. No database.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by Run before every commit that touches prices or limits.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   npx jest tests/planRules.test.js  ->  14 passed
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Pure unit tests versus only route tests: both. These are instant and pinpoint a wrong number; the route test proves the wiring.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   Run before every commit that touches prices or limits.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: fast and exact. Cost: when you change a price on purpose you change the test too, which is the point: it makes you look at the change twice.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   From apps/api: npx jest tests/planRules.test.js. When a price changes on purpose, change the table in planRules.js and the matching number in test 1 or 2 or 4.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: copy and change the plan names, limits and prices in the expectations.
//
//   2. School fee tracker: same, with pupil limits.
//
//   Copy checklist: copy planRules.test.js next to planRules.js, change the expectations, first test: npx jest tests/planRules.test.js. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   How to use this when a test fails: read the test name as a sentence, find its REAL LIFE line, and see who is affected.
//   Test 1, 2, 3 or 4 fails: a price or limit differs from what you decided. If you changed it on purpose, update the test; if not, undo the change.
//   Test 6 or 7 fails: the safe defaults were weakened. Fix the code, not the test.
//   Test 9 fails: the limit is applied one product too late or too early.
//   Test 14 fails: the limit sentence changed; the screens and the mockup would now say something different.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   Five groups: the price list and limits (1 to 5), unknown words (6 and 7), the fuel gauge (8 to 11), features, next plan and the sentence (12 to 14).
//
// =============================================================================
import {
  PLAN_KEYS, DEFAULT_PLAN, PLANS, SIX_MONTH_PAID_MONTHS, YEARLY_PAID_MONTHS,
  isPlanKey, planFor, sixMonthKes, yearlyKes, limitFor, roomLeft, hasFeature, nextPlanKey, limitMessage,
} from '../src/utils/planRules.js';

// REAL LIFE: the three plan words must match the database CHECK, or a plan change would be refused by Postgres at the worst moment.
describe('plan words and the price list', () => {
  test('1. the three plan words and the prices you decided', () => {
    expect(PLAN_KEYS).toEqual(['starter', 'growth', 'pro']);
    expect(PLANS.starter.name).toBe('Duka');
    expect(PLANS.growth.name).toBe('Biashara');
    expect(PLANS.pro.name).toBe('Pro');
    expect([PLANS.starter.monthlyKes, PLANS.growth.monthlyKes, PLANS.pro.monthlyKes]).toEqual([199, 499, 1499]);
  });

  // REAL LIFE: the limits you agreed: 10 / 100 / unlimited products and 1 / 2 / 5 shops. A wrong number here is a wrong promise to every shop.
  test('2. the limits you decided', () => {
    expect([limitFor('starter', 'products'), limitFor('growth', 'products'), limitFor('pro', 'products')]).toEqual([10, 100, null]);
    expect([limitFor('starter', 'shops'), limitFor('growth', 'shops'), limitFor('pro', 'shops')]).toEqual([1, 2, 5]);
    expect(limitFor('pro', 'helpers')).toBe(3);
  });

  // REAL LIFE: extra shops. Duka cannot add one (upgrade instead), Biashara pays 250 up to 5 shops, Pro pays 200 up to 10 shops.
  test('3. extra shop prices and the most shops', () => {
    expect(PLANS.starter.extraShopKes).toBeNull();
    expect([PLANS.growth.extraShopKes, PLANS.growth.maxShopsWithExtras]).toEqual([250, 5]);
    expect([PLANS.pro.extraShopKes, PLANS.pro.maxShopsWithExtras]).toEqual([200, 10]);
  });

  // REAL LIFE: pay six months, get one free. If this is wrong the My plan screen quotes the wrong total.
  test('4. six months costs five months', () => {
    expect(SIX_MONTH_PAID_MONTHS).toBe(5);
    expect([sixMonthKes('starter'), sixMonthKes('growth'), sixMonthKes('pro')]).toEqual([995, 2495, 7495]);
  });

  // REAL LIFE: the table must not be changeable by accident while the app runs.
  test('5. the table is frozen', () => {
    expect(Object.isFrozen(PLANS)).toBe(true);
    expect(Object.isFrozen(PLANS.growth)).toBe(true);
    expect(Object.isFrozen(PLANS.growth.limits)).toBe(true);
    expect(Object.isFrozen(PLANS.growth.features)).toBe(true);
  });
});

describe('unknown words never give a bigger plan', () => {
  // REAL LIFE: a damaged plan value must never hand out Pro features for free. Odd words like __proto__ must not slip through either.
  test('6. unknown, missing and odd words become Duka', () => {
    for (const bad of [undefined, null, '', 'admin', 'PRO', '__proto__', 'constructor', 42, {}, ['pro']]) {
      expect(isPlanKey(bad)).toBe(false);
      expect(planFor(bad).key).toBe(DEFAULT_PLAN);
    }
    expect(isPlanKey('growth')).toBe(true);
  });

  // REAL LIFE: a typo like 'product' must shout, not quietly switch the product limit off for everyone.
  test('7. an unknown limit kind throws', () => {
    expect(() => limitFor('starter', 'product')).toThrow('Unknown limit kind');
    expect(() => limitFor('starter', '__proto__')).toThrow('Unknown limit kind');
    expect(() => roomLeft('starter', 'toString', 3)).toThrow();
  });
});

describe('roomLeft is the fuel gauge', () => {
  // REAL LIFE: 7 of 10 products. The screen shows 3 left and no warning yet.
  test('8. below the limit', () => {
    expect(roomLeft('starter', 'products', 7)).toEqual({ limit: 10, used: 7, left: 3, reached: false });
  });

  // REAL LIFE: exactly 10 of 10 is full. The next product must be refused, so reached is true at the limit, not after it.
  test('9. at the limit is reached', () => {
    expect(roomLeft('starter', 'products', 10)).toEqual({ limit: 10, used: 10, left: 0, reached: true });
    expect(roomLeft('starter', 'products', 12).left).toBe(0);
  });

  // REAL LIFE: Pro has no product limit. 5,000 products must never be called full.
  test('10. no limit means never reached', () => {
    expect(roomLeft('pro', 'products', 5000)).toEqual({ limit: null, used: 5000, left: null, reached: false });
  });

  // REAL LIFE: a count that is not a whole number counts as 0, so a bad count never blocks a shop.
  test('11. a bad count counts as 0', () => {
    for (const bad of [undefined, null, -1, 2.5, '7', NaN]) {
      expect(roomLeft('starter', 'products', bad).used).toBe(0);
    }
  });
});

describe('features, next plan and the friendly message', () => {
  // REAL LIFE: Pro-only things (Excel export, hiding "Powered by") must stay closed for Duka and Biashara. Unknown features are closed.
  test('12. features per plan, closed by default', () => {
    expect(hasFeature('starter', 'autoMpesa')).toBe(false);
    expect(hasFeature('growth', 'autoMpesa')).toBe(true);
    expect(hasFeature('growth', 'csvExport')).toBe(false);
    expect(hasFeature('pro', 'csvExport')).toBe(true);
    expect(hasFeature('pro', 'hidePoweredBy')).toBe(true);
    expect(hasFeature('pro', 'doesNotExist')).toBe(false);
    expect(hasFeature('nonsense', 'csvExport')).toBe(false);
  });

  // REAL LIFE: the Upgrade button points one step up, and Pro has nothing above it.
  test('13. the next plan is one step up', () => {
    expect(nextPlanKey('starter')).toBe('growth');
    expect(nextPlanKey('growth')).toBe('pro');
    expect(nextPlanKey('pro')).toBeNull();
    expect(nextPlanKey('nonsense')).toBe('growth');
  });

  // REAL LIFE: this exact sentence is what the owner reads at the limit. It is the sentence in the mockup you approved.
  test('14. the limit sentence', () => {
    expect(limitMessage('starter', 'products', 10)).toBe("You've added 10 of 10 products. Upgrade to Biashara to add up to 100.");
    expect(limitMessage('growth', 'products', 100)).toBe("You've added 100 of 100 products. Upgrade to Pro to add as many as you like.");
    expect(limitMessage('growth', 'shops', 2)).toBe("You've added 2 of 2 shops. Upgrade to Pro to add up to 5.");
  });
});

// (Week 31 Day 5, yearly plan)
describe('the yearly price', () => {
  // REAL LIFE: pay a year, get two months free. If this is wrong the My plan screen and the website quote the wrong total.
  test('15. a year costs ten months', () => {
    expect(YEARLY_PAID_MONTHS).toBe(10);
    expect([yearlyKes('starter'), yearlyKes('growth'), yearlyKes('pro')]).toEqual([1990, 4990, 14990]);
    // an unknown plan word is priced as Duka, like every other lookup
    expect(yearlyKes('nonsense')).toBe(1990);
  });

  // REAL LIFE: the rule is "1 free month for every 6". A year must be exactly two six-month payments, so the two discounts never disagree.
  test('16. a year is exactly two six-month payments, and cheaper than twelve months', () => {
    for (const key of PLAN_KEYS) {
      expect(yearlyKes(key)).toBe(sixMonthKes(key) * 2);
      expect(yearlyKes(key)).toBeLessThan(PLANS[key].monthlyKes * 12);
    }
  });
});
