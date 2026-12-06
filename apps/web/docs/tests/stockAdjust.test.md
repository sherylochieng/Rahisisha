# **apps/web/tests/stockAdjust.test.mjs**: tests for the Update stock rules

*(Week 30 Day 5, Batch C1c web)*

**RELATED FILES**
- [apps/web/tests/stockAdjust.test.mjs](../../tests/stockAdjust.test.mjs): the tests.
- [apps/web/src/lib/stockAdjust.js](../../src/lib/stockAdjust.js): the code under test; guide: [stockAdjust.md](../src/lib/stockAdjust.md).
- [apps/web/src/lib/stockView.js](../../src/lib/stockView.js): `historyView`/`recentView` (test 9); guide: [stockView.md](../src/lib/stockView.md).
- [apps/web/tests/stockView.test.mjs](../../tests/stockView.test.mjs): the older stock tests; guide: [stockView.test.md](./stockView.test.md).
- [apps/api/src/services/stockMovements.service.js](../../../api/src/services/stockMovements.service.js): read as text by test 2.

## WHY THIS FILE EXISTS
Add, Reduce and Count rules, the preview and the history tags are plain functions. These tests pin them with no browser and no database.

## HOW TO RUN
`cd apps/web` then `node --test tests/stockAdjust.test.mjs`. Expect **9 passed**. The whole web suite: `node --test "tests/*.test.mjs"` (614 passed with this batch).

## THE TESTS (read the name as a sentence)
| # | Test | REAL LIFE: who is hurt if it fails |
|---|---|---|
| 1 | the tabs are Add stock, Reduce stock, Count stock and each has its own words | You see the wrong question ("how many arrived?" on Reduce) and type a number for the wrong job |
| 2 | the reasons are the five the API allows and the API file lists the same words | Reduce stock answers 400 for every shop |
| 3 | Add: 1 to 100,000, total may not pass 100,000 | A typo adds a million items to the shop |
| 4 | Reduce: never more than you have, with the exact sentence | Stock could look negative, or you read a different sentence from the API's |
| 5 | Count: 0 is allowed, top is 100,000 | You cannot record "the shelf is empty" |
| 6 | the preview shows now and after for each tab and stays quiet when empty | You save without seeing the result, or get red words before typing |
| 7 | movementTag names and colours every kind of line | You read "Sold" for something you reduced by hand |
| 8 | an old first-count line reads First count | Old shops show a confusing "Stock corrected" for their first count |
| 9 | historyView and recentView carry the tag and hide the repeated note | The same sentence shows twice, or the tag is missing in History |

## How to use this when a test fails
1. Read the test name as a sentence. 2. Find its row. 3. See who is affected. 4. Urgent ones: 2 (Reduce broken for all shops), 4 (wrong stock), 3 (wild numbers). Lower: 7, 8, 9 (reading only). 5. Fix `stockAdjust.js` first, then `stockView.js`.

| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Test 2 fails "API list is missing X" | A reason was added on one side only | `REDUCE_REASONS` here and in the API service | Add it to both; run API `stockReasons` test |
| Test 2 cannot read the API file | Folder layout changed | the path in the test | Fix the path |
| Test 9 fails on `detail` | `historyView` note rule changed | `stockView.js` | Restore: hide only "First stock count" |

## REUSE IN FUTURE PROJECTS
Copy the file into any project that has stock; change the words and delete test 2's API read. Example: a farm app keeps tests 3 to 7 and swaps the reason words.

## IF YOU ONLY READ THIS PART
`node --test tests/stockAdjust.test.mjs` → 9 passed. Tests 2 and 4 matter most.
