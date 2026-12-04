**FILE: apps/web/tests/stockView.test.mjs** (Week 30 Day 5, Batch C1)

## RELATED FILES
- [apps/web/tests/stockView.test.mjs](../../tests/stockView.test.mjs) (the tests)
- [apps/web/src/lib/stockView.js](../../src/lib/stockView.js) and [its guide](../src/lib/stockView.md) (what is tested)
- [apps/web/src/hooks/useAddStock.js](../../src/hooks/useAddStock.js) and [useStockHistory.js](../../src/hooks/useStockHistory.js) (thin shells over these rules)

## WHAT THIS IS
11 plain `node --test` tests (no browser, no database) of the pure rules behind the Stock page. Run: `node --test tests/stockView.test.mjs`.

## REAL LIFE per test (who is hurt if it fails)
| # | Test | Who is hurt if it fails |
|---|------|-------------------------|
| 1 | parseStockParams keeps a good pill, ignores a bad one, trims and cuts the search | An odd address gives an error page instead of the list |
| 2 | stockHref builds short clean addresses | A pill link opens the wrong list or a messy address |
| 3 | pillText shows the number, never NaN | Pills read "Sold out NaN" |
| 4 | stockWords maps labels to words and tones | A sold-out item shows green "In stock"; she misses a restock |
| 5 | sizesSummary lists named sizes, empty for one number | Row shows "undefined 3" |
| 6 | variantChoices words each size | The size box is blank or confusing |
| 7 | checkAddQuantity accepts 1 to 100,000 | A typo adds 0 or 1,000,000 |
| 8 | afterAddText says where stock goes, warns at limit | She cannot see the result before saving |
| 9 | historyView signs the number and names each kind | A sale looks like an arrival |
| 10 | historyView shows Nairobi time | A sale at 17:20 shows as 14:20 |
| 11 | historyView copes with missing and unknown values | History page crashes on an old row |

## How to use this when a test fails
1. Read the test name as a sentence: "stockHref builds short, clean addresses".
2. Find its row above: who is affected and how urgent. Tests 4, 7, 9 touch stock numbers (fix first); 1-3, 5-6 are cosmetic.
3. Open [stockView.js](../../src/lib/stockView.js), find the function named in the test, compare with the expected value the test prints.
4. Fix the function, re-run the file, then the whole web suite (`node --test tests/*.test.mjs`).

## IF YOU ONLY READ THIS PART
All 11 test only pure functions; a failure always points to one function in stockView.js.

## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The file now holds **18** tests (11 from Batch C1, 7 added). Tests 1 and 3 were adjusted because `parseStockParams` returns more fields and there are four pills now. New tests 12 to 18 cover: the sort list and default, parsing page, sort and category, `stockHref` leaving out defaults, the Not counted words, `inStockCount`, `stockNumberText` and `lastAddedText`, `initialOf` and `recentView`, and `checkCountQuantity`.
How to use when one fails: read the name as a sentence; an owner seeing the wrong number or a link that loses her search is the real harm. Fix `stockView.js` first, then the page.


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The file now holds **18** tests (11 from Batch C1, 7 added). Tests 1 and 3 were adjusted because `parseStockParams` returns more fields and there are four pills now. New tests 12 to 18 cover: the sort list and default, parsing page, sort and category, `stockHref` leaving out defaults, the Not counted words, `inStockCount`, `stockNumberText` and `lastAddedText`, `initialOf` and `recentView`, and `checkCountQuantity`.
How to use when one fails: read the name as a sentence; an owner seeing the wrong number or a link that loses her search is the real harm. Fix `stockView.js` first, then the page.


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The file now holds **19** tests (11 from Batch C1, 8 added). Tests 1 and 3 were adjusted because `parseStockParams` returns more fields and there are four pills now. New tests 12 to 18 cover: the sort list and default, parsing page, sort and category, `stockHref` leaving out defaults, the Not counted words, `inStockCount`, `stockNumberText` and `lastAddedText`, `initialOf` and `recentView`, and `checkCountQuantity`, and `recentSummary` (test 19: counts only today in Nairobi time, names the newest change).
How to use when one fails: read the name as a sentence; an owner seeing the wrong number or a link that loses her search is the real harm. Fix `stockView.js` first, then the page.


## UPDATE (Week 30 Day 5, Batch C1b: Stock list v2)
The file now holds **19** tests (11 from Batch C1, 8 added). Tests 1 and 3 were adjusted because `parseStockParams` returns more fields and there are four pills now. New tests 12 to 18 cover: the sort list and default, parsing page, sort and category, `stockHref` leaving out defaults, the Not counted words, `inStockCount`, `stockNumberText` and `lastAddedText`, `initialOf` and `recentView`, and `checkCountQuantity`, and `recentSummary` (test 19: counts only today in Nairobi time, names the newest change).
How to use when one fails: read the name as a sentence; an owner seeing the wrong number or a link that loses her search is the real harm. Fix `stockView.js` first, then the page.

