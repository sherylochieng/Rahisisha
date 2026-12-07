**FILE: apps/api/tests/costsParams.test.js** (Week 31 Day 2)

RELATED FILES: [costsParams.test.js](../../tests/costsParams.test.js), [costsParams.md](../src/services/costsParams.md).

## WHAT THIS IS
Nine plain tests, no database, for the request checks of Add costs.

## WHY IT EXISTS
A bad cost ruins profit silently; these tests make each rule loud.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/costsParams.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1, 2 page | A typed page word crashes or shows the wrong page | Low |
| 3 good list | Every save from the page is refused | High |
| 4 backfill | A forgetful client rewrites past sales | High |
| 5 limits | One request could lock the database | High |
| 6 bad cost | Negative or decimal costs make profit lie | High |
| 7 zero and top | Free items or big prices wrongly refused | Medium |
| 8 names | Blank names can never match a product | Medium |
| 9 duplicates | Two costs fight for one product | Medium |

Read the name as a sentence, find its row, fix the matching rule in costsParams.js first.

## WHEN SOMETHING GOES WRONG
A failure after editing `MAX_COST_CENTS`: change test 6 and 7 together and keep the web twin equal.

## IF YOU ONLY READ THIS PART
Red 3 to 6 means saves are broken or unsafe: fix before anything else.
