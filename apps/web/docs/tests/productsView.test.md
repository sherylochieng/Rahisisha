# productsView.test.mjs: the rulebook of the Products page: addresses, pills, attention lines, row words

**FILE:** `apps/web/tests/productsView.test.mjs`   **Added in:** Week 30 Day 3, Products page, step 2a   **Tests:** 23
**RELATED FILES:** [productsView.test.md](productsView.test.md) (its guide) · [productsView.js](../../src/lib/productsView.js) (the file under test) · [package.json](../../package.json) (npm test runs node --test)

## 1. WHY THIS FILE EXISTS
Pins down every rule of the Products page (reading the address, the pills and their counts, the attention box, the words in each row, the save bodies of the two switches) so a change to one rule can never silently change what the owner sees or what buyers can see.

## 2. WHY IMPORTANT
The page decides what the owner believes is visible to buyers and what is low in stock. A wrong rule here is a wrong shop window.

## 3. DANGER
Without it, a changed filter word would send the API a word it refuses (error page), or a switch could save the wrong status and hide a product from buyers while the screen says it is visible.

## 4. WHAT IT SOLVES
23 checks, one sentence each: an empty address gives no filters at all; every allowed word is kept; words that are not allowed are ignored, not errors; a word sent twice (an array) is ignored ...

## 5. SYSTEM DESIGN PRINCIPLE
Test the pure rules once, instantly, with plain data (functional core): no browser, no network, no database.

## 6. RULES
Plain `node --test`; imports end in .js; each test has a REAL LIFE comment; fixtures have a WHAT THIS IS comment.

## 7. PRACTICAL EXAMPLE
rowView({ status:'active', stock_label:'out' ... }).stock.word must equal 'Sold out'.

## 8. DECISIONS
Tests read like sentences so a failure explains itself. Pure data, no network.

## 9. WHERE USED
`npm test` in apps/web, and CI.

## 10. TRADEOFFS
+ Instant and exact. - Does not draw the screen (the page build does that).

## 11. HOW TO USE
cd apps/web ; node --test tests/productsView.test.mjs   (or npm test for the whole suite)

## 12. HOW TO USE THIS WHEN A TEST FAILS
1. Read the test name as a sentence. 2. Find its row below. 3. See who is affected and fix the rule in `lib/productsView.js` first. Change one rule in productsView.js, run this file, and read which sentence fails.

| Test | Real life: who is hurt if it fails |
|---|---|
| 1. an empty address gives no filters at all | the page opens with a clean address; nothing may be invented. |
| 2. every allowed word is kept | every pill the owner taps must come back as the same word when the page reloads. |
| 3. words that are not allowed are ignored, not errors | someone edits the address by hand or follows an old link; the page must not break. |
| 4. a word sent twice (an array) is ignored | ?show=a&show=b arrives as an array; we do not guess which one was meant. |
| 5. the search is trimmed, cut to the API limit, and blank means no search | a trailing space after the name must not hide the product; a very long search must not reach the API (which would refuse it with a 400 and show an error page). |
| 6. the API query carries the page size and every chosen filter | the list call must always ask for a page of 20 and carry every filter. |
| 7. shopQuery without the new filters writes exactly what it always did | the shop page's own addresses must not change because the Products page got filters. |
| 8. productsHref keeps filters and search, and still works with no arguments | the "Next page" and category buttons must keep the chosen pill and the search. |
| 9. a pill keeps the category and search and drops the page | tapping a pill with a search typed must keep the search, but leave page 2 behind. |
| 10. exactly the pill that matches the address is lit | the owner must see which pill she is on, and only one. |
| 11. mixed filters light no pill | an address that mixes two filters by hand lights nothing rather than lying. |
| 12. pills show the API counts, or nothing when the counts did not load | the number on each pill is the number the API counted; a missing summary shows no number. |
| 13. attention lines appear only for counts above zero, in order | the "Needs your attention" box lists only real problems, worst first. |
| 14. each attention button opens the matching filter | the button in the box must open exactly the list the number talks about. |
| 15. the attention sentences use the right singular and plural | "1 product has no stock count" and "3 products have" read correctly. |
| 16. a product never counted says Stock not counted, not Sold out | a product never counted must not be called "sold out" (buyers would stop seeing it). |
| 17. stock words and totals for sold out, low and in stock | the owner reads the row: sold out, low, or fine, with the real total. |
| 18. visible means active; draft and archived are hidden, with the right words | the switch label must match what buyers really see. |
| 19. only visible products can be shared | a hidden product has no public page, so the share buttons must say why they are off. |
| 20. the marketplace words explain what will happen | the marketplace switch is honest: the marketplace is not open yet, and a hidden product will not show there even if the switch is on. |
| 21. what the switches save: visible on = active, off = draft; marketplace is a plain true/false | turning a switch off must never delete or archive; it must be easy to bring back. |
| 22. the empty-list sentence fits the reason | an empty list must say WHY it is empty, so the owner knows what to do next. |
| 23. a category alone is not counted as an active filter | the category row has its own buttons, so choosing one is not "a filter" here. |

## 13. LINE BY LINE (the tools)
- `import test` / `import assert`: the built-in Node test runner and strict equality. No extra tools to install.
- The imports from `../src/...js`: the file under test.
- Fixtures (`WHAT THIS IS` comments in the file): plain pretend data shaped like the real API answers.
- Each `test(...)`: one sentence, with the REAL LIFE comment right above it in the file (rows above).

## 14. IF YOU ONLY READ THIS PART
Run `node --test tests/productsView.test.mjs`. A red test names a rule; the table says who suffers. Fix `lib/productsView.js`, not the test.

## ADDED IN PRODUCTS PAGE STEP 2c (Week 30 Day 3): 2 more tests (now 25)
| Test | Real life: who is hurt if it fails |
|---|---|
| 24. anchorHref puts the filters anchor on the end of an address | After pressing a pill the owner is thrown back to the top of the page and cannot see the filters. |
| 25. anchorHref works on an address with no query | The "All" pill throws the owner to the top while every other pill lands correctly. |

## UPDATED (Week 30 Day 3, marketplace photo rule)
Test 20 was changed: it now expects the new marketplace sentences (shop switch in Shop profile; hidden product not shown) instead of "when the marketplace opens". Two tests were added. | Test | Who is hurt if it fails |
|---|---|
| 20b. a product without a photo is told to add one | An owner switches a product on and forgets the photo; the page must say the photo is the reason it is not shown. |
| 20c. the switched-off words name the photo and the shop switch | An owner is told up front what a product needs, so nothing is a surprise later. |


---

## UPDATE (Week 30 Day 5): sort tests

Four tests added; two old expectations now include `sort: null`.
| Test read as a sentence | Who is hurt | Fix first |
|---|---|---|
| sort: newest is the default and is not written in the address | the address is cluttered or the box shows the wrong choice | `sortFromWord`, `sortValue` |
| sort: oldest is kept and written as ?sort=oldest | the choice is lost on reload | `parseProductsParams`, `productsHref` |
| sort: a word that is not allowed is ignored | an edited address breaks the page | `sortFromWord` |
| sort: pills and paging keep the chosen order | tapping a pill resets the order | `pillHref`, `listQuery` |
