/**
 * FILE: apps/api/tests/setupParams.test.js   (Week 31 Day 2, setup checklist)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/setupParams.test.md : the guide for this file.
 *  - apps/api/src/services/setupParams.js : parsePaymentChoice, the code under test.
 *
 * WHY THIS FILE EXISTS: proves with no database that what the owner types for payment is checked the right way.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/setupParams.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then setupParams.js.
 */
import { parsePaymentChoice, PAY_METHODS, PAY_KINDS } from '../src/services/setupParams.js';

// WHAT THIS IS: the details object of a refused choice (or undefined when it was accepted).
const refused = (body) => { const r = parsePaymentChoice(body); return r.ok ? undefined : r.details; };

// REAL LIFE: choosing WhatsApp stores nothing else, so an old till number cannot linger.
test('1. whatsapp stores no kind, number or account', () => {
  expect(parsePaymentChoice({ method: 'whatsapp' })).toEqual({ ok: true, value: { method: 'whatsapp', kind: null, number: null, account: null } });
});

// REAL LIFE: a till and a paybill are shown to customers, so they must look like real ones.
test('2. a till or paybill is 5 to 7 digits, spaces ignored', () => {
  expect(parsePaymentChoice({ method: 'manual', kind: 'till', number: ' 5123 456 ' }).value).toEqual({ method: 'manual', kind: 'till', number: '5123456', account: null });
  expect(parsePaymentChoice({ method: 'manual', kind: 'paybill', number: '400200', account: 'Order number' }).value)
    .toEqual({ method: 'manual', kind: 'paybill', number: '400200', account: 'Order number' });
  for (const number of ['12', '1234', '12345678', 'abcde', '']) {
    expect(refused({ method: 'manual', kind: 'till', number }).number).toMatch(/5 to 7 digits/);
  }
});

// REAL LIFE: a paybill is useless to a customer without the account name to type.
test('3. a paybill needs an account name of 1 to 30 characters', () => {
  expect(refused({ method: 'manual', kind: 'paybill', number: '400200' }).account).toBeDefined();
  expect(refused({ method: 'manual', kind: 'paybill', number: '400200', account: 'x'.repeat(31) }).account).toBeDefined();
});

// REAL LIFE: "send money" shows a phone number; it must be a real Kenyan mobile, stored in one form.
test('4. a phone number is a Kenyan mobile and is stored as 254...', () => {
  expect(parsePaymentChoice({ method: 'manual', kind: 'send', number: '0712 345 678' }).value).toEqual({ method: 'manual', kind: 'send', number: '254712345678', account: null });
  expect(parsePaymentChoice({ method: 'manual', kind: 'send', number: '+254112345678' }).value.number).toBe('254112345678');
  expect(refused({ method: 'manual', kind: 'send', number: '0212345678' }).number).toMatch(/Kenyan mobile/);
});

// REAL LIFE: a made-up word must never be saved.
test('5. unknown methods, kinds and fields are refused', () => {
  expect(refused({ method: 'cash' }).method).toBeDefined();
  expect(refused({}).method).toBeDefined();
  expect(refused({ method: 'manual', kind: 'cheque', number: '5123456' }).kind).toBeDefined();
  expect(refused({ method: 'manual' }).kind).toBeDefined();
  expect(refused({ method: 'whatsapp', numbr: '5123456' }).numbr).toBe('Not a known field');
});

// REAL LIFE: odd input from a broken form or a script must never crash the server.
test('6. odd input never throws', () => {
  for (const body of [undefined, null, 'x', 42, [], { method: 5 }, { method: 'manual', kind: 'till', number: 5123456 }]) {
    expect(() => parsePaymentChoice(body)).not.toThrow();
    expect(parsePaymentChoice(body).ok).toBe(false);
  }
});

// REAL LIFE: the web page and the database use the same words; a change here must be made there too.
test('7. the word lists', () => {
  expect(PAY_METHODS).toEqual(['whatsapp', 'manual']);
  expect(PAY_KINDS).toEqual(['till', 'paybill', 'send']);
});
