// =============================================================================
// FILE: apps/api/tests/buyingParams.test.js   (Week 31 Day 3, how customers buy)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/buyingParams.test.md  its own guide
//   apps/api/src/services/buyingParams.js  the file under test
//   apps/api/src/services/setupParams.js  supplies the till / paybill / number messages this file expects
//   apps/api/tests/buying.happy-path.test.js  the same rules through the real URL
//
// WHY THIS FILE EXISTS
//   Proves, in milliseconds and without a database, that the three-switches rules say yes and no in the right places.
//
// WHY IMPORTANT
//   These rules decide which buttons a shopper sees. A silent change would show a dead button or hide the only way to buy.
//
// DANGER
//   If these tests are deleted or loosened, a shop with every switch off (no way to sell) or an Order now with no pay details could be saved.
//
// WHAT IT SOLVES
//   Real life: a developer tidies the rule "at least one on" and breaks Mama Mboga, who has only Call shop. The call-only test fails first.
//
// SYSTEM DESIGN
//   Architecture: pure unit tests of a functional core. Layer: test. Flow: node test runner -> buyingParams.js. No database, no Express, no network.
//   Must never: touch a database. Scale: runs in milliseconds. Position: the cheapest test of the buying feature.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the decision, not the plumbing (pure functions), one behaviour per test.
//
// RULES
//   One rule per test; each name reads as a sentence.
//
// WHY IT IS USED
//   Runs with npm test and in CI.
//
// PRACTICAL EXAMPLE
//   expect(parseBuyingOptions({ checkout:false, inquiry:false, call:true }).ok).toBe(true)
//
// DECISIONS
//   Plain Jest matchers, no mocks: nothing here needs one.
//
// WHERE USED
//   npm test in apps/api, GitHub Actions CI.
//
// TRADEOFFS
//   Gain: instant feedback. Cost: does not prove the database CHECKs; buying.happy-path.test.js does.
//
// HOW TO USE
//   node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/buyingParams.test.js
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: the same list for "Book online / Message / Call". 2. Farm marketplace: for "Order / Chat / Call". Rename and keep the cases.
//
// WHEN SOMETHING GOES WRONG
//   Read the failing test name as a sentence, find the rule it names in buyingParams.js, and decide whether the rule or the test is wrong.
//
// EXPLAINED PIECE BY PIECE
//   One describe for parseBuyingOptions, one for effectiveBuying.
// =============================================================================

import { parseBuyingOptions, effectiveBuying } from '../src/services/buyingParams.js';

// WHAT THIS IS: a valid pay block, used by many tests.
const TILL = { kind: 'till', number: '5123456' };

