/**
 * FILE: apps/api/tests/setup.shape.test.js   (Week 31 Day 2, setup checklist)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/setup.shape.test.md : the guide for this file.
 *  - apps/api/src/services/setup.service.js : shapeSetup, the code under test.
 *
 * WHY THIS FILE EXISTS: proves with no database how a profile row becomes the four steps.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/setup.shape.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then shapeSetup.
 */
import { shapeSetup, STEP_KEYS } from '../src/services/setup.service.js';

const done = (r) => r.steps.filter((s) => s.done).map((s) => s.key);

// REAL LIFE: a brand-new shop (no profile row at all) must show four undone steps, not an error.
test('1. a new shop has nothing done', () => {
  const r = shapeSetup(undefined);
  expect(r).toEqual({ steps: STEP_KEYS.map((key) => ({ key, done: false })), doneCount: 0, total: 4, complete: false, payment: null });
});

// REAL LIFE: each step ticks for its own reason only.
test('2. each step ticks for its own reason', () => {
  expect(done(shapeSetup({ whatsapp_number: '254712345678' }))).toEqual(['profile']);
  expect(done(shapeSetup({ call_number: '254712345678' }))).toEqual(['profile']); // a call number alone also counts (WhatsApp OR call)
  expect(done(shapeSetup({ has_product: true }))).toEqual(['product']);
  expect(done(shapeSetup({ pay_method: 'whatsapp' }))).toEqual(['payment']);
  expect(done(shapeSetup({ link_shared_at: '2026-12-07T10:00:00Z' }))).toEqual(['share']);
  expect(done(shapeSetup({ whatsapp_number: '', pay_method: null, has_product: false }))).toEqual([]);
});

// REAL LIFE: when all four are done the card goes away.
test('3. complete only when all four are done', () => {
  const all = shapeSetup({ whatsapp_number: '254712345678', has_product: true, pay_method: 'manual', pay_kind: 'till', pay_number: '5123456', link_shared_at: 'x' });
  expect(all).toMatchObject({ doneCount: 4, total: 4, complete: true });
  expect(shapeSetup({ whatsapp_number: '254712345678', has_product: true, pay_method: 'whatsapp' }).complete).toBe(false);
});

// REAL LIFE: the payment page shows what you chose before.
test('4. the payment choice is returned as saved', () => {
  expect(shapeSetup({ pay_method: 'manual', pay_kind: 'paybill', pay_number: '400200', pay_account: 'Order' }).payment)
    .toEqual({ method: 'manual', kind: 'paybill', number: '400200', account: 'Order' });
  expect(shapeSetup({ pay_method: 'whatsapp' }).payment).toEqual({ method: 'whatsapp', kind: null, number: null, account: null });
});

// REAL LIFE: an unknown method in an old row must not tick the step.
test('5. an unknown payment method does not tick payment', () => {
  expect(done(shapeSetup({ pay_method: 'cheque' }))).toEqual([]);
});
