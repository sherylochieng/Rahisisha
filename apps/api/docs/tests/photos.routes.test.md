# photos.routes.test.js: the photo doors, on the real database

**FILE:** `apps/api/tests/photos.routes.test.js`   **Added in:** Week 30 Day 3, Feature 3 (product photos)   **16 tests**

## 1. WHY THIS FILE EXISTS
It proves the photo doors work end to end, through the real Express app and the real database: `GET` and `PUT /v1/products/:productId/photos`. It also proves the database wall from migration 035 ("never more than 3 photos").

## 2. WHY IMPORTANT
Photos are what shoppers see first. If the cover shortcut (`products.image_url`) drifts from the first photo, the shop window shows the wrong picture. If a fourth photo or another shop's photo gets in, we have a storage and a trust problem.

## 3. DANGER
1. Needs the test database with **migration 035 applied**.
2. It makes throw-away shops that stay in the test database (the reset script clears them).
3. It sets **fake** Cloudinary settings (cloud name `demo`) for the run and restores the old values afterwards. The API only checks addresses here; it never calls Cloudinary.
4. `pool.end()` in `afterAll`, or the test run hangs.

## 4. WHAT IT SOLVES
Login needed, order and cover, the limit of 3, repeats, another shop's photo, photos from outside Cloudinary, unknown fields, bad ids, and the database wall.

## 5. SYSTEM DESIGN PRINCIPLE
Test the **promise a user cares about** ("my first photo is what shoppers see"), not the internal steps (those are in `productPhotos.service.test.js`).

## 6. RULES
Every test reads the answer from the API, except the wall tests. A failed save must leave the old photos untouched.

## 7. PRACTICAL EXAMPLE
Test 4: she saves `[close-up, front]`; the product's `image_url` must be the close-up. Test 5: she swaps them; `image_url` must become the front.

## 8. DECISIONS
Photo addresses are built with the shop's own folder (`rahisisha/<shopId>/...`), exactly like a real upload. The wall tests write straight to `product_media` through a connection locked to the shop (`set_config`), to prove the **database** refuses even when the API is bypassed.

## 9. WHERE USED
`npm test` in `apps/api`.

## 10. TRADEOFFS
Real database, so it proves the SQL too, but slower than the fake-db test (about a second).

## 11. HOW TO USE
`cd apps/api && npm test -- photos.routes`   Expect: 16 passed.

## 12. PIECE BY PIECE
1. no login = 401 on both doors.  2. a new product has no photos.  3. saving two photos returns them in order, GET returns the same.  4. the first photo is the cover (`image_url`).  5. swapping the order changes the cover.  6. three photos are allowed.  7. a fourth is refused with "You can add up to 3 photos" and the old photos stay.  8. the same photo twice is refused.  9. another shop's photo address is refused.  10. an address outside our Cloudinary is refused (one bad address refuses the lot).  11. unknown body fields (like `tenantId`) are refused.  12. an empty list removes every photo and clears the cover.  13. a nonsense id and an unknown product both answer 404.  14. the database refuses a fourth seat (position 3).  15. the database refuses two photos in the same seat.  16. a saved photo is marked approved.

Helpers: `photoOf(shop, name)` builds a real-looking address; `putPhotos` / `getPhotos` / `getProduct` are one-line requests as the shop; `direct(sql)` runs SQL on a connection locked to the shop and always rolls back.

## 13. REUSE IN FUTURE PROJECTS
Copy the pattern "build a valid payload helper, drive the real route, then check the denial cases one by one" for any upload or attach endpoint. Always include at least one test that goes **around** the API to prove the database rule.
