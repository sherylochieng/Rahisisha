// =============================================================================
// FILE: apps/api/src/services/variants.service.js   (Week 30 Day 3, Batch 4c-1: sizes and stock)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   All the database work for a product's options and stock ("Size: S, M, L",
//   "Pattern: Floral, Kitenge", and how many of each). The controller handles the web
//   request; this file handles the database. One job per file.
//
// WHY IMPORTANT
//   Stock is money. A wrong number here means selling what is not there, or hiding what
//   is. The save is done in ONE transaction (all or nothing), and it refuses to overwrite
//   stock that changed since the owner opened the page.
//
// DANGER
//   1. Every query uses the shop-locked connection (req.db). Row level security means
//      one shop can never read or change another shop's sizes, even without a WHERE.
//   2. The save is a "replace the whole list" operation. Rows missing from the list are
//      removed (soft delete). The stale check (updated_at) is what stops an old page from
//      wiping newer stock. Do not remove it.
//   3. BEGIN/COMMIT are explicit because the connection does not start a transaction by
//      itself. Always ROLLBACK on any error.
//
// WHAT IT SOLVES
//   "Show me my product's options and stock" and "save the whole table in one go".
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns (SQL here, web rules in the controller, the meaning of a stock
//   number in utils/stockLabel.js) and optimistic concurrency: instead of locking the
//   owner's screen, we let anyone work, and refuse only a save that would overwrite a
//   newer change. That stays fast under pressure and still never loses stock.
//
// RULES
//   1. The service throws VariantsError with a short code; the controller turns the code
//      into an HTTP answer. The service never touches req or res.
//   2. Codes: not_found (no such product), stale (changed since you opened it),
//      unknown_variant (an id that is not this product's), duplicate (same choice twice).
//   3. Old rows are soft-deleted (deleted_at), never erased, so later orders can still
//      point at them.
//
// PRACTICAL EXAMPLE
//   Mama Njeri opens her dress, sees S=3, M=5. A customer buys one M (Batch 5), so M=4.
//   Her old page still says M=5. If she saves, the row's updated_at no longer matches, so
//   the save is refused with "stale" and she is asked to refresh. Her 4 is never replaced
//   by an old 5.
//
// DECISIONS
//   - One bulk save (readVariantSet / replaceVariants) instead of many tiny endpoints:
//     it matches the single "Add product" button and is atomic.
//   - The product row is locked (FOR UPDATE) during a save, so two saves of the same
//     product take turns instead of colliding.
//   - A two-row swap (S becomes M while M becomes S) can hit the unique index mid-way and
//     is reported as "duplicate". Rare; the owner just renames in two saves.
//
// WHERE USED
//   controllers/variants.controller.js
//
// TRADEOFFS
//   + Atomic, safe against stale pages, simple for the web form.
//   - A stale save refuses the WHOLE save, not only the changed row. The owner refreshes
//     and tries again, which is rare and clear.
//
// HOW TO USE
//   import { readVariantSet, replaceVariants, VariantsError } from '../services/variants.service.js';
//   const data = await readVariantSet(req.db, productId);
//
// =============================================================================
//
// UPDATE (Week 30 Day 7, Batch C2: cost price per size): product_variants gained cost_cents (what ONE of this size costs the shop). It is read
// with the sizes (toVariant, readRows) and saved with them (replaceVariants). RULE: a save that does not mention cost KEEPS the stored cost
// (oldCost), null clears it, a number sets it, so an older page can never erase costs. The cost goes only to the signed-in owner; the storefront
// services never select it. Migration: sql/migrations/043_cost_price.sql. Tests: tests/variants.cost.test.js, tests/isolation/cost.cross-tenant.test.js.

// PIECE BY PIECE
//   VariantsError     = A LABELLED SLIP: "this went wrong, reason: stale".
//   toVariant / toSet = TURN DATABASE ROWS INTO THE SHAPE THE WEB SEES (with labels).
//   readProduct       = "DOES THIS PRODUCT EXIST FOR THIS SHOP?"
//   readVariantSet    = "SHOW ME THE WHOLE TABLE".
//   replaceVariants   = "SAVE THE WHOLE TABLE": lock, rename options, update, add, remove.

import { stockLabel, productStockLabel } from '../utils/stockLabel.js';
// (Week 30 Day 5, Batch C1) recordMovement writes one line in the stock history for every stock change made here
import { recordMovement } from './stockMovements.service.js';

// A named kind of error, so the controller can tell "stale" from "not found".
export class VariantsError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// toVariant: one database row -> what the web sees. stock_label comes from the shared
// rule, so no screen ever needs to know what "low" means.
function toVariant(row) {
  return {
    id: row.id,
    option1_value: row.option1_value,
    option2_value: row.option2_value,
    stock: row.stock,
    price_cents: row.price_cents,
    // (Week 30 Day 7, C2) what ONE of this size costs the shop (whole cents), or null when not set. The shop's own number: it is
    // only ever sent to the signed-in owner, never to buyers (the storefront services do not select it).
    cost_cents: row.cost_cents,
    stock_label: stockLabel(row.stock),
    // The web sends this back on save, so we can tell if the row changed meanwhile.
    updated_at: row.updated_at,
  };
}

// toSet: the product's option names + all its rows + the product-level label.
function toSet(product, rows) {
  return {
    option1_name: product.option1_name,
    option2_name: product.option2_name,
    stock_label: productStockLabel(rows.map((r) => r.stock)),
    variants: rows.map(toVariant),
  };
}

// readProduct: the product's id and option names, or null when it is not this shop's
// (or was deleted). Row level security hides other shops' products, so "not found" and
// "not yours" look identical, which is what we want.
export async function readProduct(db, productId, forUpdate = false) {
  const { rows } = await db.query(
    `SELECT id, option1_name, option2_name
       FROM products
      WHERE id = $1 AND deleted_at IS NULL
      ${forUpdate ? 'FOR UPDATE' : ''}`,
    [productId]
  );
  return rows[0] ?? null;
}

// The live rows of a product, oldest first, so the owner's table keeps its order.
async function readRows(db, productId) {
  const { rows } = await db.query(
    `SELECT id, option1_value, option2_value, stock, price_cents, cost_cents, updated_at
       FROM product_variants
      WHERE product_id = $1 AND deleted_at IS NULL
      ORDER BY created_at, id`,
    [productId]
  );
  return rows;
}

// readVariantSet: the whole table for the owner. Returns null if the product is not
// this shop's.
export async function readVariantSet(db, productId) {
  const product = await readProduct(db, productId);
  if (!product) return null;
  return toSet(product, await readRows(db, productId));
}

// replaceVariants: save the whole table in ONE transaction.
//   input = { option1Name, option2Name, variants: [{ id?, updatedAt?, option1Value,
//             option2Value, stock, priceCents, costCents? }] }  (already checked by the controller)
//   (Week 30 Day 7, C2) costCents: a whole number = set it, null = clear it, left out (undefined) = keep what is stored.
export async function replaceVariants(db, tenantId, productId, input) {
  // BEGIN: everything below is saved together, or not at all.
  await db.query('BEGIN');
  try {
    // 1. Find the product AND lock it, so two saves of the same product take turns.
    const product = await readProduct(db, productId, true);
    if (!product) throw new VariantsError('not_found', 'Product not found');

    // 2. Save the option names (or clear them when the product has no options).
    await db.query(
      `UPDATE products SET option1_name = $2, option2_name = $3, updated_at = NOW()
        WHERE id = $1`,
      [productId, input.option1Name, input.option2Name]
    );

    // 3. Which rows exist now? Used to spot unknown ids and rows to remove.
    const existing = await readRows(db, productId);
    const existingIds = new Set(existing.map((r) => r.id));
    const keptIds = new Set(input.variants.filter((v) => v.id).map((v) => v.id));
    // (Week 30 Day 5, Batch C1) What each row held when this save began, so we can write the CHANGE into the stock history.
    // Real life: reading the number on the shelf tag before the owner crosses it out and writes a new one.
    const oldStock = new Map(existing.map((r) => [r.id, r.stock]));
    // (Week 30 Day 7, C2) What each row's cost was when this save began. A save that does not mention cost (an older page, or a
    // form that has no cost box) must KEEP it, not wipe it. Real life: changing a size's stock must not erase the cost you typed yesterday.
    const oldCost = new Map(existing.map((r) => [r.id, r.cost_cents]));

    // An id that is not this product's (or was already removed) is refused.
    for (const id of keptIds) {
      if (!existingIds.has(id)) {
        throw new VariantsError('unknown_variant', 'One of the rows does not belong to this product');
      }
    }

    // 4. Remove rows the owner took out (soft delete: kept for old orders). Done FIRST,
    //    so a removed choice can be re-added in the same save without clashing.
    for (const row of existing) {
      if (!keptIds.has(row.id)) {
        await db.query(
          'UPDATE product_variants SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1',
          [row.id]
        );
      }
    }

    // 5. Update the rows that stay, and add the new ones.
    for (const v of input.variants) {
      if (v.id) {
        // The stale check: only update if the row is still as the owner saw it.
        // date_trunc(...'milliseconds') because JavaScript dates keep milliseconds only,
        // while the database keeps microseconds.
        const result = await db.query(
          `UPDATE product_variants
              SET option1_value = $3, option2_value = $4, stock = $5,
                  price_cents = $6, cost_cents = $8, updated_at = NOW()
            WHERE id = $1 AND product_id = $2
              AND date_trunc('milliseconds', updated_at) = $7::timestamptz`,
          [v.id, productId, v.option1Value, v.option2Value, v.stock, v.priceCents, v.updatedAt,
            // undefined = "not mentioned" -> keep the old cost; null = "clear it"; a number = the new cost.
            v.costCents === undefined ? oldCost.get(v.id) ?? null : v.costCents]
        );
        if (result.rowCount === 0) {
          throw new VariantsError(
            'stale',
            'Your stock changed since you opened this page. Please refresh and try again.'
          );
        }
        // (Week 30 Day 5, Batch C1) The save went through, so the number really changed from oldStock to v.stock.
        // Write the difference ("+4" or "-2") in the same transaction; an unchanged number writes nothing.
        // The stale check above guarantees nothing sold in between, so the difference is exact.
        // Real life: "+4, Changed in the product form" in the stock book.
        await recordMovement(db, {
          variantId: v.id,
          type: 'adjustment',
          quantity: v.stock - oldStock.get(v.id),
          note: 'Changed in the product form',
        });
      } else {
        const created = await db.query(
          // created_at = clock_timestamp(): the REAL time of this very insert. NOW() would
          // give every row in this save the same time, and the owner's table would come
          // back in a random order. Real life: numbering the rows as you write them.
          `INSERT INTO product_variants
             (tenant_id, product_id, option1_value, option2_value, stock, price_cents, cost_cents, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, clock_timestamp())
           RETURNING id`,
          [tenantId, productId, v.option1Value, v.option2Value, v.stock, v.priceCents, v.costCents ?? null]
        );
        // (Week 30 Day 5, Batch C1) A new size that starts with stock: write its starting number as the first line of its
        // history (a size that starts at 0 has nothing to record). Before this change the INSERT had no RETURNING.
        // Real life: opening a new page in the stock book with "+5 to start".
        await recordMovement(db, {
          variantId: created.rows[0]?.id,
          type: 'adjustment',
          quantity: v.stock,
          note: 'Starting stock when the size was added',
        });
      }
    }

    // 6. Read the saved table back, so the answer is exactly what is now stored.
    const saved = await readRows(db, productId);
    const names = { option1_name: input.option1Name, option2_name: input.option2Name };
    await db.query('COMMIT');
    return toSet(names, saved);
  } catch (err) {
    // Anything went wrong: undo every step above.
    await db.query('ROLLBACK');
    // 23505 = the database's own "this choice already exists" (the unique index).
    if (err.code === '23505') {
      throw new VariantsError('duplicate', 'Two rows have the same choice. Each choice can only appear once.');
    }
    throw err;
  }
}
