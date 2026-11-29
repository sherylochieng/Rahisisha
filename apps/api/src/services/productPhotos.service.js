// =============================================================================
// FILE: apps/api/src/services/productPhotos.service.js   (Week 30 Day 3, Feature 3: product photos)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   A product can have up to THREE photos. This file is the one place that reads
//   them and the one place that saves them. The first photo is the "cover": the one
//   shoppers see on the list. Everything about "how many, in what order, which one is
//   the cover" is decided here, so no other file can disagree.
//
// WHY IMPORTANT
//   Photos sell. A wrong order shows the wrong picture on the shop window, and a
//   missing limit would let one shop fill the page (and the storage bill).
//
// DANGER
//   1. Always pass req.db (the connection locked to the shop). Row level security is
//      what stops shop A from touching shop B's photos. Never use the plain pool here.
//   2. This file does NOT check that an address is a real photo of THIS shop. The
//      controller does that (isShopImageUrl) BEFORE calling here. Never call
//      replacePhotos with addresses nobody has checked.
//   3. products.image_url (the cover shortcut that the shop page and the product list
//      read) is written ONLY here. If you write it somewhere else, the cover and the
//      first photo can drift apart.
//   4. replacePhotos runs its own BEGIN / COMMIT. Do not call it inside another
//      transaction.
//
// WHAT IT SOLVES
//   1. PRODUCT_PHOTO_MAX: the one number "3".
//   2. readPhotos(db, productId): the photos of a product, in order, or null when the
//      product does not exist (or belongs to someone else, which looks the same).
//   3. replacePhotos(db, tenantId, productId, urls): save the whole list in one go.
//
// SYSTEM DESIGN PRINCIPLE
//   "Replace the whole list" instead of add / remove / move one by one. With at most 3
//   photos it is simpler, atomic (all or nothing) and has no half-saved states. The
//   same idea as the sizes table.
//
// RULES
//   1. At most PRODUCT_PHOTO_MAX (3) photos. More = PhotosError 'too_many'.
//   2. The same address twice = PhotosError 'duplicate'.
//   3. Order in the list = position 0, 1, 2. Position 0 is the cover.
//   4. After saving, products.image_url = the first photo, or null when the list is empty.
//   5. Owner photos are saved as approved = TRUE (the owner chose them herself, ADR-015).
//   6. Errors this file throws are PhotosError with a short code the controller maps to
//      an HTTP status: not_found, too_many, duplicate.
//
// PRACTICAL EXAMPLE
//   Mama Njeri has a dress with photos [front, back]. She adds a close-up and makes it
//   the cover. The web app sends [close-up, front, back]. replacePhotos locks the
//   product, deletes the two old rows, writes three rows at positions 0, 1, 2 and sets
//   image_url to the close-up. The shop window now shows the close-up.
//
// DECISIONS
//   - Delete and re-insert the (at most 3) rows rather than update them. Swapping two
//     positions with updates would briefly break the "one photo per position" rule.
//     The enhanced_url column is unused today; when the enhancement idea arrives, switch
//     this to "update by address" so enhancements are kept.
//   - SELECT ... FOR UPDATE on the product row: two phones saving the same product at the
//     same moment are lined up one after the other, never mixed.
//
// WHERE USED
//   apps/api/src/controllers/photos.controller.js
//
// TRADEOFFS
//   + Simple, atomic, cannot leave a half-saved gallery.
//   - Last save wins: if the same product is edited on two phones, the later save
//     replaces the earlier list. (Sizes need a version check because stock is money;
//     for photos that would be too heavy.)
//   - A photo removed from a product stays at Cloudinary (clean-up is future work).
//
// HOW TO USE
//   import { readPhotos, replacePhotos, PhotosError, PRODUCT_PHOTO_MAX }
//     from '../services/productPhotos.service.js';
//   const photos = await readPhotos(req.db, productId);              // null = no such product
//   const saved  = await replacePhotos(req.db, req.tenantId, productId, [url1, url2]);
// =============================================================================

// The one number. The web app shows "N of 3" and the controller's validation uses it too.
// Real life: the number of hooks on the shop window's display board.
export const PRODUCT_PHOTO_MAX = 3;

// PIECE BY PIECE
//   A PhotosError is an ordinary Error with a short "code" word, so the controller can
//   turn "too_many" into a polite 400 without reading the sentence.
export class PhotosError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// One row of product_media -> what the API shows. The address is called "url" here
// because that is what the web app thinks in (the column is called original_url).
function toPhoto(row) {
  return { id: row.id, url: row.original_url, position: row.position };
}

// Does this product exist (and is it not deleted)? With forUpdate = true the row is
// also LOCKED until the transaction ends. Row level security hides other shops' products,
// so "someone else's product" is simply "not found".
async function findProduct(db, productId, forUpdate = false) {
  const { rows } = await db.query(
    `SELECT id FROM products WHERE id = $1 AND deleted_at IS NULL ${forUpdate ? 'FOR UPDATE' : ''}`,
    [productId]
  );
  return rows[0] ?? null;
}

async function readRows(db, productId) {
  const { rows } = await db.query(
    `SELECT id, original_url, position
       FROM product_media
      WHERE product_id = $1
      ORDER BY position`,
    [productId]
  );
  return rows;
}

// READ. Real life: "show me what is on the display board of this dress".
export async function readPhotos(db, productId) {
  if (!(await findProduct(db, productId))) return null;
  return (await readRows(db, productId)).map(toPhoto);
}

// SAVE. `urls` is the FULL list in the order wanted, already checked by the controller.
//
// PIECE BY PIECE
//   1. Refuse more than 3 and repeats FIRST, before touching the database.
//      Real life: the clerk counts the photos on the counter before opening the drawer.
//   2. BEGIN and lock the product row (FOR UPDATE) so nobody else changes it meanwhile.
//   3. DELETE the old rows, INSERT the new ones at positions 0, 1, 2.
//   4. UPDATE products.image_url to the first photo (or null). The shop window and the
//      owner's product list read this shortcut, so it must always match the cover.
//   5. COMMIT. Any failure on the way = ROLLBACK, so the old photos stay exactly as they were.
export async function replacePhotos(db, tenantId, productId, urls) {
  if (urls.length > PRODUCT_PHOTO_MAX) {
    throw new PhotosError('too_many', `You can add up to ${PRODUCT_PHOTO_MAX} photos`);
  }
  if (new Set(urls).size !== urls.length) {
    throw new PhotosError('duplicate', 'The same photo is in the list twice');
  }

  await db.query('BEGIN');
  try {
    if (!(await findProduct(db, productId, true))) {
      throw new PhotosError('not_found', 'Product not found');
    }

    await db.query('DELETE FROM product_media WHERE product_id = $1', [productId]);

    for (let i = 0; i < urls.length; i += 1) {
      await db.query(
        `INSERT INTO product_media (tenant_id, product_id, original_url, approved, approved_at, position)
         VALUES ($1, $2, $3, TRUE, NOW(), $4)`,
        [tenantId, productId, urls[i], i]
      );
    }

    await db.query(
      'UPDATE products SET image_url = $2, updated_at = NOW() WHERE id = $1',
      [productId, urls[0] ?? null]
    );

    const saved = await readRows(db, productId);
    await db.query('COMMIT');
    return saved.map(toPhoto);
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }
}
