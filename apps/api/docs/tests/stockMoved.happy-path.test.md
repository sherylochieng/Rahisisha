**FILE: apps/api/tests/stockMoved.happy-path.test.js** (Week 31 Day 2)

RELATED FILES: [stockMoved.happy-path.test.js](../../tests/stockMoved.happy-path.test.js), [stockMoved.service.md](../src/services/stockMoved.service.md), [stockMoved.controller.md](../src/controllers/stockMoved.controller.md).

## WHAT THIS IS
Ten tests on a real database.

## THE DATA (shop StockMoved)
Floral dress: +24 (5 days ago), sale -31 (3), damaged -1 (2), and +100 (40, too old). Kitenge top: +30 and sale -18 (10), returned to supplier -1 and stock count -1 (1). Gamma bag: first count +10 (3), sale -6 (2), stock count -1 and no-reason -1 (1), a release +2 (ignored).

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockMoved.happy-path.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 totals 30 days | The big numbers are wrong | Urgent |
| 2 7 days | A short period includes old movements | High |
| 3 old rows | Very old stock changes inflate the numbers | High |
| 4 reasons | The owner is shown the wrong reasons | Medium |
| 5 release and first count | Holds are counted as stock, or first counts vanish | High |
| 6 sorting | The wrong product is on top | Low |
| 7 search keeps totals | Totals change when you search | High |
| 8 page past the end | An error instead of the last page | Low |
| 9 empty shop | New shops see an error | Medium |
| 10 unknown period | A made-up period asks for a huge scan | High |

Fix order: 1, 5, 2, 7 in stockMoved.service.js.

## WHEN SOMETHING GOES WRONG
Test 2 fails if the period window changed in salesPeriods.js.

## IF YOU ONLY READ THIS PART
Tests 1 and 5 prove every kind of movement lands in the right bucket.
