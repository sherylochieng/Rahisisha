# stockReservation.service.test.js: holds, release, confirm and locks

**FILE:** `apps/api/tests/stockReservation.service.test.js`   **Added in:** Week 30 Day 3, Batch 2
**RELATED FILES:** Code under test: [stockReservation.service.js](../../src/services/stockReservation.service.js) ([guide](../src/services/stockReservation.service.md)) · The test: [stockReservation.service.test.js](../../tests/stockReservation.service.test.js) · Kit: [stockKit.js](../../tests/helpers/stockKit.js) ([guide](helpers/stockKit.md)) · [ADR-0004](../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
Proves the heart of safe stock against the real database.

## 2. WHY IMPORTANT
This is the file that fails first if overselling becomes possible.

## 3. DANGER IF YOU OMIT IT
The rules it protects can be broken by a later edit and nobody notices until a real shopper or a real payment is affected.

## 4. WHAT IT SOLVES
Proves each rule below, with the real database where the danger is in the SQL.

## 5. SYSTEM DESIGN PRINCIPLE
Tests are the written rules. Each test has ONE reason to fail, and a name that says what broke.

## 6. RULES
Every test makes its own shop (`makeTenant`), cleans up, and never depends on another test.

## 7. PRACTICAL EXAMPLE
Test 19 is two shoppers paying for the last dress at the same second.

## 8. DECISIONS
Real database for anything about stock, holds, locks or payments (mocks would hide the SQL). Pure checks stay without a database so they run fast.

## 9. WHERE USED
`npm test -- stockReservation.service` and the full `npm test`.

## 10. TRADEOFFS
+ Catches the dangerous mistakes early. - Database tests are slower than pure ones.

## 11. HOW TO USE
Run: `cd apps/api; npm test -- stockReservation.service`  

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| 19 | Atomic guard removed | `confirmOrderStock` UPDATE `AND stock >= $2` | Restore (mutation M1) |
| 20 | `FOR UPDATE` removed | `readLineAvailability` | Restore (mutation M2) |
| 15 | Release ignores a second payment | `releaseOrderHold` | Restore (M8) |
| 2 or 11 | Expiry ignored | `heldQtySql` | Restore (M7) |
| Hang | Open transaction | `stockKit.withLock` | ROLLBACK in finally |

## 13. REUSE IN FUTURE PROJECTS
Any booking system: seats, rooms, slots.

## LINE BY LINE: THE TESTS
| Test | What it proves |
|---|---|
| 1 | A live hold is taken off what others can buy |
| 2 | An expired hold no longer counts |
| 3 | Released and confirmed holds do not count |
| 4 | An order ignores its own hold when it checks itself |
| 5 | Empty list asks nothing |
| 6 | A short size is reported |
| 7 | placeHolds writes a pending hold lasting about 5 minutes |
| 8 | Placing again extends the same hold |
| 9 | A line with no size row is not held |
| 10 | The database refuses a duplicate pending hold |
| 11 | expireStaleHolds marks only the finished holds |
| 12 | An expired hold is renewed if stock is free |
| 13 | Not renewed if someone else holds the last one |
| 14 | Failed payment releases hold; stock unchanged |
| 15 | Hold kept while another payment is pending |
| 16 | Confirm lowers stock, logs a sale, confirms the hold |
| 17 | Short stock is flagged, never negative, never throws |
| 18 | An order with no tracked lines changes nothing |
| 19 | Two payments for the last item: one wins, one flagged |
| 20 | A second check waits until the first finishes (the row lock) |


---
## ADDED AFTER CI (Week 30 Day 3): test 21
| Test | What it proves |
|---|---|
| 21 | A check that waited for the lock sees the hold saved by the one before it. Wanjiru locks and saves her hold, Achieng starts and waits, Wanjiru commits, and Achieng must be refused. It fails on the old code every time. Total in this file: 21. |
