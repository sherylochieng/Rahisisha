**FILE: apps/api/tests/orderOwnerRules.test.js**

## RELATED FILES

- [apps/api/tests/orderOwnerRules.test.js](../../tests/orderOwnerRules.test.js) the file itself
- apps/api/docs/tests/orderOwnerRules.test.md its guide (this file)
- [apps/api/src/utils/orderOwnerRules.js](../../src/utils/orderOwnerRules.js) the file under test
- [apps/api/docs/src/utils/orderOwnerRules.md](../src/utils/orderOwnerRules.md) the guide of the file under test
- [apps/api/tests/ownerOrders.routes.test.js](../../tests/ownerOrders.routes.test.js) its sibling: the same rules through the real HTTP door
- [apps/api/tests/deliveryRules.test.js](../../tests/deliveryRules.test.js) the older sibling for fee and phone rules

## WHAT THIS IS

18 fast unit tests (no database, no login) for the owner-screen rules. They run in milliseconds, so you can run them after every change.

## WHY IT EXISTS AND WHY IT MATTERS

A wrong rule either hides a paid order from the owner or lets a bad value reach the database. Each test proves one rule alone, so a failure points at exactly one thing.

## DANGER

Tests 12 and 13 are the SQL-injection guard: never delete them to make a change pass. These tests need no database, so they can pass while the routes are broken: always run the routes test too.

## SYSTEM DESIGN

Test layer, pure unit tests (functional core). `Jest -> import the util -> call it -> compare`.

## HOW TO USE

```
cd apps/api
npm test -- tests/orderOwnerRules
```
Expected: `Tests: 18 passed, 18 total`.

## REUSE IN FUTURE PROJECTS

Copy it beside any rules file (salon bookings, school fees). Rename the statuses and step names, keep one `describe` per exported function and a REAL LIFE line above every test.

## THE TESTS, AND HOW TO USE THIS WHEN A TEST FAILS

Read the failing test name as a sentence, find its row, see who is hurt, then fix that first.

| # | Test name (short) | Who is hurt if it fails | Urgency |
|---|---|---|---|
| 1 | escapeLike makes %, _ and backslash harmless | owner searching "50%" gets every order | medium |
| 2 | phoneDigitsFor turns 07.. into 2547.. | phone search finds nothing | high |
| 3 | phoneDigitsFor null for short/non-number | typing "07" searches everything | low |
| 4 | refPrefixFor hex with optional # | owner cannot find an order by its number | medium |
| 5 | no options = old behaviour | the old Orders page breaks | **critical** |
| 6 | accepts every good option together | the new screen's chips/search are refused | high |
| 7 | refuses a bad status/view/sort, names the field | a typo silently shows the wrong list | medium |
| 8 | refuses too-long search, blank = none | huge text reaches the database | medium |
| 9 | no options gives TRUE | the old list gets an extra condition | **critical** |
| 10 | placeholders numbered from first free blank | values land in the wrong blanks: wrong or empty list | **critical** |
| 11 | the two views use the shared SQL | a card says 3, the list shows 2 | high |
| 12 | search text never inside SQL | **SQL injection** | **critical** |
| 13 | search escapes % and _ | "%" matches everything | high |
| 14 | phone/ref match only when text looks like one | noisy or missing results | medium |
| 15 | options joined with AND, placeholders in order | chip + search stop combining | high |
| 16 | parseCourier trims, blank = null | courier saved with spaces or as "" | low |
| 17 | parseCourier refuses too-long/non-text | long text reaches the database | medium |
| 18 | parseMessageStep six steps only | a bad tick reaches the database | medium |

If several fail at once, fix the **critical** rows first (5, 9, 10, 12), then the rest. Order does not matter for the rest because each test is independent.

## LINE BY LINE (shape of the file)

```js
import { ORDER_STATUSES, MESSAGE_STEPS, NEW_ORDER_SQL, ... } from '../src/utils/orderOwnerRules.js';
```
Imports end in `.js` (this project's ES module rule). Every export of the rules file is used by at least one test.

```js
describe('buildOrderFilter', () => { const none = {...}; test('9. ...', () => { expect(buildOrderFilter(none, 4)).toEqual({ sql: 'TRUE', params: [] }); }); ... });
```
`none` is "no options" written out, reused by every test as the starting point (spread with `{ ...none, status: 'paid' }` to change one thing). `toEqual` compares whole values, so an extra or missing field fails the test.

```js
const evil = "x'; DROP TABLE orders; --";
expect(r.sql).not.toContain('DROP');
expect(r.params.some((p) => String(p).includes('DROP TABLE'))).toBe(true);
```
Proves the dangerous text travels only in the params list (where the database treats it as plain text) and never inside the SQL text.

## WHEN SOMETHING GOES WRONG

| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Test 10 fails with `$1` instead of `$4` | `buildOrderFilter` ignores `firstParam` | the `add` helper | use `firstParam + params.length - 1` |
| Test 5 or 9 fails | a default changed | `parseListFilters` defaults | restore: null, null, null, 'newest', false |
| Test 12 fails | someone built SQL with the typed text | `buildOrderFilter` | pass values only through `add()` |
| Import error | file name or path changed | the import line | fix the path; imports end in `.js` |

## IF YOU ONLY READ THIS PART

18 quick tests, no database. If 5, 9, 10 or 12 fail, stop and fix them before anything else: the old page, the placeholders or SQL safety is broken.

## ADDED (Week 30 Day 4, follow-up: search by M-Pesa code)

| Test | Real life: who is hurt if it fails |
|---|---|
| 4b. receiptFor accepts an M-Pesa code (8 to 12 letters and digits) and upper-cases it | A customer quotes their code in lower case and the owner finds nothing. |
| 14b. an M-Pesa code adds an EXISTS lookup on the paid attempt, as a parameter | The code would be pasted into the SQL text (injection risk), or a plain name would trigger a needless lookup. |

How to use when one fails: read the test name as a sentence, open `receiptFor` or the `EXISTS` piece in `buildOrderFilter` in [orderOwnerRules.js](../../src/utils/orderOwnerRules.js), and fix the code, not the test.

---

## UPDATE (Week 31 Day 5): tests 11 and 12

Test 11 types #2f5a4c and ORD-2F5A4C80 and checks the search looks at the order number only, never at c.phone. If it fails, an order number is being read as a phone number again and the Payments and Orders search can show the wrong people. Test 12 checks a normal phone number (0712 345 678) is still searched as a phone, so the guard cannot break phone search.
