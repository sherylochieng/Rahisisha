**FILE: apps/api/tests/customersParams.test.js** (Week 31 Day 2)

RELATED FILES: [customersParams.test.js](../../tests/customersParams.test.js), [customersParams.md](../src/services/customersParams.md).

## WHAT THIS IS
Six pure tests of the address words, the uuid check and the two day limits.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/customersParams.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 defaults | The page opens in a strange order | Low |
| 2 known words | A tile or the sort box shows the wrong list | Medium |
| 3 unknown words | A made-up word reaches the SQL sort | Urgent |
| 4 page and search | A typed page crashes, or a giant word reaches the database | Medium |
| 5 id check | A bad id causes a database error instead of a 404 | Medium |
| 6 day limits | Web and API disagree on new and gone quiet | High |

## WHEN SOMETHING GOES WRONG
Test 3 failing means an allow-list was loosened: fix customersParams.js first.

## IF YOU ONLY READ THIS PART
Test 3 protects the database; test 6 keeps web and API agreeing.
