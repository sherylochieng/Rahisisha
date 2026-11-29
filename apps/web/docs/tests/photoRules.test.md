# photoRules.test.mjs: locks the photo list rules

**FILE:** `apps/web/tests/photoRules.test.mjs`   **Added in:** Week 30 Day 3, Feature 3   **17 tests**   **Run:** `cd apps/web && npm test`

## 1. WHY THIS FILE EXISTS
It locks the rules in `src/lib/photoRules.js`: at most 3 photos, the first is the cover, add / remove / make cover, the "N of 3 photos added" sentence, and the plain words shown when a save fails.

## 2. WHY IMPORTANT
The owner's photo box depends on these rules. If one is changed by accident (the limit, or which photo becomes the cover), the shop window shows the wrong picture. These tests fail first.

## 3. DANGER
`MAX_PHOTOS` must match the API's `PRODUCT_PHOTO_MAX` (3). Test 1 fails the moment one side changes without the other being noticed.

## 4. WHAT IT SOLVES
Proof, in about a second and with no browser, that the photo list logic is right.

## 5. SYSTEM DESIGN PRINCIPLE
Pure functions are the cheapest thing to test; the thin screen that uses them is checked by looking at it.

## 6. RULES
No network, no React, no timers (plain `node:test`). One idea per test. No function may change the list it is given (test 12).

## 7. PRACTICAL EXAMPLE
Test 6: she has [front, back, side] and taps "Make cover" on "side"; the list becomes [side, front, back].

## 8. DECISIONS
The tests are written in the same order as the functions in the file, so they double as a tour of the rules.

## 9. WHERE USED
`npm test` in `apps/web` (57 tests in total now: 32 earlier + 17 here + 8 in `photoUrl.test.mjs`).

## 10. TRADEOFFS
Instant and exact, but it does not prove how the box looks.

## 11. HOW TO USE
`cd apps/web && npm test`

## 12. PIECE BY PIECE
1 the limit is 3 | 2 `slotsLeft` / `canAddMore` | 3 add puts photos at the end | 4 add stops at 3 and reports what did not fit | 5 an address already there is skipped | 6 make cover moves a photo to the front | 7 making the cover the cover, or a bad place, changes nothing | 8 remove takes one out and the next becomes the cover | 9 remove with a bad place changes nothing | 10 the count sentence | 11 `samePhotos` compares order too | 12 no function changes its input | 13 `photosFromApi` returns addresses in position order | 14 `photosFromApi` copes with odd answers | 15 `photosToBody` wraps a copy for the API | 16 `photoErrorText` maps the API reasons | 17 `photoErrorText` falls back to the message, then a default.

## 13. REUSE IN FUTURE PROJECTS
Keep screen rules in a pure file plus a test file like this, so a change to a rule is caught in a second instead of by a user.
