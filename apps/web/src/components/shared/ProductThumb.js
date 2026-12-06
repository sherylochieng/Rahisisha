/**
 * FILE: apps/web/src/components/shared/ProductThumb.js   (Week 30 Day 5, Batch C1b)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/ProductThumb.md : guide.
 *  - apps/web/src/lib/photoUrl.js : photoUrl(url,'thumb') makes the small picture.
 *  - apps/web/src/lib/stockView.js : initialOf(name) gives the letter for products without a photo.
 *  - apps/web/src/components/owner/StockRow.js : shows it first in every row (the Products list will reuse it).
 *
 * WHY THIS FILE EXISTS: you asked for the product photo to start every row. One tile, used everywhere (DRY).
 * WHY IMPORTANT: a missing photo must never leave an empty hole or a broken-image icon.
 * DANGER: a raw full-size Cloudinary URL in a 44px tile wastes data on a phone.
 * WHAT IT SOLVES: Row "Maasai shuka" shows its photo; "Cooking oil" with no photo shows a navy tile with "C".
 * SYSTEM DESIGN: component layer (presentational, no state). StockRow -> ProductThumb -> <img>. Never fetches anything.
 *   10,000 shops: the small Cloudinary 200px version keeps lists fast.
 * SYSTEM DESIGN PRINCIPLE: DRY and single responsibility.
 * RULES: always the same square size; alt text is the product name; the image is lazy loaded.
 * DECISIONS: plain <img> like ProductRow because the picture lives on Cloudinary.
 * TRADEOFFS: no zoom on tap; keeps rows light.
 * HOW TO USE: <ProductThumb name="Maasai shuka" imageUrl={item.imageUrl} />
 * REUSE IN FUTURE PROJECTS: a salon service list or a farm produce list: copy as is, change the colours.
 * WHEN SOMETHING GOES WRONG: grey box instead of picture -> imageUrl is a dead link; the letter tile only shows when imageUrl is empty.
 *
 * EXPLAINED PIECE BY PIECE: pick the photo or the letter, draw one 44px rounded square.
 */

import { photoUrl } from '../../lib/photoUrl';
import { initialOf } from '../../lib/stockView';

// BOX: the one size and shape, so every row lines up. Example: 44 x 44 px with rounded corners.
const BOX = 'flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg';

export default function ProductThumb({ name, imageUrl }) {
  // With a photo: show the small version. Real life: the owner uploaded a picture of the shuka.
  if (imageUrl) {
    return (
      <span className={`${BOX} bg-gray-100`}>
        <img src={photoUrl(imageUrl, 'thumb')} alt={name} loading="lazy" className="h-full w-full object-cover" />
      </span>
    );
  }
  // Without a photo: a navy tile with the first letter. Real life: "Cooking oil" shows "C".
  return (
    <span aria-hidden="true" className={`${BOX} bg-brand-navy font-display text-lg font-bold text-white`}>
      {initialOf(name)}
    </span>
  );
}
