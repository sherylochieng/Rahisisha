# **apps/web/tests/salesLayout.test.mjs**: checks the Sales page stays wired correctly

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/web/tests/salesLayout.test.mjs](../../tests/salesLayout.test.mjs): the tests. [sales.page.md](../src/app/sales.page.md), [SalesToolbar.md](../src/components/owner/SalesToolbar.md), [SalesProductRow.md](../src/components/owner/SalesProductRow.md), [sales.loading.md](../src/app/sales.loading.md): the files read.

## WHAT THIS IS / WHY
Eleven tests that read the source files (without comment lines) and check layout rules that pure functions cannot prove.

| # | Test | Who is hurt if it fails |
|---|---|---|
| 1 | the page asks both API calls, swallows no error, is a server page | she sees a calm page of zeros when the API failed (urgent) |
| 2 | every address word goes through `parseSalesPageParams` | a typed word reaches the API |
| 3 | shared kit used, four tiles incl. Profit | page drifts from the shared look |
| 4 | a row is one link | phone taps break |
| 5 | toolbar is client, replaces the address, back to page 1 | stuck on a page that no longer exists |
| 6 | shared search, category and sort controls | copies drift |
| 7 | tabs are links that keep the search | lost search |
| 8 | page numbers keep the words | page 2 loses the sort |
| 9 | the missing cost note and its link are drawn | she is not told profit is incomplete |
| 10 | Selling slowly keeps its id; What to do only when needed | the What to do button stops jumping |
| 11 | loading placeholder with four tiles | blank or jumpy loading |

## HOW TO USE THIS WHEN A TEST FAILS
Find the row; open the named file; compare with the rule in its guide. 1 and 4 first.

## LINE BY LINE
`code()` reads a file and drops whole-line comments, so a comment mentioning `.catch(` cannot fool a test. Each test uses `assert.match` or `doesNotMatch` on the text.

## REUSE
Copy for any page: read the source, assert the few rules that must never change. Run: `node --test tests/salesLayout.test.mjs`.

## IF YOU ONLY READ THIS PART
Eleven tests keep the Sales page loud on errors, consistent with the shared kit and safe on phones.

---

## UPDATE (Week 31 Day 1, same day)
*Added.* Test 3 also expects `<BestSellers`. New 12: Best sellers is on the page with its money, beside Selling slowly (the owner wants both lists). New 13: a button pointing to a place on this page is a plain anchor and the target shows a ring (the "See the list" jump). If 13 fails, that button may stop scrolling.
