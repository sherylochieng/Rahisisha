**FILE: apps/api/tests/stockValue.shape.test.js** (Week 31 Day 2)

RELATED FILES: [stockValue.shape.test.js](../../tests/stockValue.shape.test.js), [stockValue.service.md](../src/services/stockValue.service.md).

## WHAT THIS IS
Four pure tests of how rows become items.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockValue.shape.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 fully costed | The owner sees the wrong money | High |
| 2 no cost is null | A product with no cost looks free (KES 0) | Urgent |
| 3 partly costed | Missing units are not reported | High |
| 4 no rows | An empty shop crashes | Medium |

## WHEN SOMETHING GOES WRONG
Fix `shapeStockValue` in stockValue.service.js.

## IF YOU ONLY READ THIS PART
Test 2 keeps the value honest.
