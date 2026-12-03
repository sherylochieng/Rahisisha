# productFilters.test.js: the filter rules, tested alone

**FILE:** `apps/api/tests/productFilters.test.js`   **Added in:** Week 30 Day 3, Products page, step 1
**RELATED FILES:** Code [productFilters.test.js](../../tests/productFilters.test.js) · tests [productFilters.js](../../src/services/productFilters.js) ([guide](../src/services/productFilters.md)) · siblings [products.listing.test.js](../../tests/products.listing.test.js) ([guide](products.listing.test.md)) and [products.listing.cross-tenant.test.js](../../tests/isolation/products.listing.cross-tenant.test.js) ([guide](isolation/products.listing.cross-tenant.test.md))

## 1. WHY THIS FILE EXISTS
`productFilters.js` decides what the Products page filter words mean. These 13 tests check the rules with no database and no server, so they run in milliseconds and a failure points at one function.

## 2. WHY IMPORTANT
A wrong word list makes the page ask for something the API refuses; a missing `%` escape makes a search match every product.

## 3. DANGER
Weakening a test "to make it pass" lets a typo or a missing escape reach the owner's screen. Decide whether the code or the test is wrong first.

## 4. WHAT IT SOLVES
Proves the allowed words, empty values, every bad value named, the search trimming and length cap, and the `%` `_` `\` escaping.

## 5. SYSTEM DESIGN
Layer: unit test of a pure function. Flow: test -> `parseProductFilters` / `likePattern` -> plain objects. No database, network or clock. Must never open a connection.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell: pure rules are tested without the shell.

## 7. RULES
No database here; one rule per test; a failing test name reads as a sentence.

## 8. WHY IT IS USED / WHERE USED
`cd apps/api && npm test -- productFilters` and the whole suite in CI.

## 9. PRACTICAL EXAMPLE
Someone renames `hidden` to `draft` in the API but not the web page: tests 2 and 4 fail and name the word.

## 10. DECISIONS
Tests import the real word lists, so adding a word is one edit in the service plus one new test.

## 11. TRADEOFFS
+ Fast and exact. - Does not prove the SQL; `products.listing.test.js` does.

## 12. HOW TO USE
`cd apps/api && npm test -- productFilters` -> expect 13 passed. To add a filter word: add it in the service, then a "valid" and an "invalid" test here.

## 13. REUSE IN FUTURE PROJECTS
Salon app (services "online yes/no") or farm marketplace ("in season / sold out"): copy the file, replace the words, keep the pattern valid / empty / invalid / array / escaping.

## 14. HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence, find its row, see who is hurt.

| # | Test says | Who is hurt if it fails | Urgency / first fix |
|---|---|---|---|
| 1 | no filters at all is fine | owner: the page opens blank | high: check `pick` for missing values |
| 2 | every allowed word is accepted | owner: a pill shows an error | high: a word list changed |
| 3 | an empty word means no filter | owner: clearing a pill breaks | high: empty-string branch in `pick` |
| 4 | a word not allowed is refused, field named | developer: typo goes unnoticed | medium: details messages |
| 5 | same filter twice is refused | nobody visible; guards odd links | low |
| 6 | search is trimmed | owner: trailing space finds nothing | medium |
| 7 | only spaces = no search | owner: empty results | medium |
| 8 | too long search refused; limit fine | server: huge strings | medium: `MAX_SEARCH_LENGTH` |
| 9 | search not text refused | server crash on `q[]=a` | medium |
| 10 | every bad field reported at once | web form shows one error at a time | low |
| 11 | `likePattern(null)` is null | owner: empty search matches nothing | high |
| 12 | wraps the word with `%` | owner: search finds nothing | high |
| 13 | escapes `%`, `_`, `\` | owner: "50%" matches everything | high: `likePattern` regex |

## 15. LINE BY LINE
```js
import { parseProductFilters, likePattern, SHOW_WORDS, ... } from '../src/services/productFilters.js';
```
The real functions and word lists under test. Using the lists means tests follow the code when a word is added.
```js
test('2. every allowed word is accepted', () => {
  for (const w of SHOW_WORDS) expect(parseProductFilters({ show: w }).filters.show).toBe(w);
  ...
});
```
For each allowed word, one request slip with only that word must come back unchanged.
```js
const r = parseProductFilters({ show: 'draft', marketplace: 'maybe', stock: 'empty' });
expect(r.details).toEqual({ show: 'Use visible or hidden', marketplace: 'Use yes or no', stock: 'Use low, out or none' });
```
Three bad words at once: refused, each field named with the message the web page can show beside the field.
```js
expect(likePattern('50%')).toBe('%50\\%%');
```
In JS source `'\\'` is one backslash, so the pattern is `%50\%%`: wrapped, with the `%` made literal.

## 16. WHEN SOMETHING GOES WRONG
- Import error: the service moved; fix the path at the top.
- Test 13 fails: `likePattern` changed; a search for 50% would match every product.
- Test 4 fails with different text: someone reworded a message; update the web page's expectation too.

## 17. IF YOU ONLY READ THIS PART
13 fast tests for the filter dictionary. If one fails, read its name, find its row above, and fix the service (not the test) unless the rule truly changed.


---

## UPDATE (Week 30 Day 5): sort tests

Three tests added and two expectations adjusted (the parsed filters now include `sort: 'newest'`):
| Test read as a sentence | Who is hurt | Fix first |
|---|---|---|
| sort: newest is the default and both words are accepted | owners see a random order | `parseProductFilters` default |
| sort: another word, or a repeated one, is refused naming sort | a typo lists in a wrong order silently | the `pick` call for sort |
| sort: the cursor comparison and the ORDER BY match in direction | Load more repeats or skips products | `SORT_SQL` |
