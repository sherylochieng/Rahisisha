**FILE: apps/api/tests/stockValueParams.test.js** (Week 31 Day 2)

RELATED FILES: [stockValueParams.test.js](../../tests/stockValueParams.test.js), [stockValueParams.md](../src/services/stockValueParams.md).

## WHAT THIS IS
Four pure tests for the address words of Money in stock.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockValueParams.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 defaults | The page opens in a strange order | Low |
| 2 sort allow-list | A made-up sort word reaches SQL | Urgent |
| 3 page | A typed page word crashes the page | Medium |
| 4 search and category | A giant word reaches the database | Medium |

## WHEN SOMETHING GOES WRONG
Test 2 failing means the allow-list was loosened: fix stockValueParams.js first.

## IF YOU ONLY READ THIS PART
Test 2 protects the database.
