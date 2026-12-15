// =============================================================================
// FILE: apps/web/tests/plansView.test.mjs   (Week 31 Day 5, Plans and billing, proves the website plan table equals the API and the usage maths)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/tests/plansView.test.md  .. the guide for this file
//   apps/web/src/lib/plansView.js  .. the file under test
//   apps/api/src/utils/planRules.js  .. the real price list the table must equal (imported in tests 1 to 3 and 9)
//   apps/web/tests/plansLayout.test.mjs  .. the wiring tests for the screens
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   plansView.js holds a copy of the plan table. This test is the guard that the copy equals the real one in the API, and that the small rules (prices, usage bars, the limit sentence) give the right words.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   A price that differs between the page and the API, or a feature promised before it is built, costs trust and sign-ups. This file catches both before anyone sees them.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If this test is weakened or skipped, a changed price on one side goes unnoticed until a shop owner points at it. Never delete test 1 to 3 to make a build pass; fix the number instead.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: you change Biashara to KES 549 in the API and forget the website. Test 1 fails and names the field.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: test (plain node --test).
//
//   Flow: node --test -> import plansView (web) + planRules (API, pure file) -> compare.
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
//   1. Plain node:test, imports end in .js. 2. Each test has a REAL LIFE comment. 3. The API file is pure, so it can be imported here with no database.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by Run by npm test in apps/web and by CI.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   node --test tests/plansView.test.mjs   ->   # pass 12
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Compare against the API file by import, or by hard-coding numbers in the test? By import: then the test never needs editing when a price changes, it just fails until both sides agree.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   Run by npm test in apps/web and by CI.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: the two lists can never drift. Cost: the web test reaches into the API folder (same trick as costsView.test.mjs).
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   cd apps/web; node --test tests/plansView.test.mjs
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: same two tests, with your own plans.
//
//   2. School fee tracker: same, with pupils.
//
//   Copy checklist: copy this test and plansView.js; change the import path to your API rules file. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   How to use this when a test fails: read the test name as a sentence, find its REAL LIFE line, see who is hurt.
//   Test 1 fails: a plan number differs from the API. Fix whichever side is wrong, then rerun.
//   Test 2 fails: the six-month price or months differ from the API.
//   Test 5 fails: an unbuilt feature lost its Coming soon tag. Urgent: the page promises something that does not work.
//   Test 7 fails: the limit sentence differs from what the API sends when a product is refused.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   Imports, then twelve small tests: equality with the API, price words, boxes, honesty, usage bars, the limit sentence, fallbacks and frozen data.
//
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/lib/plansView.js';
import * as A from '../../api/src/utils/planRules.js';

// REAL LIFE: a price on the website that differs from the API means a visitor is promised one thing and held to another.
test('1. the website table equals the API price list, plan by plan', () => {
  assert.deepEqual([...W.PLAN_ORDER], [...A.PLAN_KEYS]);
  for (const key of A.PLAN_KEYS) {
    const web = W.PLAN_TABLE[key];
    const api = A.PLANS[key];
    assert.equal(web.name, api.name, key + ' name');
    assert.equal(web.monthlyKes, api.monthlyKes, key + ' price');
    assert.equal(web.products, api.limits.products, key + ' products');
    assert.equal(web.shops, api.limits.shops, key + ' shops');
    assert.equal(web.extraShopKes, api.extraShopKes, key + ' extra shop price');
    assert.equal(web.maxShopsWithExtras, api.maxShopsWithExtras, key + ' max shops');
  }
});

// REAL LIFE: "pay 6 months, get 1 month free" must be the same sum on the page and in the API.
test('2. the six-month price equals the API and is five months', () => {
  assert.equal(W.SIX_MONTH_PAID_MONTHS, A.SIX_MONTH_PAID_MONTHS);
  // (Week 31 Day 5, yearly plan) the yearly price must equal the API too, and be ten months.
  assert.equal(W.YEARLY_PAID_MONTHS, A.YEARLY_PAID_MONTHS);
  for (const key of A.PLAN_KEYS) assert.equal(W.yearlyTotal(key), A.yearlyKes(key), key + ' yearly');
  assert.deepEqual(A.PLAN_KEYS.map((k) => W.yearlyTotal(k)), [1990, 4990, 14990]);
  for (const key of A.PLAN_KEYS) assert.equal(W.sixMonthTotal(key), A.sixMonthKes(key), key);
  assert.deepEqual(A.PLAN_KEYS.map((k) => W.sixMonthTotal(k)), [995, 2495, 7495]);
});

// REAL LIFE: the money words must read the same everywhere: KES 1,499 with a comma, never KES NaN.
test('3. money and price words', () => {
  assert.equal(W.kes(1499), 'KES 1,499');
  assert.equal(W.kes(199), 'KES 199');
  assert.equal(W.kes('x'), 'KES 0');
  assert.deepEqual(W.priceView('growth', 'monthly'), { main: 'KES 499', unit: 'a month', note: '' });
  assert.deepEqual(W.priceView('growth', 'sixMonths'), { main: 'KES 2,495', unit: 'for 6 months', note: '1 month free: you save KES 499' });
  // (Week 31 Day 5, yearly plan) twelve months for ten, and the saving is two months
  assert.deepEqual(W.priceView('growth', 'yearly'), { main: 'KES 4,990', unit: 'for 12 months', note: '2 months free: you save KES 998' });
  assert.deepEqual(W.priceView('starter', 'yearly'), { main: 'KES 1,990', unit: 'for 12 months', note: '2 months free: you save KES 398' });
  // an unknown billing word is treated as monthly
  assert.deepEqual(W.priceView('pro', 'weekly'), { main: 'KES 1,499', unit: 'a month', note: '' });
});

