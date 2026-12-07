**FILE: apps/api/tests/stockValue.happy-path.test.js** (Week 31 Day 2)

RELATED FILES: [stockValue.happy-path.test.js](../../tests/stockValue.happy-path.test.js), [stockValue.service.md](../src/services/stockValue.service.md), [stockValue.controller.md](../src/controllers/stockValue.controller.md).

## WHAT THIS IS
Ten tests on a real database.

## THE DATA (shop StockValue)
Floral dress (sizes S 10 and M 8, cost 1,200, M price 3,000; sold 5 days ago). Kitenge top (M 10 cost 600, L 5 no cost; never sold). Gamma bag (2, no cost). Empty shoes (stock 0). Plain tee (no sizes).

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockValue.happy-path.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 totals | The big numbers are wrong | Urgent |
| 2 slow money | Money not moving is misreported | High |
| 3 zero stock left out | Sold-out items clutter the list | Medium |
| 4 sort by value | The wrong product is on top; size price ignored | High |
| 5 null cost | A product with no cost looks free | Urgent |
| 6 sort units and name | Sorting is broken | Low |
| 7 search keeps totals | Totals change when you search | High |
| 8 category menu | The menu is wrong | Low |
| 9 page past the end | An error instead of the last page | Low |
| 10 empty shop | New shops see an error | Medium |

Fix order: 1, 5, 4, 7 in stockValue.service.js.

## WHEN SOMETHING GOES WRONG
Test 2 fails if the 30-day window or the counted statuses changed.

## IF YOU ONLY READ THIS PART
Tests 1 and 5 protect the money numbers.
