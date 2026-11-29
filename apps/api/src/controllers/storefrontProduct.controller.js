// ═══════════════════════════════════════════════════════════
// FILE: apps/api/src/controllers/storefrontProduct.controller.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Answers GET /v1/storefront/:slug/products/:productId, the data behind the
//   public product page.
//
// WHY IMPORTANT
//   A stranger (not a logged-in owner) reads this. A wrong answer here shows
//   the wrong product, or someone else's.
//
// DANGER (what breaks without care)
//   - Trusting the id without checking its shape: a garbage id would reach
//     the database as a type error and give a 500 instead of a clean 404.
//   - Telling a stranger WHY a product is missing (draft? deleted? another
//     shop's?). Every "no" is the same plain 404, so nobody can probe.
//   - Using the global pool instead of req.db (locked to the shop).
//
// WHAT IT SOLVES
//   200 { data: { shop: { name, slug, town, description }, product: {...} },
//         error: null }  or  404 { data: null, error: { code: 'not_found', ... } }.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin controller, one job: check the id, ask the service, shape the
//   envelope. The rules about WHAT may be shown live in the service.
//   "Same answer for every kind of missing" avoids leaking information.
//
// RULES (never break these)
//   1. Use req.db only. 2. A bad id, a draft, a deleted product and another
//   shop's product all give the SAME 404. 3. Never return the owner's phone
//   (readPublicCard never includes it).
//
// PRACTICAL EXAMPLE
//   GET /v1/storefront/brio-hardware/products/<id of Cement 50kg> -> 200
//   GET /v1/storefront/brio-hardware/products/not-an-id            -> 404
//   GET /v1/storefront/brio-hardware/products/<a draft product id> -> 404
//
// DECISIONS
//   - The shop card (name, town, description) rides along so the page needs
//     only one call to draw its header.
//   - The shop name comes from req.shop (stamped by the slug guard).
//
// WHERE YOU WILL USE THIS IN FUTURE PROJECTS
//   Any public detail endpoint under a per-customer address.
//
// TRADEOFFS
//   + Tiny and uniform. - No caching headers yet (add when traffic arrives).
//
// HOW TO USE
//   routes/storefront.routes.js: router.get('/products/:productId', asyncHandler(getStorefrontProduct))
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE
// ═══════════════════════════════════════════════════════════
//
// 1. UUID check  =  "IS THIS EVEN A REAL TICKET NUMBER?"
//    A real product id looks like 4f0c0f9e-.... Anything else is turned away
//    at the door before the database is bothered.
//
// 2. readPublicProduct  =  "ASK THE ASSISTANT"
//    Returns the product or null. null becomes the one plain 404.
//
// 3. readPublicCard  =  "THE SHOP'S BUSINESS CARD"
//    Town and one line, the same as on the shop page. Never the phone number.
// ═══════════════════════════════════════════════════════════

import { z } from 'zod';
import { readPublicProduct } from '../services/storefrontProduct.service.js';
import { readPublicCard } from '../services/shopProfile.service.js';

const IdSchema = z.string().uuid();

const notFound = (res) =>
  res.status(404).json({
    data: null,
    error: { code: 'not_found', message: 'Product not found' },
  });

export async function getStorefrontProduct(req, res) {
  // 1. A made-up id is the same plain 404 as a missing product.
  const id = IdSchema.safeParse(req.params.productId);
  if (!id.success) return notFound(res);

  // 2. Ask the service. null = no such PUBLIC product in THIS shop.
  const product = await readPublicProduct(req.db, id.data);
  if (!product) return notFound(res);

  // 3. The shop's public business card for the page header.
  const card = await readPublicCard(req.db);

  res.json({
    data: { shop: { ...req.shop, ...card }, product },
    error: null,
  });
}
