# costPrice.test.mjs: tests for the cost rules

**File:** `apps/web/tests/costPrice.test.mjs`   **Guide:** `apps/web/docs/tests/costPrice.test.md`   **Added:** Week 30 Day 7 (Batch C2)

**RELATED FILES**
- [costPrice.test.mjs](../../tests/costPrice.test.mjs): the tests
- [costPrice.js](../../src/lib/costPrice.js) and [guide](../src/lib/costPrice.md): the rules under test
- [sizesTable.js](../../src/lib/sizesTable.js): save body, checks, server errors
- [optionsBuilder.js](../../src/lib/optionsBuilder.js): `setRowField`
- [variants.cost.test.md (API)](../../../api/docs/tests/variants.cost.test.md): the API side of the same promise

## WHY THIS FILE EXISTS / WHY IMPORTANT
The cost box decides what is SENT to the API. A mistake wipes costs, fakes a 0, or hides a typo that makes profit wrong, with no error anywhere.

## DANGER
Pure functions only. Looks are guarded by `costPriceLayout.test.mjs` and by eye. The API re-checks everything.

## HOW TO RUN
`cd apps/web` then `node --test tests/costPrice.test.mjs`. Expect 27 passing. The whole suite is `npm test` (671 passing with this batch).

## HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence. Find its row. See who is hurt and what to fix first. Fix the code, never the test, unless a rule was changed on purpose.

| Test (short) | Who is hurt if it fails | Urgency | Fix first |
|---|---|---|---|
| blank cost is not set, never 0 | every owner: fake huge profit | high | `costTextToCents` |
| a typed 0 is a real 0 | owners with free samples | low | `costTextToCents` |
| amounts become exact cents | all costs wrong by a factor | high | `kesToCents` use |
| not an amount is refused | wrong costs saved | high | `isCostText` |
| bigger than the database | save fails with a 400 | medium | `MAX_COST_CENTS` |
| profit 1500 / 900 | wrong profit sentence | medium | `profitInfo` |
| loss, zero, no sentence, formatting | confusing messages | low | `profitInfo`, `formatKes` |
| a size uses own cost else product | wrong cost per size | high | `rowCostText` |
| usual cost / ties | opened product shows wrong box | medium | `modeCostText` |
| not touched: costCents left OUT | costs wiped by a stock count | highest | `costPart` in sizesTable.js |
| touched: fills / own cost / blank clears | wrong costs saved | high | `sizesToBody`, `costPart` |
| plain product | one-kind products lose cost | medium | plain branch of `sizesToBody` |
| can only be saved with a row | cost sent with nowhere to go | medium | `costCanBeSaved` |
| setRowField marks touched | row cost typed but never saved | high | `setRowField` |
| reading a saved product back (4 tests) | boxes show wrong numbers | medium | `sizesFromApi` |
| validateSizes / server errors | typos not explained | medium | `validateSizes`, `serverErrorsToSizes` |

## MUTATION CHECKS DONE
Always-send costs (3 tests failed), blank becomes 0 (3), no touched flag in `setRowField` (1), box marked required (1). All were caught, then restored.

## REUSE IN FUTURE PROJECTS
Salon app or farm marketplace: copy with `costPrice.js` and rename the words. Keep every test.

## IF YOU ONLY READ THIS PART
The most important test is "not touched: costCents left OUT". If it fails, a stock count can erase owners' costs.
