// =============================================================
// products.routes.js
// Maps HTTP methods + URLs to controller functions.
//
// This file has ONE job — wiring.
// No logic lives here. No database queries. No validation.
// All of that is in products.controller.js.
//
// When a request arrives at /v1/products, Express looks here
// to find which function should handle it, then calls that function.
// ADDED (Week 30 Day 3, Products page, step 1): GET /summary (getProductCounts), the numbers
// for the filter pills. Guide: apps/api/docs/src/routes/products.routes.md. Handler:
// products.controller.js. It is placed above '/:id' on purpose (see the note at the route).
// =============================================================

import { Router } from 'express';
import {
  listProducts,
  listProductCategories,
  getProductCounts,
  createProduct,
  getProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/products.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

// GET  /v1/products       → list all products (paginated)
// POST /v1/products       → create a new product
router.get('/',    asyncHandler(listProducts));

// (Batch 4a-3) MUST stay above '/:id': Express matches routes top to bottom, and
// '/:id' would otherwise treat the word 'categories' as a product id.
router.get('/categories', asyncHandler(listProductCategories));

// (Products page, step 1) GET /v1/products/summary: the numbers for the filter pills.
// Same rule as 'categories': it MUST stay above '/:id', or 'summary' would be read as a
// product id and answer 404.
router.get('/summary', asyncHandler(getProductCounts));
router.post('/',   asyncHandler(createProduct));

// GET    /v1/products/:id → fetch one product
// PATCH  /v1/products/:id → partially update a product
// DELETE /v1/products/:id → soft delete a product
router.get('/:id',    asyncHandler(getProduct));
router.patch('/:id', asyncHandler(updateProduct));
router.delete('/:id', asyncHandler(deleteProduct));

export default router;