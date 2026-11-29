// =============================================================================
// FILE: apps/web/src/components/owner/PhotoField.js   (Week 30 Day 3, Batch 4c-3b; several photos in Feature 3)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Card 1 of the product form: choose photos (up to 3), see them, pick which one is the cover,
//   and remove any. In Batch 4c-3b this logic was moved out of ProductForm.js so that this
//   feature (several photos per product) would replace ONE small file. This is that file.
//
// WHY IMPORTANT
//   The photos are what sells. They upload at once, while the owner fills in the rest, and the
//   form only keeps their web addresses. The FIRST photo is the cover: the one shoppers see on
//   the list, so choosing it must be easy.
//
// DANGER
//   1. The file picker is hidden (`sr-only`) and driven by a <label>. Keep the label and the
//      input's id matching ("photo"), or clicking "Choose photos" does nothing.
//   2. `e.target.value = ''` after choosing lets the SAME file be chosen again later. Without
//      it, re-choosing the same file fires no event.
//   3. Uploading is NOT saving. The photos go to Cloudinary at once; the product only learns
//      the addresses when the owner presses Add product / Save changes.
//   4. The parent must be told when an upload is running (onBusyChange) so the Add button can
//      wait. Otherwise the product could be saved without its photos.
//   5. The limit (3) comes from lib/photoRules.js. Never write the number here. The API is the
//      real lock; this file only keeps the screen polite.
//   6. Several files can be chosen at once. We upload them one after another and keep each as
//      soon as it is done, so if the third fails the first two are not lost.
//
// WHAT IT SOLVES
//   Props:
//     photos        the list of photo addresses, first = cover (an array, may be empty)
//     onChange(list) called with the NEW list after an add, a remove or a "make cover"
//     disabled      true while the form is saving
//     error         a message from the server about the photos (shown under the field)
//     onBusyChange  called with true/false when an upload starts/ends
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns: the list rules live in lib/photoRules.js, the resizing in
//   lib/photoUrl.js, the upload in lib/uploadPhoto.js. This file only draws the control and
//   passes events; the form decides what to do with the list.
//
// RULES
//   1. JPG, PNG or WebP, up to 5 MB each (checked by checkPhotoFile before any upload).
//   2. At most 3 photos. When the board is full the add button is replaced by a sentence.
//   3. The first photo wears a "Cover" label. "Make cover" moves another photo to the front.
//   4. Errors are shown as plain sentences under the control.
//   5. Small copies (photoUrl 'thumb') are shown, not the full photo.
//
// PRACTICAL EXAMPLE
//   Mama Njeri taps Choose photos and picks 3 pictures at once. "Uploading..." shows, then three
//   tiles appear. The close-up is third, so she taps Make cover under it: it jumps to the front
//   and wears the Cover label. She taps Remove under the blurry one. "2 of 3 photos added".
//
// DECISIONS
//   - "Make cover" button instead of drag and drop: one tap, works on every phone.
//   - Tiles use the address as their key (two photos can never share an address, see photoRules).
//   - Behaviour that already existed is kept: the same checks, the same upload helper, the same
//     id ("photo"), the same busy signal.
//
// WHERE USED
//   components/owner/ProductForm.js (card 1).
//
// TRADEOFFS
//   + Small, single purpose, no extra library.
//   - No drag to reorder, no crop tool. (A later idea if owners ask.)
//   - A plain <img> (not next/image) because the pictures live on Cloudinary.
//
// HOW TO USE
//   <PhotoField photos={photos} onChange={setPhotos} disabled={loading}
//               error={photoError} onBusyChange={setUploading} />
//
// =============================================================================
// PIECE BY PIECE
//   handlePhotoChosen = THE SHOP ASSISTANT TAKING PHOTOS FROM THE CUSTOMER: check each is the
//                       right kind, send it to the photo studio, pin it on the board, one by one.
//   `current`         = THE BOARD AS IT IS RIGHT NOW (a local copy that grows as each upload
//                       ends, so two quick uploads never overwrite each other).
//   busy              = A "BACK IN 1 MINUTE" SIGN: stops the form being saved mid-upload.
//   tiles             = THE PHOTOS ON THE BOARD, the first one wearing a "Cover" ribbon.
//   Make cover        = UNPINNING A PHOTO AND PINNING IT IN THE TOP-LEFT SPOT.
//   error || localError = ONE PLACE FOR PROBLEMS: ours (wrong file) or the server's.
// =============================================================================

