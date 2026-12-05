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
// UPDATE (Week 30 Day 5, Batch C1c: Reduce stock and Count stock):
//   - New functions reduceStock (take stock out with a reason) and recountStock (set the total to what the shelf holds).
//   - New exports REDUCE_REASONS and MOVEMENT_REASONS; recordMovement takes two optional extras, reason and stockAfter (migration 042).
//   - addStock and the first count now also write stockAfter (and reason first_count); the history and recent lines carry reason and stockAfter.
//   - RULES added: 6. Reduce never goes below zero (the UPDATE only matches when stock >= n). 7. A recount equal to the page's number writes no line.
//     8. Hand changes use type 'adjustment' with a reason; the web page words them (Reduced: Damaged, Counted).
//   - WHEN SOMETHING GOES WRONG: 500 "column reason does not exist" = migration 042 not run on that database; too_few (409) = the shelf
//     number typed is more than the stock; a recount that does nothing = the count equals the page's number (no line is written on purpose).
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
// (Week 30 Day 5, Batch C1c) The words the database allows in the reason column (migration 042).
//   REDUCE_REASONS are the five the owner can pick on Reduce stock; stock_count and first_count are written by the app itself.
// Real life: the Why? box on the Reduce stock tab: Damaged, Lost, Counted again, Returned to supplier, Other.
export const REDUCE_REASONS = ['damaged', 'lost', 'counted_again', 'returned_to_supplier', 'other'];
export const MOVEMENT_REASONS = [...REDUCE_REASONS, 'stock_count', 'first_count'];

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
// (Week 30 Day 5, Batch C1c) two OPTIONAL extras: reason (why a hand change happened, one of MOVEMENT_REASONS) and stockAfter (the total right
//   after this change). Old callers pass neither and get NULL, exactly as before.
export async function recordMovement(db, { variantId, type, quantity, referenceId = null, note = null, reason = null, stockAfter = null }) {
  // A type the table does not know would fail deep in the database; fail early with a clear message instead.
  if (!MOVEMENT_TYPES.includes(type)) throw new Error(`Unknown stock movement type: ${type}`);
  // Nothing changed, so there is nothing to write.
  if (!quantity) return null;
  const { rows } = await db.query(
    // created_at = clock_timestamp(): the REAL time of this very insert. The default NOW() is the start of the transaction, so
    // two lines written in one product-form save would share a time and could come back in a random order.
    // Real life: numbering the lines in the stock book as you write them.
    `INSERT INTO inventory_movements (tenant_id, variant_id, type, quantity, reference_id, note, reason, stock_after, created_at)
     VALUES (current_setting('app.current_tenant', TRUE)::UUID, $1, $2, $3, $4, $5, $6, $7, clock_timestamp())
     RETURNING id, type, quantity, note, reason, stock_after, created_at`,
    [variantId, type, quantity, referenceId, note, reason, stockAfter]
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
    const movement = await recordMovement(db, { variantId, type: 'import', quantity, note, stockAfter: updated.rows[0].stock });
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
    `SELECT m.id, m.type, m.quantity, m.note, m.reason, m.stock_after, m.reference_id, m.created_at, v.option1_value, v.option2_value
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
      reason: r.reason,
      stockAfter: r.stock_after,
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
    `SELECT m.id, m.type, m.quantity, m.note, m.reason, m.stock_after, m.created_at,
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
    reason: r.reason,
    stockAfter: r.stock_after,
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

    await recordMovement(db, { variantId: inserted.rows[0].id, type: 'adjustment', quantity, note: 'First stock count', reason: 'first_count', stockAfter: quantity });
    await db.query('COMMIT');
    return { variantId: inserted.rows[0].id, stock: inserted.rows[0].stock };
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }
}

