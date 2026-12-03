# salesView.test.mjs: tests for the Overview and Sales rules

**FILE:** `apps/web/tests/salesView.test.mjs`   **Added in:** Week 30 Day 5

**RELATED FILES:** [salesView.test.mjs](../../tests/salesView.test.mjs) (code), [salesView.js](../../src/lib/salesView.js) (what it tests), guide [salesView.md](../src/lib/salesView.md)

## WHAT THIS IS
11 plain `node --test` tests (no browser, no network) that pin down the words and bar maths. Run: `node --test tests/salesView.test.mjs`.

## HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence, find it below, see who is hurt, fix that first.

| Test says | Who is hurt if it fails | Urgency |
| --- | --- | --- |
| 1. no period means Last 7 days; bad words ignored | an owner who edits the address sees an error | medium |
| 2. default tab is plain /sales, others carry the word | bookmarks and links break | low |
| 3. kes drops .00 and keeps real cents | owner reads a wrong amount | high |
| 4. moreThanYesterday says more, less, same or nothing yet | owner told sales rose when they fell | high |
| 5. percentVersusBefore handles up, down, same, no history, nothing | page crashes (divide by zero) on a new shop | high |
| 6. barView scales to the best day, weekday labels | chart looks wrong or empty | medium |
| 7. barView long list labels day of month sparsely | labels crowd on a phone | medium |
| 8. bestDay names the weekday, null when nothing sold | wrong "Best day" | medium |
| 9. customersView explains an empty and a busy shop | confusing Customers card | low |
| 10. waiting sentences calm at zero, singular at one | clumsy words | low |
| 11. adviceItems lists only what needs the owner, with links | wrong restock links | medium |

## WHEN SOMETHING GOES WRONG
A failure naming a weekday means the time zone leaked in (check `Date.UTC`). A failure on a link means `productsHref` changed.

## REUSE IN FUTURE PROJECTS
Copy the style: one tiny test per rule, names that read like sentences, real numbers from your own shop.

## IF YOU ONLY READ THIS PART
All 11 pass = the words and bars are right. Money tests first.

## UPDATE (Week 30 Day 5, Selling slowly)
Test 12 added: slowSellersView links each product to its edit page, flags the ones with 0 sold, and treats a missing number as 0. Test 11 now expects the not-sold line to link to #selling-slowly with the button See the list. The file now has 12 tests.

## UPDATE (Week 30 Day 5, Selling slowly)
Test 12 added: slowSellersView links each product to the Products list searched for its name, flags the ones with 0 sold, and treats a missing number as 0. Test 13 added: bestSellerHref searches the Products list for the product name and encodes odd characters. Test 11 now expects the not-sold line to link to #selling-slowly with the button See the list. The file now has 13 tests.
