// =============================================================================
// FILE: apps/api/src/services/stockMovements.service.js   (Week 30 Day 5, Batch C1: stock history)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/src/services/stockMovements.service.md
//   Table:    inventory_movements (sql/SCHEMA.sql, table 12; row level security; written for 'sale' by stockReservation.service.js)
//   Used by:  apps/api/src/controllers/stock.controller.js (Add stock, history),
//             apps/api/src/services/variants.service.js (the product form's size and stock save writes 'adjustment' rows)
//   Siblings: apps/api/src/services/stockList.service.js (the Stock page list), apps/api/src/services/stockReservation.service.js
//   Tested:   apps/api/tests/stock.routes.test.js, apps/api/tests/variants.movements.test.js,
//             apps/api/tests/isolation/stock.cross-tenant.test.js
//
// WHY THIS FILE EXISTS: the shop needs an honest answer to "why does it say 3 when I thought I had 5?". The table
//   inventory_movements was created for exactly that (ADR-008: never just update a number, always write a row), but until
//   now only a paid order wrote to it. This file is the one place that writes the other rows (stock added by the owner, stock
//   corrected in the product form) and reads a product's history.
// WHY IMPORTANT / DANGER: the stock number and its history must never disagree. Every function that changes a stock number
//   writes its history row in the SAME transaction, so both happen or neither does. If you add a new place that changes
//   product_variants.stock, call recordMovement there too, or the history will have a hole.
// WHAT IT SOLVES: Amina counts 12 handbags, the screen says 9. The history shows "+4 Fixed in the product form, Tuesday"
//   next to the sales, so she can see where the difference came from.
// SYSTEM DESIGN: service layer. Flow:
//   Owner browser -> Stock page -> /v1/stock/... -> stock.controller -> stockMovements.service -> req.db -> Postgres (RLS).
//   In: req.db (this shop's connection) and checked values (the controller validated them). Out: plain objects.
//   Never: use a global pool (it would skip row level security), trust a quantity it has not been given checked, or touch
//   stock without writing the row.
//   Scale: one shop reads only its own rows (index inventory_movements_variant_idx); the history query is limited to 50 rows.
// SYSTEM DESIGN PRINCIPLE: audit trail (append only, never edit or delete a row), atomicity (stock and row in one transaction),
//   single source of truth for movement words (MOVEMENT_TYPES), defence in depth (RLS + req.db + database CHECKs).
// RULES
//   1. type is one of the five the table allows: sale, release, adjustment, return, import. This file writes 'import'
//      (stock the owner received) and 'adjustment' (stock changed by hand in the form). Checkout writes 'sale'.
//   2. quantity is a signed number: positive = stock added, negative = stock removed. A zero is never written.
//   3. Adding stock is one atomic UPDATE (stock = stock + n), never "read, add, write", so two taps cannot lose a count.
//   4. The stock column can not go above 100,000 (the table's own CHECK); we refuse before the database has to.
//   5. Rows are never edited or deleted. A mistake is fixed by a new adjusting row.
// PRACTICAL EXAMPLE: addStock(db, variantId, 10, 'From Gikomba') -> { stock: 12, movement: { type:'import', quantity: 10 } }.
// DECISIONS
//   - No new table: inventory_movements already had the right shape and the right row level security.
//   - Received stock uses type 'import' and hand corrections use 'adjustment', so the page can say "Added by you" and "Fixed
//     after counting" without a migration (a new type would need one).
//   - Adding stock also sets updated_at, so a product form opened before the stock arrived is refused (409 stale) instead of
//     silently wiping the new stock. That is the same guard the form already has.
// WHERE USED: stock.controller.js, variants.service.js.
// TRADEOFFS: the history of stock that changed BEFORE this feature is not there (only sales were written). Starting from today
//   is honest; old numbers cannot be rebuilt accurately.
// HOW TO USE
//   import { addStock, readStockHistory, recordMovement } from '../services/stockMovements.service.js';
//   const r = await addStock(req.db, variantId, 10, 'From Gikomba');      // { stock, movement }
//   const h = await readStockHistory(req.db, productId);                  // { product, items } or null
//   await recordMovement(req.db, { variantId, type: 'adjustment', quantity: 4, note: 'Stock count' });
// REUSE IN FUTURE PROJECTS: (a) a salon selling products: same table, type 'sale' when a client buys shampoo. (b) a farm
//   marketplace: type 'import' = harvest brought in. Copy the table, this file and its tests; rename variant to your item.
//   Specific to Rahisisha: variants (sizes), RLS by tenant. General: signed quantity + reason + never edit.
// WHEN SOMETHING GOES WRONG
//   - History shows no row after Add stock: the INSERT is missing from the transaction (see addStock).
//   - "too_much" when adding a small number: the stock is already near 100,000.
//   - A product's history is empty after editing sizes: the hook in variants.service.js was removed.
//   - "permission denied" in a script: you used a connection that is not req.db.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   MOVEMENT_TYPES     = the five words the table allows.
//   StockError         = a named error so the controller can answer 404 or 409.
//   recordMovement     = write ONE history row (used inside other transactions).
//   addStock           = add received stock and write its row, together.
//   readStockHistory   = a product's changes, newest first, with the size name.

