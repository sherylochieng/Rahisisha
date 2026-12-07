**FILE: apps/api/tests/costs.happy-path.test.js** (Week 31 Day 2)

RELATED FILES: [costs.happy-path.test.js](../../tests/costs.happy-path.test.js), [costs.service.md](../src/services/costs.service.md), [costs.controller.md](../src/controllers/costs.controller.md).

## WHAT THIS IS
Eleven tests on a real database for the list and the save.

## THE DATA (shop CostsHappy)
Floral dress (sizes S and M, no cost): delivered 2, paid 1, created 5 (not counted). Kitenge top (size cost 90000): delivered 3 with cost 90000, delivered 1 without. Gamma bag (no product): delivered 1.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/costs.happy-path.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 list | The owner sees the wrong products or order | High |
| 2 unpaid | Unpaid orders inflate units | Medium |
| 3 page past end | Empty page after filling the last product | Low |
| 4 empty shop | New shops see an error | Medium |
| 5 bad body | Bad numbers reach the database | High |
| 6 future only | Choosing future only still rewrites the past | High |
| 7 backfill | Profit does not appear after saving | High |
| 8 never overwrite | Careful costs are replaced by quick guesses | Urgent |
| 9 twice | A double tap changes things twice | Medium |
| 10 gone from list | Filled products stay on the list | Low |
| 11 unknown name | One odd name breaks a whole save | Medium |

Fix order: 8, 7, 6, 5, then the rest, in `costs.service.js` (look at the `cost_cents IS NULL` guards first).

## WHEN SOMETHING GOES WRONG
Test 7 profit not above 0: the Sales profit reads only lines with a cost, so check the backfill UPDATE and the status list.

## IF YOU ONLY READ THIS PART
Tests 6 to 9 prove the save is safe: fills blanks only, optional backfill, repeatable.
