# profit.shape.test.js: pure tests of the profit arithmetic

**File:** `apps/api/tests/profit.shape.test.js`   **Guide:** `apps/api/docs/tests/profit.shape.test.md`   **Added:** Week 30 Day 7 (Batch C3)

**RELATED FILES**
- [profit.shape.test.js](../../tests/profit.shape.test.js): the tests
- [profit.service.js](../../src/services/profit.service.js) and [guide](../src/services/profit.service.md): `shapeProfit`
- [profit.happy-path.test.md](profit.happy-path.test.md): the same promises through the database

## WHY THIS FILE EXISTS
`shapeProfit` does all the profit arithmetic. These tests need no database, so they are fast and pin every rule.

## HOW TO RUN
`cd apps/api` then `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/profit.shape.test.js`. Expect 9 passing.

## HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence, find its row, see who is hurt.
| Test | Who is hurt if it fails | Urgency | Fix first |
|---|---|---|---|
| 1. one costed product | every owner: wrong profit or margin | high | `shapeProfit` totals |
| 2. no costed sales: null margin | new owners see "0%" instead of "no cost yet" | high | margin line |
| 3. no rows | shops with no sales crash or show junk | medium | empty case |
| 4. partly costed product | profit overstated or a product hidden | high | `missing` rule |
| 5. ranked by profit | the wrong product shown as best | high | sort |
| 6. limit cuts list not totals | Overview total changes with the limit | medium | `slice` |
| 7. a loss is negative | losses hidden | medium | do not clamp at 0 |
| 8. text numbers | sums become text joins ("1"+"2") | high | `Number()` |
| 9. costed equals sold | a fully costed product wrongly flagged | low | `missing` rule |

## IF YOU ONLY READ THIS PART
Tests 2 and 4 protect the honesty rule: no cost is never a zero cost.
