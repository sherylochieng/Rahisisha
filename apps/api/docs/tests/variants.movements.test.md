# variants.movements.test.js: the product form writes the stock history

**FILE:** `apps/api/tests/variants.movements.test.js`   **Added in:** Week 30 Day 5, Batch C1

**RELATED FILES:** [variants.movements.test.js](../../tests/variants.movements.test.js) (code), [variants.service.js](../../src/services/variants.service.js) (the hook it tests), [stockMovements.service.js](../../src/services/stockMovements.service.js), [stockPageKit.js](../../tests/helpers/stockPageKit.js), siblings [stock.routes.test.md](stock.routes.test.md)

## WHAT THIS IS
5 tests proving that saving sizes and stock in the product form writes the right history lines. Run: `cd apps/api && npm test -- variants.movements` (expect 5 passed).

## HOW TO USE THIS WHEN A TEST FAILS
| Test says | Who is hurt if it fails | Urgency |
| --- | --- | --- |
| 1. new sizes with stock write their starting stock | history starts with a hole | high |
| 2. changing a number writes the difference (+4, -2) | "why is it 5?" has no answer | high |
| 3. an unchanged save and a size at 0 write nothing | noise in the history | low |
| 4. removing a size keeps its earlier lines | the past is rewritten | medium |
| 5. each line says which size it belongs to | owner cannot tell M from L | medium |

## WHEN SOMETHING GOES WRONG
Test 1 or 2 failing = the hook in `replaceVariants` was removed or changed. Test 3 failing = a line is written for a zero change (`recordMovement` should skip zero).

## REUSE IN FUTURE PROJECTS
Whenever a form changes a counter, test that the change is recorded and that a no-change save records nothing.

## IF YOU ONLY READ THIS PART
The product form must leave a line for every real stock change, and none for a non-change.