import { stockLabel } from '../utils/stockLabel.js';

// The biggest stock number the table allows (product_variants.stock CHECK). Real life: the shelf is not infinite.
export const MAX_STOCK = 100000;

// The five words the inventory_movements table accepts (its CHECK). Real life: the "reason" column of a stock book.
export const MOVEMENT_TYPES = ['sale', 'release', 'adjustment', 'return', 'import'];

// A named kind of error: code 'not_found' (no such size in this shop) or 'too_much' (would pass MAX_STOCK).
// Real life: the storekeeper saying "that is not one of our items" or "we cannot hold that many".
// (Batch C1b adds the code 'already_counted': the product already has a stock number, so use Update stock instead.)
export class StockError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// recordMovement(db, { variantId, type, quantity, referenceId, note }): write ONE history row.
//   The shop id comes from the connection (app.current_tenant), exactly like checkout does, so a caller can never write
//   a row for another shop. A zero quantity writes nothing (nothing changed, nothing to record).
//   Call this INSIDE the transaction that changes the stock, so the number and its row happen together.
// Real life: writing one line in the stock book: "+4, counted, Tuesday".
export async function recordMovement(db, { variantId, type, quantity, referenceId = null, note = null }) {
  // A type the table does not know would fail deep in the database; fail early with a clear message instead.
  if (!MOVEMENT_TYPES.includes(type)) throw new Error(`Unknown stock movement type: ${type}`);
  // Nothing changed, so there is nothing to write.
  if (!quantity) return null;
  const { rows } = await db.query(
    // created_at = clock_timestamp(): the REAL time of this very insert. The default NOW() is the start of the transaction, so
    // two lines written in one product-form save would share a time and could come back in a random order.
    // Real life: numbering the lines in the stock book as you write them.
    `INSERT INTO inventory_movements (tenant_id, variant_id, type, quantity, reference_id, note, created_at)
     VALUES (current_setting('app.current_tenant', TRUE)::UUID, $1, $2, $3, $4, $5, clock_timestamp())
     RETURNING id, type, quantity, note, created_at`,
    [variantId, type, quantity, referenceId, note]
  );
  return rows[0];
}

// addStock(db, variantId, quantity, note): the owner received stock. Adds it and writes the history row, in ONE transaction.
//   quantity = a whole number from 1 to 100000 (the controller checked it). note = short text or null.
//   Returns { stock, movement }. Throws StockError('not_found') or StockError('too_much').
// Real life: 10 handbags arrive from Gikomba; she taps Add stock, types 10.
export async function addStock(db, variantId, quantity, note = null) {
  await db.query('BEGIN');
  try {
    // THE ATOMIC STEP. "stock = stock + n" is done by the database in one go, so two people adding at the same time both count.
    //   stock + $2 <= MAX_STOCK keeps us under the table's limit; deleted_at IS NULL ignores removed sizes.
    //   RETURNING gives the new number without a second query.
    const updated = await db.query(
      `UPDATE product_variants
          SET stock = stock + $2, updated_at = NOW()
        WHERE id = $1 AND deleted_at IS NULL AND stock + $2 <= $3
        RETURNING id, stock`,
      [variantId, quantity, MAX_STOCK]
    );

    if (updated.rowCount === 0) {
      // No row changed: either there is no such size in this shop (RLS hides other shops' rows) or it would pass the limit.
      const exists = await db.query('SELECT 1 FROM product_variants WHERE id = $1 AND deleted_at IS NULL', [variantId]);
      await db.query('ROLLBACK');
      if (exists.rowCount === 0) throw new StockError('not_found', 'That size was not found');
      throw new StockError('too_much', 'That would take this size above 100,000 items');
    }

    // The history row, in the same transaction as the number.
    const movement = await recordMovement(db, { variantId, type: 'import', quantity, note });
    await db.query('COMMIT');
    return { stock: updated.rows[0].stock, movement };
  } catch (err) {
    // If we already rolled back above, this second ROLLBACK is harmless; for any other failure it undoes everything.
    if (!(err instanceof StockError)) await db.query('ROLLBACK');
    throw err;
  }
}

// sizeLabel(row): "M", "M / Floral" or null for a product with no sizes. Real life: the tag on the hanger.
function sizeLabel(row) {
  const words = [row.option1_value, row.option2_value].filter(Boolean);
  return words.length ? words.join(' / ') : null;
}

