# receiptBackfill.test.js: proving the late-callback receipt save

**File:** [`apps/api/tests/receiptBackfill.test.js`](../../tests/receiptBackfill.test.js)

**RELATED FILES**
- [receiptBackfill.test.js](../../tests/receiptBackfill.test.js) the tests
- [receiptBackfill.service.js](../../src/services/receiptBackfill.service.js) | [guide](../src/services/receiptBackfill.service.md) the rule under test
- [mpesa.callback.controller.js](../../src/controllers/mpesa.callback.controller.js) | [guide](../src/controllers/mpesa.callback.controller.md) STEP 2b
- [mpesa.callback.test.js](../../tests/mpesa.callback.test.js) | [guide](mpesa.callback.test.md) the older callback tests

## WHAT THIS IS
12 tests for the branch that saves the M-Pesa receipt when Safaricom's callback arrives after a quiet check already marked the payment paid. A fake Safaricom is used. A real Postgres with row-level security is used. Two shops are created and deleted.

## HOW TO USE
`cd apps/api && npm test -- tests/receiptBackfill` (needs `DATABASE_URL` pointing at a test database).

## How to use this when a test fails
Read the test name as a sentence, find its row, see who is hurt, fix the urgent ones first.

| # | Name in plain words | Who is hurt if it fails | Urgency | Look at |
|---|---|---|---|---|
| 1 | Late callback saves the receipt, money unchanged | Every quiet-check shopper sees no code | High | STEP 2b, `backfillReceipt` |
| 2 | Same callback twice | Double or changed data | High | `IS NULL` guard |
| 3 | Two at the same moment | Errors or double write | Medium | `FOR UPDATE` |
| 4 | Existing receipt not overwritten | Wrong proof of payment | High | controller guard and service guard |
| 5 | Safaricom does not confirm | A stranger could write a code | High | the `queryStkStatus` check before the save |
| 6 | Safaricom unreachable | Crash on callback | Medium | the `catch` around the query |
| 7 | Amount differs | Wrong payment labelled | High | GUARD 3 |
| 8 | Failed callback on a paid attempt | A paid order undone | High | `resultCode` guard |
| 9 | Other shop's callback | Cross-shop write (the worst bug) | Urgent | shop lock, RLS |
| 10 | Receipt used by another order | 500 error to Safaricom | Medium | the `23505` catch |
| 11 | Nothing sensitive in logs | Private data in logs | High | any `console` call added |
| 12 | The service alone | Guards lost if the route changes | High | `backfillReceipt` GUARD 2 |

## WHEN SOMETHING GOES WRONG
- **All tests fail with a connection error:** `DATABASE_URL` is missing or the test database is down.
- **Role errors on insert:** the database user must be `rahisisha_user`, never a superuser (a superuser ignores the shop lock).
- **One test fails after a code edit:** open the service or controller part named in the table above and compare with the guide.

## REUSE IN FUTURE PROJECTS
Copy `makePaidWithoutReceipt` and rename the tables for a booking-deposit app or a fee tracker; keep the cases "twice", "at once", "other shop", "amount differs", "already saved". First test to run: this file.

## IF YOU ONLY READ THIS PART
12 tests prove the code can only ever be saved once, from a confirmed payment, on the right shop, with no money moved.
