// ═══════════════════════════════════════════════════════════
// FILE: apps/api/src/services/storefrontProduct.service.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Reads ONE product for the public product page (the page a shopper opens
//   after tapping a card): its name, price, description, up to 3 photos, and
//   its sizes with stock WORDS. The storefront list answers "what is in the
//   window"; this answers "tell me everything about this one item".
//
// WHY IMPORTANT
//   Like the shop window, this is read by strangers. What leaves here is
//   exactly what the whole internet can see about the product.
//
// DANGER (what breaks without care)
//   - Returning a draft, archived or removed product shows something the owner
//     is not selling. Only status 'active' and not deleted may come out.
//   - Returning raw stock numbers tells rivals how much you hold. Only the
//     WORDS (in_stock, low, sold_out) leave, and "left" only when low
//     (that part is done by readPublicOptions, which we reuse).
//   - Returning photos the owner has not approved. Only approved = TRUE.
//   - Using the global pool instead of the shop-locked db. The caller hands
//     in req.db, locked to one shop by withTenant, so another shop's product
//     id simply finds nothing.
//
// WHAT IT SOLVES
//   One question, one answer:
//   { id, name, description, price_cents, photos: [{ url, position }],
//     stock_label, options: { option1_name, option2_name, variants: [...] } }
//   or null when there is no such public product.
//
// SYSTEM DESIGN PRINCIPLE
//   "Public endpoints expose the minimum" and "reuse, do not copy" (DRY):
//   sizes and stock words come from readPublicOptions, the same function the
//   shop window uses, so a size can never show one label on the card and
//   another on its own page.
//
// RULES (never break these)
//   1. Only active, not-deleted products.
//   2. Only approved photos, at most 3, in seat order (seat 0 = cover).
//   3. A product with no photo rows but an old image_url shows that one photo
//      (older products saved before migration 035 are copied by the migration,
//      but this keeps the page safe if a row is ever missing).
//   4. No raw stock numbers, no SKU, no status, no timestamps.
//   5. Money stays whole cents.
//
// PRACTICAL EXAMPLE
//   readPublicProduct(req.db, '4f0c...')
//     -> { id, name: 'Ankara dress', description: 'Cotton, lined',
//          price_cents: 250000,
//          photos: [ { url: 'https://res.cloudinary.com/...', position: 0 } ],
//          stock_label: 'low',
//          options: { option1_name: 'Size', option2_name: null,
//                     variants: [ { id, option1_value: 'M', stock_label: 'low', left: 2, ... } ] } }
//   readPublicProduct(req.db, 'a draft product id') -> null
//
// DECISIONS
//   - Three small queries (product, photos, options) instead of one big join:
//     a join would repeat the product on every photo and size row and need
//     un-mixing. Three short, readable questions are easier to trust.
//   - original_url is shown (the owner's own photo, ADR-015). The page makes
//     it small or large at display time with photoUrl().
//
// WHERE YOU WILL USE THIS IN FUTURE PROJECTS
//   Any "public detail page": a property, a menu item, a course.
//
// TRADEOFFS
//   + Simple and protected twice (the WHERE and the database lock).
//   - Three trips to the database for one page. Fine at this size; a cache
//     can be added later if the page gets very busy.
//
// HOW TO USE
//   controllers/storefrontProduct.controller.js calls
//   readPublicProduct(req.db, productId).
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE (real life + where / when / how)
// ═══════════════════════════════════════════════════════════
//
// 1. PUBLIC_PHOTO_MAX  =  "HOW MANY PICTURES FIT ON THE PAGE"
//    Three, the same limit the owner has. Even if the database somehow held
//    more, the page never shows more.
//
// 2. The product query  =  "FIND THE ITEM, BUT ONLY IF IT IS ON SALE"
//    status = 'active' AND deleted_at IS NULL. Real life: a customer asks the
//    assistant for "that dress". If it is in the stock room (draft) or sold
//    off for good (deleted), the assistant says "we do not have that".
//
// 3. The photo query  =  "THE PHOTOS ON THE WALL FOR THIS ITEM"
//    approved = TRUE, ordered by seat. LIMIT 3 is a second wall behind the
//    database CHECK from migration 035.
//
// 4. The fallback  =  "IF THE WALL IS EMPTY, USE THE OLD TAG PHOTO"
//    Old products kept one picture in image_url. If there are no photo rows,
//    that single picture still shows, so the page is never blank by accident.
//
// 5. readPublicOptions  =  "READ THE SIZE TAG"
//    Reused from the shop window. Gives sizes with words, never numbers.
//    A product with no sizes gets the "not tracked, counts as available"
//    answer, exactly like the window does.
// ═══════════════════════════════════════════════════════════

import { readPublicOptions } from './storefrontOptions.service.js';

// At most three photos, the same rule as the owner screen.
export const PUBLIC_PHOTO_MAX = 3;

// What a product with no sizes looks like: stock not tracked, counts as available.
// (Same shape the shop window uses, so the page reads both the same way.)
const NO_OPTIONS = { option1_name: null, option2_name: null, stock_label: 'in_stock', variants: [] };

export async function readPublicProduct(db, productId) {
  // 2. The product itself, only when it is for sale right now.
  const found = await db.query(
    `SELECT id, name, description, price_cents, image_url
       FROM products
      WHERE id = $1 AND status = 'active' AND deleted_at IS NULL`,
    [productId]
  );
  if (found.rows.length === 0) return null;
  const p = found.rows[0];

  // 3. Its approved photos, in seat order, at most three.
  const media = await db.query(
    `SELECT original_url AS url, position
       FROM product_media
      WHERE product_id = $1 AND approved = TRUE
      ORDER BY position ASC
      LIMIT ${PUBLIC_PHOTO_MAX}`,
    [productId]
  );
  let photos = media.rows.map((r) => ({ url: r.url, position: r.position }));

  // 4. No photo rows? Fall back to the single old cover picture, if any.
  if (photos.length === 0 && p.image_url) {
    photos = [{ url: p.image_url, position: 0 }];
  }

  // 5. Sizes and stock WORDS, from the one shared function.
  const optionsById = await readPublicOptions(db, [p.id]);
  const { stock_label, ...options } = optionsById.get(p.id) ?? NO_OPTIONS;

  // Only the fields a stranger may see.
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    price_cents: p.price_cents,
    photos,
    stock_label,
    options,
  };
}
