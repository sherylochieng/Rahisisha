// =============================================================================
// FILE: apps/web/src/components/owner/PhotoField.js   (Week 30 Day 3, Batch 4c-3b)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Card 1 of the product form: choose a photo, see it, change it or remove it. This logic
//   used to sit inside ProductForm.js. It is moved here UNCHANGED in behaviour (same checks,
//   same upload helper, same messages) so the form file stays about the form, and so the
//   next batch (several photos per product) replaces ONE small file.
//
// WHY IMPORTANT
//   The photo is what sells. It uploads at once, while the owner fills in the rest, and the
//   form only keeps its web address. A clean separate file means the upload rules are easy to
//   find and change.
//
// DANGER
//   1. The file picker is hidden (`sr-only`) and driven by a <label>. Keep the label and the
//      input's id matching ("photo"), or clicking "Choose photo" does nothing.
//   2. `e.target.value = ''` after choosing lets the SAME file be chosen again later. Without
//      it, re-choosing the same file fires no event.
//   3. Uploading is NOT saving. The photo goes to Cloudinary at once; the product only learns
//      the address when the owner presses Add product / Save changes.
//   4. The parent must be told when an upload is running (onBusyChange) so the Add button
//      can wait. Otherwise the product could be saved without its photo.
//
// WHAT IT SOLVES
//   Props:
//     imageUrl      current photo address (or null)
//     onChange(url) called with the new address, or null when removed
//     disabled      true while the form is saving
//     error         a message from the server about the photo (shown under the field)
//     onBusyChange  called with true/false when an upload starts/ends
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns: the upload rules live in lib/uploadPhoto.js; this file only draws
//   the control and passes events; the form decides what to do with the address.
//
// RULES
//   1. JPG, PNG or WebP, up to 5 MB (checked by checkPhotoFile before any upload).
//   2. Errors are shown as plain sentences under the control.
//   3. A removed photo is reported as null (the API then clears it).
//
// PRACTICAL EXAMPLE
//   Mama Njeri taps Choose photo, picks a picture of her dress. "Uploading..." shows, then the
//   preview. She taps Remove photo and the preview goes; saving then clears the photo.
//
// DECISIONS
//   - Still ONE photo. Several photos (and choosing the main one) arrive in a later batch;
//     the card says so in one quiet line instead of showing buttons that do nothing.
//   - Behaviour is identical to the previous in-form version (nothing removed).
//
// WHERE USED
//   components/owner/ProductForm.js (card 1).
//
// TRADEOFFS
//   + Small, single purpose.
//   - A plain <img> (not next/image) because the picture lives on Cloudinary.
//
// HOW TO USE
//   <PhotoField imageUrl={imageUrl} onChange={setImageUrl} disabled={loading}
//               error={photoError} onBusyChange={setUploading} />
//
// =============================================================================
// PIECE BY PIECE
//   handlePhotoChosen = THE SHOP ASSISTANT TAKING THE PHOTO FROM THE CUSTOMER: check it is the
//                       right kind, send it to the photo studio, hand back the address.
//   busy              = A "BACK IN 1 MINUTE" SIGN: stops the form being saved mid-upload.
//   error || localError = ONE PLACE FOR PROBLEMS: ours (wrong file) or the server's.
// =============================================================================

'use client';

import { useState } from 'react';

import { uploadProductPhoto, checkPhotoFile } from '../../lib/uploadPhoto';
import { FieldError } from '../shared/formParts';

export default function PhotoField({ imageUrl, onChange, disabled = false, error = '', onBusyChange }) {
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState('');

  // Keep the parent informed, so it can hold the Add button while an upload runs.
  function setBusy(value) {
    setUploading(value);
    if (onBusyChange) onBusyChange(value);
  }

  async function handlePhotoChosen(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be chosen again later
    if (!file) return;

    setLocalError('');

    // Quick checks (type and size) before spending a trip to the photo service.
    const problem = checkPhotoFile(file);
    if (problem) {
      setLocalError(problem);
      return;
    }

    setBusy(true);
    try {
      onChange(await uploadProductPhoto(file));
    } catch (err) {
      setLocalError(err.message || 'We could not upload the photo. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const locked = uploading || disabled;

  return (
    <div>
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt="Product photo preview"
          className="mb-2 h-40 w-40 rounded-lg border border-gray-200 object-cover"
        />
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor="photo"
          className={`inline-block cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 ${
            locked ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          {uploading ? 'Uploading...' : imageUrl ? 'Change photo' : 'Choose photo'}
        </label>
        <input
          id="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handlePhotoChosen}
          disabled={locked}
          className="sr-only"
        />
        {imageUrl && !uploading && (
          <button
            type="button"
            onClick={() => { onChange(null); setLocalError(''); }}
            disabled={disabled}
            className="text-sm font-medium text-red-600 hover:underline"
          >
            Remove photo
          </button>
        )}
      </div>

      <p className="mt-2 text-sm text-gray-600">
        Use a clear photo in good light. JPG, PNG or WebP, up to 5 MB. Adding more photos is coming soon.
      </p>
      <FieldError id="photo-error" message={localError || error} />
    </div>
  );
}