// readStockHistory(db, productId, limit): the product's stock changes across ALL its sizes, newest first.
//   Returns { product: { id, name }, items: [{ id, type, quantity, note, orderId, sizeLabel, createdAt }] },
//   or null when the product is not this shop's (row level security hides other shops, so "not yours" looks like "not found").
//   orderId is set for sales (reference_id), so the page can say which order.
// Real life: opening the stock book at the Handbag page.
export async function readStockHistory(db, productId, limit = 50) {
  const product = await db.query('SELECT id, name FROM products WHERE id = $1 AND deleted_at IS NULL', [productId]);
  if (product.rowCount === 0) return null;

  // Removed sizes are kept in history (a sale of a size you later removed is still a sale), so no deleted_at filter here.
  // ORDER BY created_at DESC, id DESC: newest first, and a fixed order when two rows share a time.
  const { rows } = await db.query(
    `SELECT m.id, m.type, m.quantity, m.note, m.reference_id, m.created_at, v.option1_value, v.option2_value
       FROM inventory_movements m
       JOIN product_variants v ON v.id = m.variant_id
      WHERE v.product_id = $1
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT $2`,
    [productId, limit]
  );

  return {
    product: product.rows[0],
    items: rows.map((r) => ({
      id: r.id,
      type: r.type,
      quantity: r.quantity,
      note: r.note,
      orderId: r.type === 'sale' ? r.reference_id : null,
      sizeLabel: sizeLabel(r),
      createdAt: r.created_at,
    })),
  };
}

// readRecentChanges(db, limit): the newest stock changes across ALL products, for the "Recent changes" strip.
//   Returns [{ id, type, quantity, note, productId, productName, sizeLabel, createdAt }], newest first. Sales are included, so the
//   strip answers "what happened today?" in full. Removed products are left out; removed sizes are kept (a sale is still a sale).
// Real life: glancing at the last three lines of the stock book.
export async function readRecentChanges(db, limit = 3) {
  const { rows } = await db.query(
    `SELECT m.id, m.type, m.quantity, m.note, m.created_at,
            p.id AS product_id, p.name AS product_name, v.option1_value, v.option2_value
       FROM inventory_movements m
       JOIN product_variants v ON v.id = m.variant_id
       JOIN products p ON p.id = v.product_id
      WHERE p.deleted_at IS NULL
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT $1`,
    [limit]
  );
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    quantity: r.quantity,
    note: r.note,
    productId: r.product_id,
    productName: r.product_name,
    sizeLabel: sizeLabel(r),
    createdAt: r.created_at,
  }));
}

// countStock(db, productId, quantity): the FIRST stock count of a product that has no stock number yet ("Not counted").
//   Creates the product's one plain stock row with that number and writes a history line, in ONE transaction.
//   quantity = a whole number from 0 to 100000 (0 means "I counted and there are none": it shows as Sold out).
//   Returns { variantId, stock }. Throws StockError('not_found') or StockError('already_counted').
// Real life: Amina has never counted the cooking oil; she types 12 and taps Count stock.
export async function countStock(db, productId, quantity) {
  await db.query('BEGIN');
  try {
    const product = await db.query('SELECT id FROM products WHERE id = $1 AND deleted_at IS NULL', [productId]);
    if (product.rowCount === 0) throw new StockError('not_found', 'Product not found');

    // Already counted? Then Update stock is the right tool (it keeps the history honest about what changed).
    const existing = await db.query('SELECT 1 FROM product_variants WHERE product_id = $1 AND deleted_at IS NULL LIMIT 1', [productId]);
    if (existing.rowCount > 0) throw new StockError('already_counted', 'This product already has a stock count. Use Update stock.');

    let inserted;
    try {
      inserted = await db.query(
        `INSERT INTO product_variants (tenant_id, product_id, option1_value, option2_value, stock)
         VALUES (current_setting('app.current_tenant', TRUE)::UUID, $1, NULL, NULL, $2)
         RETURNING id, stock`,
        [productId, quantity]
      );
    } catch (err) {
      // 23505 = the unique index on sizes: two counts raced and the other one won. Same answer as "already counted".
      if (err.code === '23505') throw new StockError('already_counted', 'This product already has a stock count. Use Update stock.');
      throw err;
    }

    await recordMovement(db, { variantId: inserted.rows[0].id, type: 'adjustment', quantity, note: 'First stock count' });
    await db.query('COMMIT');
    return { variantId: inserted.rows[0].id, stock: inserted.rows[0].stock };
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }
}

// Exported so the Stock list can show the same size words and the same low/out words as everywhere else.
export { sizeLabel, stockLabel };
