# **apps/web/tests/salesProductsView.test.mjs**: checks the Sales page words and rules

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/web/tests/salesProductsView.test.mjs](../../tests/salesProductsView.test.mjs): the tests. [salesProductsView.md](../src/lib/salesProductsView.md): the file under test. [salesView.md](../src/lib/salesView.md): the All time tab.

## WHAT THIS IS / WHY
Sixteen plain `node --test` tests for the pure rules. Money words are checked here without a browser.

| # | Test | Who is hurt if it fails |
|---|---|---|
| 1, 2 | good address words kept, bad ones replaced; repeated and long words handled | the page breaks on an old link |
| 3 | tabs end with All time | the new tab is missing |
| 4, 5, 6 | page and API addresses keep the words and leave defaults out; tabs keep the search | lost search, long links |
| 7, 8 | costed row, "No cost yet", loss, partial cost | wrong or invented profit (urgent) |
| 9 | rows link to the Products list | dead rows |
| 10 | Profit tile (profit, dash, quiet line) | wrong tile (urgent) |
| 11 | missing cost note only when needed | missing or false warning |
| 12 | web sort words equal the API list | a sort silently does nothing |
| 13, 14 | bars title for All time; "No matches" vs "No sales yet" | confusing screen |
| 15 | All time says "Since your first sale" | a false percentage |
| 16 | five columns, Product first | misaligned table |

## HOW TO USE THIS WHEN A TEST FAILS
Read the name as a sentence, find its row, see who is hurt. 7, 8 and 10 first (money). 12 means the website and API disagree: compare the lists in [salesProductsView.md](../src/lib/salesProductsView.md) with the API params guide.

## LINE BY LINE
Each test calls one function with a hand-made example (like the API's `{ profitCents: 2160000, marginPercent: 35 }`) and checks the exact words (`assert.equal`, `deepEqual`). Test 12 imports the API params file and compares the two sort lists.

## REUSE
Copy for any view lib: one example per rule. Run: `node --test tests/salesProductsView.test.mjs`.

## IF YOU ONLY READ THIS PART
Sixteen tests guard the money words and address rules of the Sales page. 7, 8 and 10 are the most urgent.

## UPDATE (Week 31 Day 2, Add costs)
Test 11 now expects the missing-cost note link to be `/costs` (it used to be `/today?filter=cost`).
