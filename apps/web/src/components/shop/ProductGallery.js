// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/components/shop/ProductGallery.js
// ═══════════════════════════════════════════════════════════
'use client';
//
// WHY THIS FILE EXISTS
//   Draws the photos of the product page: one BIG photo, and, when there is
//   more than one, small thumbnails under it. Tapping a thumbnail makes it the
//   big photo.
//
// WHY IMPORTANT
//   Shoppers decide with their eyes. A big clear photo sells; a small
//   thumbnail strip lets them check the back and the detail without leaving
//   the page. On a phone with little data, the thumbnails must be SMALL files.
//
// DANGER
//   1. Loading the original 5 MB photo for a 60 px thumbnail wastes the
//      shopper's data. We always ask Cloudinary for the right size (photoUrl).
//   2. A photo index outside the list would show nothing. clampIndex keeps it
//      inside.
//   3. Never crop a seller's photo (cutting off the hem of a dress). We use
//      object-contain so the whole photo shows.
//
// WHAT IT SOLVES
//   Props: photos (list of addresses, front first), name (for the picture's
//   description). Shows a letter tile when there are no photos.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin shell over pure rules: which photos and which index are decided in
//   lib/productPage.js; this file only remembers WHICH photo is selected
//   (the one piece of state) and draws.
//
// RULES
//   1. Big photo = photoUrl(url, 'medium'); thumbnails = photoUrl(url, 'thumb').
//   2. One photo means no thumbnail strip (nothing to choose).
//   3. Each thumbnail is a real <button> with a spoken label ("Show photo 2
//      of 3") and aria-current on the active one, so keyboards and screen
//      readers work.
//   4. Plain <img> (the pictures live on Cloudinary, not in our app).
//
// PRACTICAL EXAMPLE
//   <ProductGallery photos={galleryUrls(product)} name={product.name} />
//
// DECISIONS
//   - The first photo (the cover) starts as the big one, the same picture the
//     shopper tapped on the card.
//   - The big photo box is a fixed square (aspect-square) so the page does not
//     jump when a different photo loads.
//   - If the photo list changes (another product), the selected index is
//     clamped, never trusted.
//
// WHERE USED
//   app/shop/[slug]/p/[id]/page.js.
//
// TRADEOFFS
//   + Simple, fast, accessible. - No swipe gesture or zoom yet (can be added
//     later without changing the rules).
//
// HOW TO USE
//   Import it in a page; pass the addresses. It needs no other provider.
//
// ═══════════════════════════════════════════════════════════
// PIECE BY PIECE (real life: the display table)
// ═══════════════════════════════════════════════════════════
//   active (state)    = which photo is propped up at the front of the table.
//   safe (clampIndex) = "if that photo is not on the table, show the first".
//   big <img>         = the propped-up photo, shown large.
//   thumbnail buttons = the small photos lined up in front; touching one props
//                       it up.
//   letter tile       = no photo? a card with the first letter, so the box is
//                       never empty.
// ═══════════════════════════════════════════════════════════

import { useState } from 'react';
import { photoUrl } from '../../lib/photoUrl';
import { clampIndex } from '../../lib/productPage';

export default function ProductGallery({ photos = [], name = '' }) {
  // The ONE thing this component remembers: which photo is the big one.
  const [active, setActive] = useState(0);

  // Never trust the remembered number: keep it inside the real photos.
  const safe = clampIndex(active, photos.length);

  // No photos at all: a friendly letter tile instead of an empty hole.
  if (photos.length === 0) {
    return (
      <div
        aria-hidden="true"
        className="flex aspect-square w-full items-center justify-center rounded-lg bg-brand-cream font-display text-6xl font-bold text-brand-orange"
      >
        {name.trim().charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    <div>
      {/* THE BIG PHOTO. object-contain shows the WHOLE photo (never cropped);
          any spare space shows the soft grey behind it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoUrl(photos[safe], 'medium')}
        alt={`${name}, photo ${safe + 1} of ${photos.length}`}
        className="aspect-square w-full rounded-lg bg-gray-50 object-contain"
      />

      {/* THE SMALL PHOTOS. Only when there is more than one to choose from. */}
      {photos.length > 1 && (
        <ul className="mt-3 flex gap-2" aria-label="Product photos">
          {photos.map((url, i) => {
            const isActive = i === safe;
            return (
              <li key={url}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={`Show photo ${i + 1} of ${photos.length}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`block h-16 w-16 overflow-hidden rounded-md border-2 bg-gray-50 transition sm:h-20 sm:w-20 ${
                    isActive
                      ? 'border-brand-orange'
                      : 'border-transparent hover:border-gray-300'
                  }`}
                >
                  {/* Thumbnails are the 200 px version: small data for a small box. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrl(url, 'thumb')}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