'use client';

import { useState } from 'react';

import { uploadProductPhoto, checkPhotoFile } from '../../lib/uploadPhoto';
import {
  MAX_PHOTOS,
  addPhotos,
  canAddMore,
  countText,
  makeCover,
  removePhoto,
  slotsLeft,
} from '../../lib/photoRules';
import { photoUrl } from '../../lib/photoUrl';
import { FieldError } from '../shared/formParts';

export default function PhotoField({ photos = [], onChange, disabled = false, error = '', onBusyChange }) {
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState('');

  // Keep the parent informed, so it can hold the Add button while an upload runs.
  function setBusy(value) {
    setUploading(value);
    if (onBusyChange) onBusyChange(value);
  }

  async function handlePhotoChosen(e) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ''; // lets the same file be chosen again later
    if (files.length === 0) return;

    setLocalError('');

    // Only as many as there are free hooks on the board. The rest are dropped (and we say so).
    const chosen = files.slice(0, slotsLeft(photos));

    // Quick checks (type and size) on every file BEFORE spending any trip to the photo service.
    for (const file of chosen) {
      const problem = checkPhotoFile(file);
      if (problem) {
        setLocalError(problem);
        return;
      }
    }

    setBusy(true);
    let current = photos; // the board as it is now; grows after each finished upload
    try {
      for (const file of chosen) {
        const url = await uploadProductPhoto(file);
        current = addPhotos(current, [url]).photos;
        onChange(current);
      }
      if (files.length > chosen.length) {
        setLocalError(`Only ${MAX_PHOTOS} photos fit. The extra photos were not added.`);
      }
    } catch (err) {
      setLocalError(err.message || 'We could not upload the photo. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const locked = uploading || disabled;

  return (
    <div>
      {/* THE TILES: the photos on the board, first = cover */}
      {photos.length > 0 && (
        <ul className="mb-3 grid max-w-md grid-cols-3 gap-3">
          {photos.map((url, index) => (
            <li key={url}>
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl(url, 'thumb')}
                  alt={index === 0 ? 'Cover photo' : `Photo ${index + 1}`}
                  className="aspect-square w-full rounded-lg border border-gray-200 bg-gray-50 object-cover"
                />
                {index === 0 && (
                  <span className="absolute left-1 top-1 rounded bg-brand-navy px-2 py-0.5 text-xs font-semibold text-white">
                    Cover
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-col items-start gap-0.5">
                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => { onChange(makeCover(photos, index)); setLocalError(''); }}
                    disabled={locked}
                    aria-label={`Make photo ${index + 1} the cover`}
                    className="text-sm font-medium text-brand-orange hover:underline disabled:opacity-60"
                  >
                    Make cover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { onChange(removePhoto(photos, index)); setLocalError(''); }}
                  disabled={locked}
                  aria-label={`Remove photo ${index + 1}`}
                  className="text-sm font-medium text-red-600 hover:underline disabled:opacity-60"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* THE ADD BUTTON, or a sentence when the board is full */}
      {canAddMore(photos) ? (
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="photo"
            className={`inline-block cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 ${
              locked ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {uploading ? 'Uploading...' : photos.length === 0 ? 'Choose photos' : 'Add a photo'}
          </label>
          <input
            id="photo"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChosen}
            disabled={locked}
            className="sr-only"
          />
        </div>
      ) : (
        <p className="text-sm font-medium text-gray-700">
          You have added all {MAX_PHOTOS} photos. Remove one to add another.
        </p>
      )}

      <p className="mt-2 text-sm text-gray-600">
        <span className="font-semibold text-gray-800">{countText(photos)}.</span> The first photo is the one
        shoppers see on the list. Use clear photos in good light. JPG, PNG or WebP, up to 5 MB each.
      </p>
      <FieldError id="photo-error" message={localError || error} />
    </div>
  );
}
