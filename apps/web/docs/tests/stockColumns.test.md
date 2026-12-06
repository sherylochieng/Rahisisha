# **apps/web/tests/stockColumns.test.mjs**: tests for the shared Stock grid

*(Week 30 Day 5, shared UI kit v1)*

**RELATED FILES**
- [apps/web/tests/stockColumns.test.mjs](../../tests/stockColumns.test.mjs): the tests.
- [apps/web/src/lib/stockColumns.js](../../src/lib/stockColumns.js): code under test; guide: [stockColumns.md](../src/lib/stockColumns.md).
- [apps/web/src/components/shared/ColumnHeaderBar.js](../../src/components/shared/ColumnHeaderBar.js) and [StockRow.js](../../src/components/owner/StockRow.js): the two users of the grid.

## HOW TO RUN
`cd apps/web` then `node --test tests/stockColumns.test.mjs`. Expect **3 passed**.

## THE TESTS (read the name as a sentence)
| # | Test | REAL LIFE: who is hurt if it fails |
|---|---|---|
| 1 | there is one title for every grid column | Every title sits over the wrong cell; the owner reads "Status" over the stock number |
| 2 | the grid is one complete class string that starts at sm | Tailwind drops the grid, so the rows stack and the bar misaligns |
| 3 | only the last title is right-aligned and every title has a unique key | Actions drifts left of its buttons, or React warns about duplicate keys |

## How to use this when a test fails
Read the name as a sentence; find its row. Test 1 is the important one: you changed the number of columns in `STOCK_GRID` or in `STOCK_COLUMNS` but not the other. Make both lists the same length, then check the page in the browser.

| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Test 1 fails | A column was added or removed on one side only | `stockColumns.js` | Change both |
| Test 2 fails on `sm:grid` | The breakpoint prefix was changed | the grid string | Keep `sm:`; ColumnHeaderBar relies on it |

## REUSE IN FUTURE PROJECTS
Any list with a title bar (a school fees list, a salon bookings list): copy the test with the file and change the expected titles.

## IF YOU ONLY READ THIS PART
`node --test tests/stockColumns.test.mjs` -> 3 passed. Titles and grid columns must always be the same count.
