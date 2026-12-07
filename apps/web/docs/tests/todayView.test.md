# **apps/web/tests/todayView.test.mjs**: checks the Today page words, tiles, rows and links

*(Week 31 Day 1, the "Needs you today" page, web part)*

**RELATED FILES**
- [todayView.test.mjs](../../tests/todayView.test.mjs): the tests. [todayView.md](../src/lib/todayView.md): the rules tested. [today.service.md](../../../api/docs/src/services/today.service.md): the API item shapes copied into the test.

## WHAT THIS IS
18 plain `node --test` checks, no browser. Run: `cd apps/web && node --test tests/todayView.test.mjs`.

## WHY IT EXISTS, WHY IMPORTANT, DANGER
The words and links are rules: a wrong link opens the wrong order, a wrong badge makes the menu useless. The tests pin words, tones and links, not looks; look at the page by eye too.

## HOW TO USE THIS WHEN A TEST FAILS
| # | Test says | Who is hurt | Urgency | Fix first |
|---|---|---|---|---|
| 1 | parseFilter accepts five, else all | a typo breaks the page | medium | `parseFilter` |
| 2 | todayHref | tile opens the wrong address | medium | `todayHref` |
| 3 | five tiles with exact counts, one lit | wrong numbers on tiles | high | `todayTiles` |
| 4 | pack row opens that order | wrong order opened | highest | the `pack` builder |
| 5 | missing name reads Customer | "null" on screen | low | `i.customerName \|\| 'Customer'` |
| 6 | reply row quotes the message, opens Inbox | wrong place | medium | the `reply` builder |
| 7 | low rows: Low or Sold out, open Stock for the name | wrong restock link | medium | the `low` builder |
| 8 | cost row: profit unknown, opens Products | wrong link | medium | the `cost` builder |
| 9 | a filter keeps one kind; All keeps API order | tiles do not filter | high | `todayRows` |
| 10 | unknown kind skipped | a newer API crashes the page | high | `if (!build) continue` |
| 11 | unique keys | React warnings, jumpy list | low | the `key` line |
| 12 | subtitle words | confusing line | low | `todaySubtitle` |
| 13 | empty messages | unhelpful empty page | low | `todayEmpty` |
| 14 | shownNote only when capped | owner thinks 20 is everything | medium | `shownNote` |
| 15 | needYouLine null for zero | a "0 things need you" banner | medium | `needYouLine` |
| 16 | navBadge null, number, 99+ | a "0" badge or a huge number | medium | `navBadge` |
| 17 | every tone is in the theme | grey tag, meaning lost | medium | the tone name |
| 18 | no phone numbers | privacy leak | highest | never read `phone` |

## WHEN SOMETHING GOES WRONG
If you changed a word on purpose, change it in `todayView.js`, here and in the guide. Do not loosen a test just to pass it.

## IF YOU ONLY READ THIS PART
18 checks that the Today words and links are right and that nothing private appears.

---

## UPDATE (Week 31 Day 1): tests 19 to 34
*Added, nothing removed.* 19 to 22 parsing (good words kept, bad replaced, repeated words, category only where it applies, All ignores extras). 23 and 24 addresses. 25 tiles keep the search. 26 to 29 sort, pills, toolbar rules, placeholders. 30 "No matches" vs "all caught up". 31 and 32 narrowing and the All note. 33 web and API word lists match (a mismatch means a sort silently does nothing: fix first). 34 "No jobs" does not change Stock's "No products".

---

## UPDATE (Week 31 Day 1, All tile)
*Adjusted, nothing removed.* Tests 19, 22, 26, 27, 28 and 33 now expect the All words (sort `kind`, pills today/overdue/big, toolbar on All). New 35: addresses on All carry `newest` or a pill and leave the default out. Test 33 failing means the web and API words differ: a button would do nothing.

## UPDATE (Week 31 Day 2, Add costs)
Test 8 now expects the cost row to open `/costs` (it used to expect Products searched by name). Real life if it fails: the Missing costs row opens the wrong page.
