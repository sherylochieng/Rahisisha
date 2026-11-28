// =============================================================================
// FILE: apps/api/src/utils/stockLabel.js   (Week 30 Day 3, Batch 4c-1: sizes and stock)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   One small place that decides what a stock number MEANS: "In stock", "Low" or
//   "Sold out". The owner screen, the public shop page and (later) the marketplace all
//   need the same answer, so the rule is written once, here, with nothing else in the
//   file (no database, no web code).
//
// WHY IMPORTANT
//   If two screens used two different rules, a shopper could see "In stock" on one page
//   and "Sold out" on another. Changing the "low" number later should be a one-line edit.
//
// DANGER
//   1. Pure functions only: same input, same output, no side effects. Keep it so, so it
//      stays easy to test and safe to call anywhere.
//   2. A product with NO size rows (stock not tracked) is treated as in stock. If that
//      changed, every product that exists today would suddenly look sold out.
//
// WHAT IT SOLVES
//   "Is this size sold out?" and "Is this whole product sold out?" with one rule.
//
// SYSTEM DESIGN PRINCIPLE
//   DRY and "one source of truth": the threshold (LOW_STOCK_AT) is a named constant in
//   one file. Shoppers only ever receive the label, never the rule or the exact number.
//
// RULES
//   1. 0 or less left  -> sold_out.
//   2. 1 to LOW_STOCK_AT left -> low (the shop page then shows "Only N left").
//   3. More than LOW_STOCK_AT -> in_stock.
//   4. A product is sold_out only when EVERY size is sold out; it is low when the total
//      left across all sizes is LOW_STOCK_AT or less.
//
// PRACTICAL EXAMPLE
//   stockLabel(0) -> 'sold_out'.  stockLabel(2) -> 'low'.  stockLabel(9) -> 'in_stock'.
//   productStockLabel([3, 0, 0]) -> 'low' (3 left in total).  productStockLabel([]) ->
//   'in_stock' (not tracked).
//
// DECISIONS
//   - LOW_STOCK_AT is 3 for every shop for now. A per-shop number can be added later by
//     passing it in as a second argument (the default keeps today's callers working).
//
// WHERE USED
//   services/variants.service.js (owner answers). Later: the public shop answer and the
//   marketplace read function.
//
// TRADEOFFS
//   + Tiny and testable. - One number for every shop, until a shop setting exists.
//
// HOW TO USE
//   import { stockLabel, productStockLabel, LOW_STOCK_AT } from '../utils/stockLabel.js';
//
// =============================================================================

// PIECE BY PIECE
//   LOW_STOCK_AT      = THE "RUNNING OUT" LINE painted on the shelf: at or below this
//                       many, we warn the shopper.
//   stockLabel        = LOOK AT ONE SHELF and say empty, nearly empty, or fine.
//   productStockLabel = LOOK AT ALL THE SHELVES of one product and give one answer.

// The "running out" line. Everything at or below it (but above 0) is "low".
export const LOW_STOCK_AT = 3;

// stockLabel(stock): the label for ONE size.
//   stock = how many are left (a whole number).
//   low   = the line to use; defaults to the shop-wide constant above.
export function stockLabel(stock, low = LOW_STOCK_AT) {
  // Nothing left (or a bad negative number, which the database refuses anyway).
  if (stock <= 0) return 'sold_out';
  // A few left: the shop page shows "Only N left".
  if (stock <= low) return 'low';
  // Plenty.
  return 'in_stock';
}

// productStockLabel(stocks): the label for the WHOLE product.
//   stocks = a list of numbers, one per size, for example [3, 0, 5].
export function productStockLabel(stocks, low = LOW_STOCK_AT) {
  // No size rows = stock is not tracked for this product, so it stays available.
  // Real life: a shop that never counted its stock is not suddenly "sold out".
  if (stocks.length === 0) return 'in_stock';

  // Add up everything left across all sizes.
  const total = stocks.reduce((sum, n) => sum + Math.max(0, n), 0);

  // Same three answers as for one size, but judged on the total.
  return stockLabel(total, low);
}
