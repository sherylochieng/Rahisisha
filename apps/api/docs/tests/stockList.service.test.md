# stockList.service.test.js: tests for the Stock list rules

**FILE:** `apps/api/tests/stockList.service.test.js`   **Added in:** Week 30 Day 5, Batch C1

**RELATED FILES:** [stockList.service.test.js](../../tests/stockList.service.test.js) (code), [stockList.service.js](../../src/services/stockList.service.js) (what it tests) with guide [stockList.service.md](../src/services/stockList.service.md), sibling [stock.routes.test.md](stock.routes.test.md)

## WHAT THIS IS
6 fast tests of the pure function `shapeStockList` (no database). Run: `cd apps/api && npm test -- stockList.service` (expect 6 passed).

## HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence, find its row, see who is hurt, fix the urgent one first.

| Test says | Who is hurt if it fails | Urgency |
| --- | --- | --- |
| 1. product total is the sum of sizes, label from the total | owner told she has stock she does not (or the opposite) | high |
| 2. pill numbers count all, low, sold out | wrong numbers on the pills | high |
| 3. pills filter the list but never the numbers | numbers jump when she taps a pill | medium |
| 4. search is case-insensitive contains, % is plain text | search finds nothing, or everything | medium |
| 5. every size keeps its own number and label | cannot see which size is low | medium |
| 6. the answer is cut at the maximum | one giant page for a huge shop | low |

## WHEN SOMETHING GOES WRONG
Test 1 or 2 failing = a rule changed (check `stockLabel.js` and `shapeStockList`); they must agree with `stockSummary.service.js`.

## REUSE IN FUTURE PROJECTS
Copy the style: build rows by hand, call the pure function, compare with a hand-made answer.

## IF YOU ONLY READ THIS PART
Six pure tests pin the Stock list rules. They never touch a database.
