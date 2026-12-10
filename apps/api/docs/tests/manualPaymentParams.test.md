# **manualPaymentParams.test.js** (guide)


**FILE:** `apps/api/tests/manualPaymentParams.test.js`


## RELATED FILES
- [apps/api/tests/manualPaymentParams.test.js](../../tests/manualPaymentParams.test.js) (the code this guide explains)
- [apps/api/docs/tests/manualPaymentParams.test.md](manualPaymentParams.test.md): its own guide
- [apps/api/src/services/manualPaymentParams.js](../../src/services/manualPaymentParams.js): the file under test
- [apps/api/tests/manualPayment.happy-path.test.js](../../tests/manualPayment.happy-path.test.js): the same rules through the real URLs

## WHY THIS FILE EXISTS
Proves the optional M-Pesa code and the Payments filters are checked the way the owner's screens expect, without a database.

## WHY IMPORTANT
A code saved in lower case or with spaces would never match the Orders search; a bad filter word would show an error page.

## DANGER
If these tests are loosened, junk codes get stored and the search for "QWE12ABCD3" misses the order.

## WHAT IT SOLVES
Real life: Zawadi pastes "qwe12abcd3 " from her message; the test proves it is saved as QWE12ABCD3.

## SYSTEM DESIGN
Architecture: pure unit tests. Layer: test. Flow: runner -> manualPaymentParams.js. No database. Scale: milliseconds.

## SYSTEM DESIGN PRINCIPLE
One behaviour per test, test the decision not the plumbing.

## RULES
Each test name reads as a sentence.

## WHY IT IS USED
Runs with npm test and CI.

## PRACTICAL EXAMPLE
expect(parseMarkPaid({ code: ' qwe12abcd3 ' }).value.code).toBe('QWE12ABCD3')

## DECISIONS
No mocks needed.

## WHERE USED
npm test, CI.

## TRADEOFFS
Gain: instant. Cost: no database proof; manualPayment.happy-path.test.js covers it.

## HOW TO USE
node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/manualPaymentParams.test.js

## REUSE IN FUTURE PROJECTS
1. School fee tracker: receipt-number tests. 2. Farm marketplace: transfer-reference tests. Rename the pattern.

## WHEN SOMETHING GOES WRONG
Read the test name, open the rule in manualPaymentParams.js, decide whether the rule or the test is wrong.

## EXPLAINED PIECE BY PIECE
One describe for parseMarkPaid, one for parsePaymentsFilter.

## How to use this when a test fails
Read the test name as a sentence, find its row, see who is hurt, and fix the most money-related one first.

| Test (read it as a sentence) | Who is hurt if it fails |
|---|---|
| 1. no code is fine | the code is optional; an owner in a hurry taps Mark as paid with nothing typed. |
| 2. a pasted code is trimmed and upper-cased | pasted codes carry spaces and lower case; the Orders search looks for upper case. |
| 3. words, symbols and wrong lengths are refused | "paid ok" in the code box is not a code and would never be found by search. |
| 4. an unknown field is named | a typo'd field name must be named, not ignored. |
| 5. no filters means all methods, all confirmers, 50 per page | the Payments page opened with no chips selected. |
| 6. a known method and confirmer are accepted | the "Till" and "Confirmed by me" chips. |
| 7. an unknown method or confirmer is refused | a made-up chip must be a kind 400, not a database error. |
| 8. limit is kept between 1 and 100 | a huge limit must not let one request read the whole table. |

## LINE BY LINE
Each block of code is quoted, followed by the explanation written above it in the file.

```js
import { parseMarkPaid, parsePaymentsFilter } from '../src/services/manualPaymentParams.js';
```
**In plain words:** (no comment above this piece; it continues the piece before it)

```js
describe('parseMarkPaid', () => {
  test('1. no code is fine', () => {
    expect(parseMarkPaid({})).toEqual({ ok: true, value: { code: null } });
    expect(parseMarkPaid(undefined)).toEqual({ ok: true, value: { code: null } });
    expect(parseMarkPaid({ code: '   ' })).toEqual({ ok: true, value: { code: null } });
  });
```
**In plain words:**   // REAL LIFE: the code is optional; an owner in a hurry taps Mark as paid with nothing typed.

