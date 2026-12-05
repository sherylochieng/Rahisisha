// =============================================================================
// FILE: apps/api/src/routes/stock.routes.js   (Week 30 Day 5, Batch C1: the Stock page)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/src/routes/stock.routes.md
//   Mounted:  apps/api/src/app.js at /v1/stock, after requireAuth, withTenant and blockWritesWhenSuspended
//   Calls:    apps/api/src/controllers/stock.controller.js
//   Tested:   apps/api/tests/stock.routes.test.js
//
// WHY THIS FILE EXISTS: it only maps addresses to controller functions, so the wiring is visible in one small file.
// WHY IMPORTANT / DANGER: it must be mounted behind requireAuth and withTenant (app.js does this); mounted bare, req.db would
//   not exist and nothing would be tied to a shop.
// WHAT IT SOLVES: "which address does what" for the Stock page.
// SYSTEM DESIGN: route layer. Browser -> app.js guards -> THIS FILE -> stock.controller. Never: logic.
// SYSTEM DESIGN PRINCIPLE: separation of concerns (routes wire, controllers decide), asyncHandler so a thrown error reaches the
//   shared error handler instead of hanging the request.
// RULES: GET / (list), POST /variants/:variantId/add (add stock), GET /products/:productId/history.
// HOW TO USE: app.use('/v1/stock', requireAuth, withTenant, blockWritesWhenSuspended, stockRouter)
// REUSE IN FUTURE PROJECTS: copy the pattern for any module: one router file per module, three or four lines each.
// WHEN SOMETHING GOES WRONG: 404 on every address = the router was not mounted in app.js; 401 = not signed in.
// =============================================================================

import { Router } from 'express';
import { getStock, postAddStock, getHistory, getRecent, postCount, postReduceStock, postRecountStock } from '../controllers/stock.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

// The Stock list: its pills, category choices and one page of products (filter, q, category, sort, page).
router.get('/', asyncHandler(getStock));

// The newest stock changes across all products (the Recent changes strip).
router.get('/recent', asyncHandler(getRecent));

// Add received stock to one size.
router.post('/variants/:variantId/add', asyncHandler(postAddStock));

// One product's stock history.
// (Week 30 Day 5, Batch C1c) Reduce stock (take out with a reason) and Count stock (set the total to what the shelf holds).
router.post('/variants/:variantId/reduce', asyncHandler(postReduceStock));
router.post('/variants/:variantId/recount', asyncHandler(postRecountStock));

router.get('/products/:productId/history', asyncHandler(getHistory));

// The first stock count of a product that has no stock number yet (Not counted).
router.post('/products/:productId/count', asyncHandler(postCount));

export default router;