// REAL LIFE: the page must show Duka, Biashara, Pro in that order, with Biashara as the Most popular one.
test('4. three boxes in order, only Biashara is popular', () => {
  const cards = W.planCards('monthly');
  assert.deepEqual(cards.map((c) => c.name), ['Duka', 'Biashara', 'Pro']);
  assert.deepEqual(cards.map((c) => c.popular), [false, true, false]);
  for (const c of cards) assert.ok(c.features.length >= 4 && c.blurb, c.key);
});

// REAL LIFE: we must never promise what does not work. Anything not built carries the Coming soon tag; Duka lists only live things.
test('5. unbuilt features are flagged soon, and Duka has none', () => {
  const NOT_BUILT = /automatic|logo|helper|export|priority|\b2 shops|\b5 shops/i;
  for (const key of W.PLAN_ORDER) {
    for (const f of W.PLAN_FEATURES[key]) {
      if (NOT_BUILT.test(f.text)) assert.equal(f.soon, true, key + ': ' + f.text + ' must be Coming soon');
    }
  }
  assert.ok(W.PLAN_FEATURES.starter.every((f) => f.soon === false));
  // what really works: the product limits and the poster branding on Pro
  assert.ok(W.PLAN_FEATURES.pro.some((f) => /Powered by/.test(f.text) && f.soon === false));
});

// REAL LIFE: the usage bar tells the owner how close the limit is: calm, getting close, full.
test('6. usage bars: ok, near, full, no limit, and bad input', () => {
  assert.deepEqual(W.usageView({ limit: 10, used: 7 }), { used: 7, limit: 10, unlimited: false, text: '7 of 10', percent: 70, tone: 'ok' });
  assert.equal(W.usageView({ limit: 10, used: 8 }).tone, 'near');
  const full = W.usageView({ limit: 10, used: 10 });
  assert.deepEqual([full.tone, full.percent], ['full', 100]);
  // over the limit (possible while limits are off) still shows 100 percent, never more
  assert.equal(W.usageView({ limit: 10, used: 13 }).percent, 100);
  assert.deepEqual(W.usageView({ limit: null, used: 12 }), { used: 12, limit: null, unlimited: true, text: '12 (no limit)', percent: 0, tone: 'ok' });
  assert.deepEqual(W.usageView(undefined), { used: 0, limit: null, unlimited: true, text: '0 (no limit)', percent: 0, tone: 'ok' });
  assert.equal(W.usageView({ limit: 10, used: -4 }).used, 0);
});

// REAL LIFE: the sentence on My plan must be word for word what the API says when a product is refused.
test('7. the limit sentence equals the API sentence', () => {
  for (const [key, used] of [['starter', 10], ['growth', 100]]) {
    const limit = A.limitFor(key, 'products');
    assert.equal(W.productLimitNotice(key, { limit, used }), A.limitMessage(key, 'products', used), key);
  }
  assert.equal(W.productLimitNotice('starter', { limit: 10, used: 10 }), "You've added 10 of 10 products. Upgrade to Biashara to add up to 100.");
  assert.equal(W.productLimitNotice('growth', { limit: 100, used: 100 }), "You've added 100 of 100 products. Upgrade to Pro to add as many as you like.");
});

// REAL LIFE: no sentence when there is nothing to say: not at the limit, or no limit at all (Pro).
test('8. no limit sentence below the limit or on Pro', () => {
  assert.equal(W.productLimitNotice('starter', { limit: 10, used: 9 }), '');
  assert.equal(W.productLimitNotice('pro', { limit: null, used: 5000 }), '');
  assert.equal(W.productLimitNotice('starter', undefined), '');
});

// REAL LIFE: the upgrade card must go one step up, and Pro has nowhere to go.
test('9. next plan is one step up and equals the API', () => {
  for (const key of A.PLAN_KEYS) assert.equal(W.nextPlanKeyFor(key), A.nextPlanKey(key), key);
  assert.equal(W.nextPlanKeyFor('pro'), null);
});

// REAL LIFE: a strange plan word in the data must still draw a sensible screen (Duka), as the API does.
test('10. unknown plan words fall back to Duka; billing words are checked', () => {
  assert.equal(W.planOf('mystery').name, 'Duka');
  assert.equal(W.planOf('__proto__').name, 'Duka');
  assert.equal(W.planOf(undefined).name, 'Duka');
  assert.equal(W.isBilling('monthly'), true);
  assert.equal(W.isBilling('sixMonths'), true);
  assert.equal(W.isBilling('yearly'), true);
  assert.equal(W.isBilling('weekly'), false);
  assert.equal(W.DEFAULT_BILLING, 'monthly');
});

// REAL LIFE: the price list must not be editable by accident by some other file.
test('11. the tables are frozen', () => {
  assert.ok(Object.isFrozen(W.PLAN_TABLE) && Object.isFrozen(W.PLAN_TABLE.growth));
  assert.ok(Object.isFrozen(W.PLAN_FEATURES) && Object.isFrozen(W.PLAN_FEATURES.pro));
  assert.ok(Object.isFrozen(W.BILLING_CHOICES));
});

// REAL LIFE: the shop count and extra shop prices are not drawn yet, but when they are they must already match the API (see test 1).
test('12. extra shop prices follow the plan table (Duka none, Biashara 250, Pro 200)', () => {
  assert.deepEqual(W.PLAN_ORDER.map((k) => W.PLAN_TABLE[k].extraShopKes), [null, 250, 200]);
  assert.deepEqual(W.PLAN_ORDER.map((k) => W.PLAN_TABLE[k].maxShopsWithExtras), [1, 5, 10]);
});
