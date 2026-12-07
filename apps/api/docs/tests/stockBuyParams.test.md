**FILE: apps/api/tests/stockBuyParams.test.js** (Week 31 Day 2)

RELATED FILES: [stockBuyParams.test.js](../../tests/stockBuyParams.test.js), [stockBuyParams.md](../src/services/stockBuyParams.md).

## WHAT THIS IS
Four pure tests of the one address word of What to buy.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockBuyParams.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 defaults | The tab opens on a strange list | Low |
| 2 known words | A pill shows the wrong list | Medium |
| 3 unknown words | A typed word breaks the page | Medium |
| 4 repeated word | A doubled word breaks the page | Low |

## WHEN SOMETHING GOES WRONG
Test 2 failing after adding a pill: add the word to STOCK_BUY_FILTERS and the service.

## IF YOU ONLY READ THIS PART
The filter is always all, out or low.
