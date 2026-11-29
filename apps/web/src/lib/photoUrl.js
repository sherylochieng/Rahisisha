// =============================================================================
// FILE: apps/web/src/lib/photoUrl.js   (Week 30 Day 3, Feature 3: product photos)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Phones take big photos (3 to 5 MB). A small card on the shop list should NOT download
//   all of that. Cloudinary (where the photos live) can hand back a smaller copy if the
//   address carries a short instruction. This file adds that instruction, in one place, so
//   every screen asks for the right size the same way.
//
// WHY IMPORTANT
//   Many of your shoppers are on mobile data. A list of 24 products at 4 MB each would be
//   ~100 MB; at ~60 KB each it is ~1.5 MB. Smaller photos = faster pages = more sales and
//   less data spent.
//
// DANGER
//   1. We store the ORIGINAL address in the database and only add the instruction when we
//      SHOW the photo. Never save the resized address (the API would refuse it and the
//      original would be lost).
//   2. Only Cloudinary addresses are changed. Any other address (or null) is returned as it
//      is, so a strange or old value can never break a page.
//   3. The text is inserted right after "/image/upload/". If Cloudinary ever changes its
//      address shape, this is the one file to update.
//
// WHAT IT SOLVES
//   photoUrl(url, size): 'thumb' (tiny), 'card' (shop and list cards), 'medium' (product page).
//   PHOTO_SIZES: the three agreed sizes, so no screen invents its own.
//
// SYSTEM DESIGN PRINCIPLE
//   Resize at the edge, not on our server: Cloudinary makes (and caches) the small copy
//   the first time somebody asks. Our server does nothing.
//
// RULES
//   1. Never crop here (c_limit, not c_fill): the screen decides the shape with CSS, so
//      the same address works for a square card and a tall product page.
//   2. q_auto and f_auto: Cloudinary picks the quality and the best format (WebP or AVIF)
//      for each phone.
//   3. Asking twice for the SAME size does not stack the instruction twice.
//
// PRACTICAL EXAMPLE
//   photoUrl('https://res.cloudinary.com/demo/image/upload/v1/rahisisha/abc/dress.jpg', 'card')
//   -> 'https://res.cloudinary.com/demo/image/upload/c_limit,w_600,q_auto,f_auto/v1/rahisisha/abc/dress.jpg'
//
// DECISIONS
//   - Three sizes only. More sizes = more copies stored at Cloudinary and more to remember.
//   - Widths are about twice the on-screen size so photos stay sharp on phones with
//     high-density screens.
//
// WHERE USED
//   components/owner/PhotoField.js, components/owner/ProductPreview.js (via ProductForm),
//   the owner products list. The public shop and the product page use it next.
//
// TRADEOFFS
//   + One line per photo on any screen. - The first view of each size is a little slower
//     (Cloudinary makes the copy), every view after is instant.
//
// HOW TO USE
//   import { photoUrl } from '../../lib/photoUrl';
//   <img src={photoUrl(product.image_url, 'card')} ... />
// =============================================================================

// PIECE BY PIECE
//   w_200      = at most 200 pixels wide
//   c_limit    = shrink if bigger, never enlarge, never crop
//   q_auto     = "pick a good quality for this photo"
//   f_auto     = "pick the best file type this phone understands"
export const PHOTO_SIZES = {
  thumb: 'c_limit,w_200,q_auto,f_auto',
  card: 'c_limit,w_600,q_auto,f_auto',
  medium: 'c_limit,w_1000,q_auto,f_auto',
};

const MARKER = '/image/upload/';

export function photoUrl(url, size = 'card') {
  // null, '' or a number: nothing to change (a screen may call this with "no photo").
  if (typeof url !== 'string' || url === '') return url;

  const instruction = PHOTO_SIZES[size];
  if (!instruction) return url;

  // Not a Cloudinary-style address: leave it alone.
  const at = url.indexOf(MARKER);
  if (at === -1) return url;

  const head = url.slice(0, at + MARKER.length);
  const rest = url.slice(at + MARKER.length);

  // Already resized (we called this before): do not add the instruction a second time.
  if (rest.startsWith(`${instruction}/`)) return url;

  return `${head}${instruction}/${rest}`;
}