// Exported so the Stock list can show the same size words and the same low/out words as everywhere else.
// -----------------------------------------------------------------------------
// reduceStock(db, variantId, quantity, reason, note): take stock OUT by hand (Reduce stock tab).   (Week 30 Day 5, Batch C1c)
//   quantity is a positive number of items to remove; reason is one of REDUCE_REASONS; note is optional free text.
//   Returns { stock, movement } with the new total and the history line (a NEGATIVE adjustment carrying the reason).
//   Errors (StockError): not_found (that size is gone) and too_few (you cannot take out more than you have).
// How it works: ONE atomic UPDATE (stock = stock - n) that only matches when stock >= n, so two taps at once can never
//   push the number below zero, then the history line in the SAME transaction (number and line happen together or not at all).
// Real life: a handbag strap broke while packing: "Reduce 1, Damaged, strap broke while packing" -> stock 2 becomes 1, and the
//   book says "-1 Damaged".
// -----------------------------------------------------------------------------
export async function reduceStock(db, variantId, quantity, reason, note = null) {
  if (!REDUCE_REASONS.includes(reason)) throw new Error(`Unknown reduce reason: ${reason}`);
  await db.query('BEGIN');
  try {
    const updated = await db.query(
      `UPDATE product_variants
          SET stock = stock - $2, updated_at = NOW()
        WHERE id = $1 AND deleted_at IS NULL AND stock >= $2
        RETURNING id, stock`,
      [variantId, quantity]
    );

    if (updated.rowCount === 0) {
      // Either the size is gone, or there is not enough to take out. Look once to tell the owner which.
      const current = await db.query('SELECT stock FROM product_variants WHERE id = $1 AND deleted_at IS NULL', [variantId]);
      await db.query('ROLLBACK');
      if (current.rowCount === 0) throw new StockError('not_found', 'That size was not found');
      throw new StockError('too_few', `You only have ${current.rows[0].stock}, so you cannot reduce by ${quantity}`);
    }

    const movement = await recordMovement(db, {
      variantId, type: 'adjustment', quantity: -quantity, note, reason, stockAfter: updated.rows[0].stock,
    });
    await db.query('COMMIT');
    return { stock: updated.rows[0].stock, movement };
  } catch (err) {
    if (!(err instanceof StockError)) await db.query('ROLLBACK');
    throw err;
  }
}

// -----------------------------------------------------------------------------
// recountStock(db, variantId, counted, note): set the total to what the owner COUNTED on the shelf (Count stock tab).
//   counted is a whole number from 0 up (the controller checks the top). Returns { stock, before, difference, movement }.
//   When the count equals the page's number nothing changes and movement is null (no empty line in the book).
//   Errors (StockError): not_found.
// How it works: the row is locked (SELECT ... FOR UPDATE) so a sale arriving at the same moment waits and the difference
//   is worked out from the number that is really there; then stock is set and ONE line is written: a signed adjustment
//   (counted - before) with reason stock_count and stock_after = counted.
// Real life: the page says 12, the shelf shows 9: Count 9 -> stock becomes 9 and the book says "-3 Counted 9, had 12".
// -----------------------------------------------------------------------------
export async function recountStock(db, variantId, counted, note = null) {
  await db.query('BEGIN');
  try {
    const found = await db.query('SELECT stock FROM product_variants WHERE id = $1 AND deleted_at IS NULL FOR UPDATE', [variantId]);
    if (found.rowCount === 0) throw new StockError('not_found', 'That size was not found');

    const before = found.rows[0].stock;
    const difference = counted - before;
    if (difference === 0) {
      await db.query('COMMIT');
      return { stock: before, before, difference: 0, movement: null };
    }

    await db.query('UPDATE product_variants SET stock = $2, updated_at = NOW() WHERE id = $1', [variantId, counted]);
    const movement = await recordMovement(db, {
      variantId, type: 'adjustment', quantity: difference, note, reason: 'stock_count', stockAfter: counted,
    });
    await db.query('COMMIT');
    return { stock: counted, before, difference, movement };
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }
}

export { sizeLabel, stockLabel };
