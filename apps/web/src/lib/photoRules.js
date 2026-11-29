// =============================================================================
// FILE: apps/web/src/lib/photoRules.js   (Week 30 Day 3, Feature 3: product photos)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   All the "rules of the photo list" for the owner's product form, in one place and with
//   no screen code in it: at most 3 photos, the first is the cover, how to add, remove and
//   move one, the little sentence "2 of 3 photos added", and how to turn an API error into
//   words an owner understands. The photo box on the screen only CALLS these functions.
//
// WHY IMPORTANT
//   A screen full of "if photos.length < 3" scattered around gets out of step (one place says
//   3, another says 4). Here there is one number and one place. It is plain JavaScript with no
//   React, so it is tested in a second with `node --test`.
//
// DANGER
//   1. MAX_PHOTOS must equal PRODUCT_PHOTO_MAX in the API
//      (apps/api/src/services/productPhotos.service.js). The API is the real lock; this number
//      only makes the screen polite. If you change one, change the other.
//   2. Every function returns a NEW list. Never change the list you were given (React would not
//      notice the change and the screen would not update).
//
// WHAT IT SOLVES
//   MAX_PHOTOS, slotsLeft, canAddMore, addPhotos, removePhoto, makeCover, countText,
//   samePhotos, photosFromApi, photosToBody, photoErrorText.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell: the rules are pure functions (easy to test); the
//   component (PhotoField.js) is the thin shell that shows them and talks to the network.
//
// RULES
//   1. A "photos" list is an array of photo addresses (strings), first = cover.
//   2. At most MAX_PHOTOS. Extra addresses are dropped, not an error.
//   3. The same address never appears twice.
//   4. No function changes its input.
//
// PRACTICAL EXAMPLE
//   const p1 = addPhotos([], ['front.jpg']).photos;           // ['front.jpg']
//   const p2 = addPhotos(p1, ['back.jpg', 'side.jpg']).photos; // 3 photos
//   const p3 = makeCover(p2, 2);                               // ['side.jpg', 'front.jpg', 'back.jpg']
//   countText(p3)                                              // "3 of 3 photos added"
//
// DECISIONS
//   - "Make cover" instead of drag-and-drop: one tap, works on any phone, nothing to learn.
//   - Plain words for owners ("photos added", "cover"), never "position" or "media".
//
// WHERE USED
//   apps/web/src/components/owner/PhotoField.js, apps/web/src/components/owner/ProductForm.js
//
// TRADEOFFS
//   + Tiny, tested, no React. - The number 3 lives in two places (here and the API) on purpose:
//     the API cannot be trusted to be reachable at render time, and the browser cannot import
//     server code.
//
// HOW TO USE
//   import { addPhotos, removePhoto, makeCover, countText } from '../../lib/photoRules';
// =============================================================================

// Real life: the number of hooks on the shop window's display board.
export const MAX_PHOTOS = 3;

// How many more photos fit. Never below 0.
export function slotsLeft(photos) {
  return Math.max(0, MAX_PHOTOS - photos.length);
}

export function canAddMore(photos) {
  return slotsLeft(photos) > 0;
}

// PIECE BY PIECE
//   Add new addresses to the END of the list.
//   1. skip an address that is already there (the same photo twice makes no sense)
//   2. stop when the board is full
//   Returns { photos: the new list, added: how many went in, skipped: how many did not fit }.
//   Real life: hanging new photos on the board until the hooks run out.
export function addPhotos(photos, newUrls) {
  const next = [...photos];
  let added = 0;
  let skipped = 0;

  for (const url of newUrls) {
    if (next.includes(url) || next.length >= MAX_PHOTOS) {
      skipped += 1;
      continue;
    }
    next.push(url);
    added += 1;
  }
  return { photos: next, added, skipped };
}

// Take one photo out (by its place in the list). A place that does not exist changes nothing.
export function removePhoto(photos, index) {
  if (index < 0 || index >= photos.length) return [...photos];
  return photos.filter((_, i) => i !== index);
}

// Make the photo at `index` the cover (move it to the front). The others keep their order.
// Real life: taking one photo off the board and pinning it in the top-left spot.
export function makeCover(photos, index) {
  if (index <= 0 || index >= photos.length) return [...photos];
  return [photos[index], ...photos.filter((_, i) => i !== index)];
}

// "0 of 3 photos added", "1 of 3 photos added" ... the sentence under the photo box.
export function countText(photos) {
  return `${photos.length} of ${MAX_PHOTOS} photos added`;
}

// Same photos in the same order? (Used to skip the save call when nothing changed.)
export function samePhotos(a, b) {
  return a.length === b.length && a.every((url, i) => url === b[i]);
}

// The API answers { photos: [{ id, url, position }] }. The screen only needs the addresses,
// in order. Sorting by position makes us safe even if the API ever answers in another order.
export function photosFromApi(data) {
  const list = Array.isArray(data?.photos) ? data.photos : [];
  return [...list]
    .sort((x, y) => x.position - y.position)
    .map((p) => p.url)
    .filter((url) => typeof url === 'string');
}

// What we send to PUT /products/:id/photos.
export function photosToBody(photos) {
  return { photos: [...photos] };
}

// PIECE BY PIECE
//   Turn a failed save into one plain sentence. The API's 400 carries details.photos with a
//   short English reason; we map the known ones to friendlier words and keep any other message.
export function photoErrorText(err) {
  const reason = err?.details?.photos;
  if (typeof reason === 'string') {
    if (/up to \d+ photos/i.test(reason)) {
      return `You can add up to ${MAX_PHOTOS} photos. Remove one and try again.`;
    }
    if (/not a photo uploaded by this shop/i.test(reason)) {
      return 'One of the photos could not be used. Please remove it and choose it again.';
    }
    if (/twice/i.test(reason)) {
      return 'The same photo is in the list twice. Remove one of them.';
    }
  }
  return err?.message || 'We could not save the photos. Please try again.';
}
