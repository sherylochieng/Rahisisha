# productPhotos.service.test.js: the photo rules, checked without a database

**FILE:** `apps/api/tests/productPhotos.service.test.js`   **Added in:** Week 30 Day 3, Feature 3 (product photos)   **11 tests**

## 1. WHY THIS FILE EXISTS
It proves the rules of `productPhotos.service.js` **without a real database**. It hands the service a "pretend database" that only writes down which questions it was asked, so we can check the exact steps and their order, fast, anywhere.

## 2. WHY IMPORTANT
The service is the one place that decides "at most 3, in order, cover = first". If a later edit breaks that, these tests fail on the spot. (The real database and the real routes are proved in `photos.routes.test.js`.)

## 3. DANGER
The fake database answers by looking at the SQL text. If someone rewrites a query and its wording no longer matches, the fake returns "nothing" and a test fails. That is a signal to read the test, not a reason to loosen it.

## 4. WHAT IT SOLVES
Locks the 3-photo limit, duplicates, the order of writing, the cover shortcut (`image_url`), all-or-nothing (rollback), "not found", and that nothing touches the database when the input is bad.

## 5. SYSTEM DESIGN PRINCIPLE
Test the rules at the **cheapest level** first (pure checks and a fake db), the real database second.

## 6. RULES
No real database, no network, no timers. One idea per test, numbered so a failure is easy to find.

## 7. PRACTICAL EXAMPLE
Test 5 sends `[close-up, front, back]`, checks the inserts went in at positions 0, 1, 2 and that `image_url` was set to the close-up.

## 8. DECISIONS
The fake `db` records every call in `calls`, so a test reads like a story: `BEGIN, SELECT (lock), DELETE, INSERT, INSERT, UPDATE, SELECT, COMMIT`.

## 9. WHERE USED
`npm test` in `apps/api`.

## 10. TRADEOFFS
Instant and needs no setup. It does not prove the SQL runs on a real database (the routes test does).

## 11. HOW TO USE
`cd apps/api && npm test -- productPhotos.service`   Expect: 11 passed.

## 12. PIECE BY PIECE
| # | What it proves | Real-life picture |
|---|---|---|
| 1 | the limit is 3 | the board has 3 hooks |
| 2 | 4 photos are refused before the database is touched | the clerk counts the photos before opening the drawer |
| 3 | the same address twice is refused first | no two identical photos on the board |
| 4 | an unknown product rolls back and says `not_found` | asking for a dress that is not in the shop |
| 5 | positions 0, 1, 2 and the first photo becomes the cover | hanging photos left to right; the first one is the shop window |
| 6 | the order of steps: lock, delete old, insert new, set cover, commit | clear the board, hang the new photos, then update the window |
| 7 | an empty list clears the photos and the cover | taking everything down |
| 8 | owner photos are saved as approved | the owner chose them herself |
| 9 | a failure halfway rolls everything back, the error is passed up | if hanging fails, the old board comes back |
| 10 | `readPhotos` gives null for a missing product, rows in order otherwise | reading the board |
| 11 | `PhotosError` carries a short code | a refusal slip with a reason word |

`makeDb({ productExists, failOn })` builds the pretend database: it writes every query into `calls`, answers "found / nothing" for the product lookup, answers the final read with the rows that were inserted, and throws when a query contains the `failOn` word (to test the rollback).

## 13. REUSE IN FUTURE PROJECTS
The `makeDb` trick (a fake that records queries) is a fast way to test any service that runs a short fixed sequence of SQL. Keep one real-database test next to it for the SQL itself.
