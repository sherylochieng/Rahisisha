// =============================================================================
// FILE: apps/api/src/controllers/photos.controller.js   (Week 30 Day 3, Feature 3: product photos)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Handles the two doors for a product's photos:
//     GET /v1/products/:productId/photos   -> the photos in order
//     PUT /v1/products/:productId/photos   -> save the whole list (up to 3)
//
// WHY IMPORTANT
//   The photo list is saved here, so this is where a bad address or a fourth photo is
//   turned away with a clear message, before anything reaches the database.
//
// DANGER
//   1. It must stay behind requireAuth + withTenant (see app.js). The shop comes from
//      the login cookie (req.tenantId), NEVER from the request body.
//   2. EVERY address is checked with isShopImageUrl(): https, our Cloudinary, and inside
//      THIS shop's folder. Without it a shop could save another shop's photo, or a
//      harmful link, as its product picture.
//   3. Do not skip the check "because the web app already checked". The browser is not
//      a lock; this file is.
//
// WHAT IT SOLVES
//   Up to 3 photos per product, in order, owned by the shop that saves them.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin controller: check the request (Zod), check the addresses (cloudinary.service),
//   then hand to the service (productPhotos.service). No photo rules live here.
//
// RULES
//   1. Body: { "photos": ["https://res.cloudinary.com/...", ...] }, nothing else.
//   2. More than 3 photos, a repeated address, or an address that is not this shop's
//      photo = 400 validation with the box name "photos".
//   3. A product that does not exist (or is another shop's) = 404.
//   4. Replies use the usual envelope { data, error }.
//
// PRACTICAL EXAMPLE
//   PUT /v1/products/8c1f.../photos
//   { "photos": [ ".../rahisisha/<shop>/close-up.jpg", ".../rahisisha/<shop>/front.jpg" ] }
//   -> 200 { data: { photos: [ {id, url, position: 0}, {id, url, position: 1} ] }, error: null }
//
// DECISIONS
//   - GET and PUT return the same shape ({ photos: [...] }) so the web app reads both alike.
//   - The "3" is not written here: the Zod limit reads PRODUCT_PHOTO_MAX from the service.
//
// WHERE USED
//   apps/api/src/routes/photos.routes.js
//
// TRADEOFFS
//   + Small, every rule in one visible place.
//   - No public route here. The shop page and the (coming) product page read photos
//     through the public storefront routes, which only ever show addresses (no ids of
//     other shops, no owner data).
//
// HOW TO USE
//   Called by the web app's product form (apps/web/src/lib/api.js: getPhotos, savePhotos).
// =============================================================================

// PIECE BY PIECE
//
// 1. const Body = z.object({ photos: z.array(...).max(3) }).strict()
//    = "the shape of the box we accept". strict() means an unknown extra field is
//    refused, so nobody sneaks in tenantId or position.
//    Real life: the form at the counter has exactly one box, "photo addresses". A
//    form with extra scribbles is handed back.
//
// 2. isUuid(productId) -> 404
//    = a nonsense id in the web address is just "not found", not an error page.
//
// 3. refusedPhotos(...)
//    = loops over every address and asks isShopImageUrl. One bad address refuses the lot.
//    Real life: the clerk checks every photo for the shop's stamp before keeping any.
//
// 4. PhotosError codes -> statuses
//    = not_found 404, too_many 400, duplicate 400. Anything else is a real bug: rethrow
//    so the central error handler answers 500 and the bug is visible.

import { z } from 'zod';
import {
  readPhotos,
  replacePhotos,
  PhotosError,
  PRODUCT_PHOTO_MAX,
} from '../services/productPhotos.service.js';
import { isShopImageUrl } from '../services/cloudinary.service.js';
import { validationError } from '../utils/validationError.js';

const Body = z
  .object({
    photos: z
      .array(z.string().max(500))
      .max(PRODUCT_PHOTO_MAX, `You can add up to ${PRODUCT_PHOTO_MAX} photos`),
  })
  .strict();

const isUuid = (s) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

function notFound(res) {
  return res.status(404).json({ data: null, error: { code: 'not_found', message: 'Not found' } });
}

// Same shape as the products controller's refusal, with the box named "photos".
function refusedPhotos(res, message) {
  return res.status(400).json({
    data: null,
    error: { code: 'validation', message: 'Request validation failed', details: { photos: message } },
  });
}

export async function getPhotos(req, res) {
  const { productId } = req.params;
  if (!isUuid(productId)) return notFound(res);

  const photos = await readPhotos(req.db, productId);
  if (!photos) return notFound(res);

  res.json({ data: { photos }, error: null });
}

export async function putPhotos(req, res) {
  const { productId } = req.params;
  if (!isUuid(productId)) return notFound(res);

  const parsed = Body.safeParse(req.body ?? {});
  if (!parsed.success) return validationError(res, parsed.error);
  const { photos: urls } = parsed.data;

  // Every address must be an upload of THIS shop (the lock that matters).
  if (!urls.every((url) => isShopImageUrl(url, req.tenantId))) {
    return refusedPhotos(res, 'Not a photo uploaded by this shop');
  }

  try {
    const photos = await replacePhotos(req.db, req.tenantId, productId, urls);
    res.json({ data: { photos }, error: null });
  } catch (err) {
    if (!(err instanceof PhotosError)) throw err; // a real bug: let the error handler answer
    if (err.code === 'not_found') return notFound(res);
    return refusedPhotos(res, err.message);
  }
}
