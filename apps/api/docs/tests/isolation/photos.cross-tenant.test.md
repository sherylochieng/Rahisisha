# photos.cross-tenant.test.js: one shop can never touch another shop's photos

**FILE:** `apps/api/tests/isolation/photos.cross-tenant.test.js`   **Added in:** Week 30 Day 3, Feature 3 (product photos)   **5 tests**

> This guide follows the explanation at the top of the file itself, so the two say the same thing.

## 1. WHY THIS FILE EXISTS
It proves one shop can never read, change or even see the photos of another shop's product, even when it knows the other shop's product id.

## 2. WHY IMPORTANT
A product photo is the face of a business. If shop B could replace shop A's pictures (or put its own address on A's product), it could sabotage A or scam A's shoppers.

## 3. DANGER
Needs the real database with migration 035. Leaves two throw-away shops behind. It is part of the **pre-push isolation suite**: it must close the pool in `afterAll` or the push hangs. It also sets fake Cloudinary settings and restores them.

## 4. WHAT IT SOLVES
Catches a missing tenant lock on `product_media`, or a controller that trusts an id from the request.

## 5. SYSTEM DESIGN PRINCIPLE
Defence in depth: forced row level security is the wall; this test proves the wall is really there for the new door.

## 6. RULES
1. Shop B using shop A's product id gets 404 for reading and for saving. 2. Shop A's photos and cover are exactly the same afterwards. 3. B cannot slip A's id in through the body. 4. B cannot save A's photo address on B's product (folder check).

## 7. PRACTICAL EXAMPLE
Shop A shows [front, back]. Shop B tries to replace them with []: 404, and A still has both photos and the same cover.

## 8. DECISIONS
Both shops have a product with **the same name**, to prove names never mix shops.

## 9. WHERE USED
`npm run test:isolation` (also run by the pre-push hook). The suite grows from 161 to 166 tests.

## 10. TRADEOFFS
Leaves two small shops in the test database each run (cleared by the reset script).

## 11. HOW TO USE
`cd apps/api && npm test -- isolation/photos`   Expect: 5 passed.

## 12. PIECE BY PIECE
1. B reads A's product photos: looking in someone else's display case, 404.  2. B saves on A's product: replacing someone else's display, 404, A unchanged (and A's cover is still A's first photo).  3. a shop id in the body is refused (trying to name another shop).  4. B uses A's photo address on its own product: refused (wrong folder).  5. two shops with the same product name keep separate photos.  `afterAll` closes the pool (locking the door on the way out).

## 13. REUSE IN FUTURE PROJECTS
Every new tenant-owned table or sub-resource gets a file like this: two shops, same names, try to read, write and smuggle ids, and compare before and after.
