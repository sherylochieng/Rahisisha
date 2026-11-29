# photoUrl.test.mjs: locks the smaller-copy helper

**FILE:** `apps/web/tests/photoUrl.test.mjs`   **Added in:** Week 30 Day 3, Feature 3   **8 tests**   **Run:** `cd apps/web && npm test`

## 1. WHY THIS FILE EXISTS
It locks `src/lib/photoUrl.js`, the helper that asks Cloudinary for a smaller copy of a photo.

## 2. WHY IMPORTANT
If the helper breaks, either every photo downloads at full size (slow pages, wasted mobile data) or, worse, an address gets damaged and photos stop showing.

## 3. DANGER
The expected addresses are the exact Cloudinary shape. If Cloudinary changes its address format, these tests and the helper must be updated together.

## 4. WHAT IT SOLVES
Proof that the instruction goes in the right place, other addresses are untouched, nothing is added twice, and "no photo" stays "no photo".

## 5. SYSTEM DESIGN PRINCIPLE
A small pure function with small exact tests.

## 6. RULES
No network. One idea per test.

## 7. PRACTICAL EXAMPLE
Test 2: the original address of Mama Njeri's dress becomes the same address with `c_limit,w_600,q_auto,f_auto/` after `/image/upload/`.

## 8. DECISIONS
Test 1 also checks that no size crops (`c_limit`), so a future edit cannot quietly start cropping photos.

## 9. WHERE USED
`npm test` in `apps/web`.

## 10. TRADEOFFS
Exact but narrow: it does not call Cloudinary.

## 11. HOW TO USE
`cd apps/web && npm test`

## 12. PIECE BY PIECE
1 three sizes exist and none crops | 2 card size goes after `/image/upload/` | 3 thumb < card < medium in width | 4 the default is card | 5 asking twice for the same size changes nothing the second time | 6 other addresses are left alone | 7 null, empty and non-text come back unchanged | 8 an unknown size returns the original.

## 13. REUSE IN FUTURE PROJECTS
Same shape for any URL-building helper: one test per rule, plus "weird input is returned unchanged".
