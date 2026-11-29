# PhotoField.js: the photo box (up to 3 photos, first = cover)

**FILE:** `apps/web/src/components/owner/PhotoField.js`   **Added in:** Week 30 Day 3, Batch 4c-3b   **Updated in:** Week 30 Day 3, Feature 3 (several photos)

## 1. WHY THIS FILE EXISTS
Card 1 of the product form: choose photos (up to 3), see them, pick which one is the cover, remove any. In Batch 4c-3b this logic was moved out of `ProductForm` so that the multi-photo feature would replace **one small file**. Feature 3 is that replacement.

## 2. WHY IMPORTANT
Photos are what sells. They upload at once while the owner fills in the rest, and the form only keeps their web addresses. The **first** photo is the cover (the one shoppers see on the list), so choosing it must be easy.

## 3. DANGER
1. The file picker is hidden (`sr-only`) and driven by a `<label>`. Keep the label's `htmlFor` and the input's `id` ("photo") matching, or "Choose photos" does nothing.
2. `e.target.value = ''` after choosing lets the same file be chosen again later.
3. Uploading is **not** saving. Photos go to Cloudinary at once; the product only learns the addresses when the owner presses Add product / Save changes.
4. The field reports "busy" through `onBusyChange` and the form disables its Save buttons meanwhile. Keep that link, or a product could be saved without its photos.
5. The limit (3) comes from `lib/photoRules.js`. Never write the number in this file. The API is the real lock.
6. Several files can be chosen at once. They are uploaded one after another and each is kept as soon as it is done, so if the third fails the first two are not lost.

## 4. WHAT IT SOLVES
Props: `photos` (array of addresses, first = cover), `onChange(newList)` (after an add, remove or make cover), `disabled`, `error` (a server message shown under the field), `onBusyChange(true/false)`.

## 5. SYSTEM DESIGN PRINCIPLE
**Separation of concerns** and **controlled component**: the parent owns the list; the rules are in `lib/photoRules.js`, the resizing in `lib/photoUrl.js`, the upload in `lib/uploadPhoto.js`. This file only draws the control and passes events.

## 6. RULES
1. JPG, PNG or WebP, up to 5 MB **each**, checked before any upload (`checkPhotoFile`).
2. At most 3 photos. When the board is full the add button is replaced by "You have added all 3 photos. Remove one to add another."
3. The first tile wears a "Cover" label. "Make cover" under any other tile moves it to the front.
4. Problems are plain sentences under the control.
5. Small copies (`photoUrl(url, 'thumb')`) are shown, not the full photo.

## 7. PRACTICAL EXAMPLE
Mama Njeri taps "Choose photos" and picks three pictures at once. "Uploading..." shows, then three tiles. The close-up is third, so she taps "Make cover" under it: it jumps to the front and wears the Cover label. She taps "Remove" under the blurry one: "2 of 3 photos added".

## 8. DECISIONS
"Make cover" instead of drag and drop: one tap, works on every phone. Tiles are keyed by address (two photos can never share an address). Everything that already existed was kept: the same checks, the same upload helper, the same id ("photo"), the same busy signal, the same error line.

## 9. WHERE USED
`ProductForm.js` (card 1).

## 10. TRADEOFFS
Small, single purpose, no extra library. No drag to reorder and no crop tool (a later idea if owners ask). A plain `<img>` because the pictures live on Cloudinary.

## 11. HOW TO USE
`<PhotoField photos={photos} onChange={setPhotos} disabled={loading} error={photoError} onBusyChange={setUploading} />`

## 12. PIECE BY PIECE
- `handlePhotoChosen`: the shop assistant taking photos from the customer. It reads all chosen files, resets the input, keeps only as many as there are free hooks (`slotsLeft`), checks each file's type and size **before** any upload, then uploads them one by one.
- `current`: the board as it is right now. It starts as the `photos` prop and grows after each finished upload (`addPhotos`), and `onChange(current)` is called each time. Using a local copy means two quick uploads never overwrite each other.
- `setBusy`: tells the parent (and itself) an upload is running: a "back in 1 minute" sign.
- If more files were chosen than there were free hooks, a note says "Only 3 photos fit. The extra photos were not added."
- The tiles: `photos.map(...)`, each with the small copy, a "Cover" label on index 0, a "Make cover" button (index above 0) and a "Remove" button. The `aria-label`s say which photo ("Make photo 2 the cover") so screen readers and tests can tell the buttons apart.
- The add control: `canAddMore(photos)` shows the label ("Choose photos" when empty, "Add a photo" otherwise, "Uploading..." while busy) and the hidden multi-file input; when full, the sentence is shown instead.
- Under it: `countText(photos)` ("2 of 3 photos added") and the rule text. `FieldError` shows `localError || error`.

## 13. REUSE IN FUTURE PROJECTS
Any "upload a few images and choose the main one" field can reuse this: a controlled list in, the new list out, rules in a pure file, one upload helper.

## HISTORY (what it was before Feature 3, kept for reference)
It handled **one** photo: `imageUrl` in, `onChange(newUrl)` out (`null` when removed), with a "Change photo" / "Remove photo" pair and the line "Adding more photos is coming soon". The upload code, the checks, the busy signal and the error line are the same as before.
