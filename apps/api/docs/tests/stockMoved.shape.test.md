**FILE: apps/api/tests/stockMoved.shape.test.js** (Week 31 Day 2)

RELATED FILES: [stockMoved.shape.test.js](../../tests/stockMoved.shape.test.js), [stockMoved.service.md](../src/services/stockMoved.service.md), [stockMovements.service.md](../src/services/stockMovements.service.md).

## WHAT THIS IS
Four pure tests of how rows become items, and of the reason lists.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockMoved.shape.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 plain numbers | The page shows text instead of numbers | Medium |
| 2 negative count | A shelf with fewer items shows a plus | High |
| 3 no rows | An empty shop crashes | Medium |
| 4 reasons | A new reason counts nowhere and losses go missing | High |

## WHEN SOMETHING GOES WRONG
Test 4 failing after adding a reason: place it on purpose in HAND_REDUCE_REASONS or the count bucket.

## IF YOU ONLY READ THIS PART
Test 4 stops a new reason from silently vanishing.