```js
  test('2. a pasted code is trimmed and upper-cased', () => {
    expect(parseMarkPaid({ code: ' qwe12abcd3 ' })).toEqual({ ok: true, value: { code: 'QWE12ABCD3' } });
  });
```
**In plain words:**   // REAL LIFE: pasted codes carry spaces and lower case; the Orders search looks for upper case.

```js
  test('3. words, symbols and wrong lengths are refused', () => {
    for (const code of ['paid ok', 'ABC', 'ABCDEFGHIJKLM', 'QWE-12ABCD3', 12345678]) {
      const r = parseMarkPaid({ code });
      expect(r.ok).toBe(false);
      expect(r.details.code).toBe('An M-Pesa code is 8 to 12 letters and numbers');
    }
  });
```
**In plain words:**   // REAL LIFE: "paid ok" in the code box is not a code and would never be found by search.

```js
  test('4. an unknown field is named', () => {
    const r = parseMarkPaid({ code: 'QWE12ABCD3', note: 'x' });
    expect(r.ok).toBe(false);
    expect(r.details.note).toBe('Not a known field');
  });
});
```
**In plain words:**   // REAL LIFE: a typo'd field name must be named, not ignored.

```js
describe('parsePaymentsFilter', () => {
  test('5. no filters means all methods, all confirmers, 50 per page', () => {
    expect(parsePaymentsFilter({})).toEqual({ ok: true, value: { method: null, confirmedBy: null, limit: 50 } });
    expect(parsePaymentsFilter({ method: 'all' }).value.method).toBeNull();
  });
```
**In plain words:**   // REAL LIFE: the Payments page opened with no chips selected.

```js
  test('6. a known method and confirmer are accepted', () => {
    expect(parsePaymentsFilter({ method: 'till', confirmedBy: 'owner' })).toEqual({ ok: true, value: { method: 'till', confirmedBy: 'owner', limit: 50 } });
  });
```
**In plain words:**   // REAL LIFE: the "Till" and "Confirmed by me" chips.

```js
  test('7. an unknown method or confirmer is refused', () => {
    const r = parsePaymentsFilter({ method: 'cash', confirmedBy: 'bank' });
    expect(r.ok).toBe(false);
    expect(r.details.method).toMatch(/method must be one of/);
    expect(r.details.confirmedBy).toMatch(/confirmedBy must be one of/);
  });
```
**In plain words:**   // REAL LIFE: a made-up chip must be a kind 400, not a database error.

```js
  test('8. limit is kept between 1 and 100', () => {
    expect(parsePaymentsFilter({ limit: '5000' }).value.limit).toBe(100);
    expect(parsePaymentsFilter({ limit: '0' }).value.limit).toBe(1);
    expect(parsePaymentsFilter({ limit: 'abc' }).value.limit).toBe(50);
  });
});
```
**In plain words:**   // REAL LIFE: a huge limit must not let one request read the whole table.


## If you only read this part
- **What it is:** Proves the optional M-Pesa code and the Payments filters are checked the way the owner's screens expect, without a database.
- **What breaks without it:** A code saved in lower case or with spaces would never match the Orders search; a bad filter word would show an error page.
- **Danger:** If these tests are loosened, junk codes get stored and the search for "QWE12ABCD3" misses the order.
- **Rules:** Each test name reads as a sentence.
- **If something goes wrong:** Read the test name, open the rule in manualPaymentParams.js, decide whether the rule or the test is wrong.

## Week 31 Day 4 update (Reports and Payments search)

Tests 5 and 6 were widened because parsePaymentsFilter now returns three more keys.

**Line by line (new pieces only):**

- Expected value of tests 5 and 6 now includes `search: null, from: null, to: null`.
- A comment after the closing bracket says why (a plain explanation of the new keys).

**Real life:** Payments filter rules stay pinned.

**When something goes wrong:** If these two fail, someone removed a key from parsePaymentsFilter. Restore it rather than editing the test.

**Nothing was removed:** every earlier section above is unchanged; only the lines named here were added or adjusted.
