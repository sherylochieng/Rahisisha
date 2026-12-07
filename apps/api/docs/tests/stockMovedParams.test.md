**FILE: apps/api/tests/stockMovedParams.test.js** (Week 31 Day 2)

RELATED FILES: [stockMovedParams.test.js](../../tests/stockMovedParams.test.js), [stockMovedParams.md](../src/services/stockMovedParams.md).

## WHAT THIS IS
Five pure tests for the address words of What moved.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stockMovedParams.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 defaults | The page opens on a strange period or order | Low |
| 2 period allow-list | An "all time" scan of the whole stock book could be asked for | High |
| 3 sort allow-list | A made-up sort word reaches SQL | Urgent |
| 4 page | A typed page word crashes the page | Medium |
| 5 search and category | A giant word reaches the database | Medium |

## WHEN SOMETHING GOES WRONG
Test 3 failing means the allow-list was loosened: fix stockMovedParams.js first.

## IF YOU ONLY READ THIS PART
Tests 2 and 3 protect the database.
