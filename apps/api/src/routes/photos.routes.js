// =============================================================================
// FILE: apps/api/src/routes/photos.routes.js   (Week 30 Day 3, Feature 3: product photos)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Gives the photos controller its web addresses:
//     GET /v1/products/:productId/photos
//     PUT /v1/products/:productId/photos
//   A route file only connects "this address" to "that function".
//
// WHY IMPORTANT
//   Where this router is mounted (app.js) decides who can reach it. The mount line
//   carries requireAuth + withTenant + blockWritesWhenSuspended, so only a logged-in
//   owner of an active shop can change photos, and only on that shop's own products.
//
// DANGER
//   1. Never mount it without requireAuth and withTenant.
//   2. Wrap each handler in asyncHandler so an error becomes a clean reply.
//   3. Mount it ABOVE the plain /v1/products router in app.js (its address is longer;
//      the shorter one would otherwise swallow it).
//
// WHAT IT SOLVES
//   Wiring for the photo list of one product.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns: routes connect, controllers work.
//
// RULES
//   Router({ mergeParams: true }) so :productId from the mount line is visible here
//   (the same trick the sizes router uses).
//
// PRACTICAL EXAMPLE
//   PUT /v1/products/8c1f.../photos with the owner's cookie -> putPhotos.
//
// DECISIONS
//   Its own file (not added to products.routes.js) so each job stays easy to find.
//
// WHERE USED
//   apps/api/src/app.js
//
// TRADEOFFS
//   + Tiny and obvious. - One more file to open when you follow a request.
//
// HOW TO USE
//   app.use('/v1/products/:productId/photos', requireAuth, withTenant,
//           blockWritesWhenSuspended, photosRouter);
// =============================================================================

import { Router } from 'express';
import { getPhotos, putPhotos } from '../controllers/photos.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router({ mergeParams: true });

// PIECE BY PIECE
//   router.get('/')  = "show me the photos".   Real life: look at the display board.
//   router.put('/')  = "replace the photos".   Real life: put up a new set of photos.
router.get('/', asyncHandler(getPhotos));
router.put('/', asyncHandler(putPhotos));

export default router;
