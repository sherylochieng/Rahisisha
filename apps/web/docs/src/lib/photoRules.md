# photoRules.js: the rules of the photo list

**FILE:** `apps/web/src/lib/photoRules.js`   **Added in:** Week 30 Day 3, Feature 3 (product photos)
**Tests:** `apps/web/tests/photoRules.test.mjs` (17 tests)

## 1. WHY THIS FILE EXISTS
All the "rules of the photo list" for the owner's product form, in one place, with no screen code in it: at most 3 photos, the first is the cover, how to add, remove and move one, the sentence "2 of 3 photos added", and how to turn an API error into words an owner understands. The photo box on screen only **calls** these functions.

## 2. WHY IMPORTANT
Rules scattered through a screen get out of step (one place says 3, another says 4). Here there is one number and one place. It is plain JavaScript with no React, so `node --test` checks it in a fraction of a second.

## 3. DANGER
1. `MAX_PHOTOS` must equal `PRODUCT_PHOTO_MAX` in the API (`apps/api/src/services/productPhotos.service.js`). The API is the real lock; this number only keeps the screen polite. Change one, change the other.
2. Every function returns a **new** list. Never change the list you were given (React would not notice and the screen would not update). Test 12 locks this.

## 4. WHAT IT SOLVES
`MAX_PHOTOS`, `slotsLeft`, `canAddMore`, `addPhotos`, `removePhoto`, `makeCover`, `countText`, `samePhotos`, `photosFromApi`, `photosToBody`, `photoErrorText`.

## 5. SYSTEM DESIGN PRINCIPLE
**Functional core, imperative shell.** The rules are pure functions (easy to test); `PhotoField.js` is the thin shell that shows them and talks to the network.

## 6. RULES
1. A "photos" list is an array of photo addresses (strings); first = cover.
2. At most `MAX_PHOTOS`. Extra addresses are dropped, not an error.
3. The same address never appears twice.
4. No function changes its input.

## 7. PRACTICAL EXAMPLE
```js
const p1 = addPhotos([], ['front.jpg']).photos;            // ['front.jpg']
const p2 = addPhotos(p1, ['back.jpg', 'side.jpg']).photos; // 3 photos
const p3 = makeCover(p2, 2);                                // ['side.jpg','front.jpg','back.jpg']
countText(p3);                                              // "3 of 3 photos added"
```

## 8. DECISIONS
"Make cover" instead of drag-and-drop: one tap, works on any phone, nothing to learn. Plain words for owners ("photos added", "cover"), never "position" or "media". The number 3 exists here and in the API on purpose: the browser cannot import server code.

## 9. WHERE USED
`components/owner/PhotoField.js`, `components/owner/ProductForm.js`, `app/(authed)/products/[id]/edit/page.js` (`photosFromApi`).

## 10. TRADEOFFS
Tiny, tested, no React. The limit lives in two places (here and the API).

## 11. HOW TO USE
`import { addPhotos, removePhoto, makeCover, countText } from '../../lib/photoRules';`

## 12. PIECE BY PIECE
- `MAX_PHOTOS = 3`: the hooks on the display board.
- `slotsLeft(photos)` / `canAddMore(photos)`: how many hooks are free (never below 0).
- `addPhotos(photos, newUrls)`: hang new photos on the end until the hooks run out, skipping any already there. Returns `{ photos, added, skipped }` so the screen can say "the extra photos were not added".
- `removePhoto(photos, index)`: take one down; a place that does not exist changes nothing. Removing the cover makes the next photo the cover automatically (it moves to the front).
- `makeCover(photos, index)`: move the chosen photo to the front; the others keep their order.
- `countText(photos)`: "2 of 3 photos added".
- `samePhotos(a, b)`: same addresses in the same order? Used to skip the save call when nothing changed.
- `photosFromApi(data)`: the API answers `{ photos: [{ id, url, position }] }`; this returns just the addresses sorted by `position`, and copes with odd answers (null, missing, wrong types) by returning an empty list.
- `photosToBody(photos)`: what is sent to `PUT /products/:id/photos` (a copy).
- `photoErrorText(err)`: maps the API's short reasons (`up to 3 photos`, `Not a photo uploaded by this shop`, `twice`) to friendly sentences; any other error keeps its own message; otherwise a safe default.

## 13. REUSE IN FUTURE PROJECTS
Any "small ordered list the user edits" (gallery, checklist, pinned items) can use the same shape: a constant, pure add/remove/move functions, a count sentence, and an error mapper. Copy the file and change the limit and the words.