describe('parseBuyingOptions', () => {
  // REAL LIFE: Zawadi sells through both buttons; if this fails nobody can save the normal case.
  test('1. Order now with a till and Ask on WhatsApp together is accepted', () => {
    const r = parseBuyingOptions({ checkout: true, inquiry: true, call: false, pay: TILL });
    expect(r).toEqual({ ok: true, value: { checkout: true, inquiry: true, call: false, pay: { method: 'manual', kind: 'till', number: '5123456', account: null } } });
  });

  // REAL LIFE: Mama Mboga has only a phone. If this fails she can never turn her shop on.
  test('2. Call shop alone is accepted, with no pay details', () => {
    const r = parseBuyingOptions({ checkout: false, inquiry: false, call: true });
    expect(r).toEqual({ ok: true, value: { checkout: false, inquiry: false, call: true, pay: null } });
  });

  // REAL LIFE: a shop with every button off cannot sell at all.
  test('3. all three off is refused with a kind message', () => {
    const r = parseBuyingOptions({ checkout: false, inquiry: false, call: false });
    expect(r.ok).toBe(false);
    expect(r.details.inquiry).toBe('Turn on at least one way for customers to buy');
  });

  // REAL LIFE: Order now with nowhere to pay is a dead end for the customer.
  test('4. Order now without pay details is refused', () => {
    const r = parseBuyingOptions({ checkout: true, inquiry: false, call: false });
    expect(r.ok).toBe(false);
    expect(r.details.pay).toMatch(/till, paybill or phone number/);
  });

  // REAL LIFE: a shop with automatic M-Pesa has no till to type; it must still be able to switch Order now on.
  test('4b. Order now without pay details is accepted when the shop has M-Pesa keys', () => {
    const r = parseBuyingOptions({ checkout: true, inquiry: false, call: false }, { hasKeys: true });
    expect(r).toEqual({ ok: true, value: { checkout: true, inquiry: false, call: false, pay: null } });
    // and a typed till is still checked
    expect(parseBuyingOptions({ checkout: true, inquiry: false, call: false, pay: { kind: 'till', number: '12' } }, { hasKeys: true }).ok).toBe(false);
  });

  // REAL LIFE: a mistyped till number sends customers' money to the wrong place.
  test('5. a 4-digit till is refused under pay.number', () => {
    const r = parseBuyingOptions({ checkout: true, inquiry: false, call: false, pay: { kind: 'till', number: '1234' } });
    expect(r.ok).toBe(false);
    expect(r.details['pay.number']).toBe('A till number is 5 to 7 digits');
  });

  // REAL LIFE: a paybill without its account name leaves the customer guessing what to type.
  test('6. a paybill needs its account name', () => {
    const r = parseBuyingOptions({ checkout: true, inquiry: false, call: false, pay: { kind: 'paybill', number: '123456' } });
    expect(r.ok).toBe(false);
    expect(r.details['pay.account']).toBeDefined();
  });

  // REAL LIFE: Order now off means nobody can pay, so a leftover till must not be kept.
  test('7. pay details are dropped when Order now is off', () => {
    const r = parseBuyingOptions({ checkout: false, inquiry: true, call: false, pay: TILL });
    expect(r.ok).toBe(true);
    expect(r.value.pay).toBeNull();
  });

  // REAL LIFE: a form sending the text "false" would otherwise read as true and switch a button on.
  test('8. text instead of a real true/false is refused', () => {
    const r = parseBuyingOptions({ checkout: 'false', inquiry: 1, call: null });
    expect(r.ok).toBe(false);
    expect(Object.keys(r.details).sort()).toEqual(['call', 'checkout', 'inquiry']);
  });

  // REAL LIFE: a typo like "chekout" must be named, not silently ignored.
  test('9. an unknown field is named', () => {
    const r = parseBuyingOptions({ checkout: false, inquiry: true, call: false, chekout: true });
    expect(r.ok).toBe(false);
    expect(r.details.chekout).toBe('Not a known field');
  });

  // REAL LIFE: a broken client sending an array or nothing must get a refusal, not a crash.
  test('10. a body that is not an object is refused without throwing', () => {
    expect(parseBuyingOptions(null).ok).toBe(false);
    expect(parseBuyingOptions([1, 2]).ok).toBe(false);
    expect(parseBuyingOptions('x').ok).toBe(false);
  });
});

describe('effectiveBuying', () => {
  // REAL LIFE: a shop made before this feature must keep working: Order now on, nothing else.
  test('11. a row with no switches reads as the old behaviour', () => {
    expect(effectiveBuying(undefined)).toEqual({ checkout: true, inquiry: false, call: false });
    expect(effectiveBuying({})).toEqual({ checkout: true, inquiry: false, call: false });
  });

  // REAL LIFE: a shop that picked "WhatsApp" in the setup checklist before migration 045 must not suddenly show Order now.
  test('12. an old WhatsApp-only choice reads as no Order now and WhatsApp on', () => {
    expect(effectiveBuying({ pay_method: 'whatsapp', buy_checkout: true, buy_inquiry: false })).toEqual({ checkout: false, inquiry: true, call: false });
  });

  // REAL LIFE: the saved switches are shown exactly as saved. A Call-only shop stores pay_method 'whatsapp' too and must not gain a WhatsApp button.
  test('13. saved switches are read as saved', () => {
    expect(effectiveBuying({ buy_checkout: false, buy_inquiry: false, buy_call: true, pay_method: 'whatsapp' })).toEqual({ checkout: false, inquiry: false, call: true });
    expect(effectiveBuying({ buy_checkout: true, buy_inquiry: true, buy_call: true, pay_method: 'manual' })).toEqual({ checkout: true, inquiry: true, call: true });
  });
});
