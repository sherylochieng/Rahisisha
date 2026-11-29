// =============================================================================
// FILE: apps/api/tests/orderPayment.service.test.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/tests/orderPayment.service.test.md
//   tests        : apps/api/src/services/orderPayment.service.js
//   uses         : apps/api/tests/helpers/stockKit.js
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   Proves the ONE shared "order is paid" step does its two jobs together: marks the
//   order paid and takes the stock, and refuses to run twice.
//
// WHY IMPORTANT
//   Both money paths (the M-Pesa callback and reconcile) depend on this step. If it
//   double-reduces stock or leaves an order half-paid, shops lose money or goods.
//
// DANGER (what breaks without it)
//   A second call for the same order could take the stock twice, or a failed status
//   change could still reduce stock.
//
// WHAT IT SOLVES
//   6 checks: normal sale, refusal when the order is not open, rollback leaves stock
//   alone, short stock never throws, a repeat cannot sell twice, untracked orders.
//
// SYSTEM DESIGN
//   Layer: service test with a real database. Calls run inside BEGIN/COMMIT/ROLLBACK, the
//   same way the callback and reconcile run them.
//
// SYSTEM DESIGN PRINCIPLE
//   Idempotency and atomicity: the same payment confirmed twice must change the world once.
//
// RULES
//   Each test builds its own order. Transactions are opened by the test, as in production
//   (the service never opens one itself).
//
// WHY IT IS USED
//   It is the safety net for orderPayment.service.js.
//
// PRACTICAL EXAMPLE
//   Stock 1, order paid once: stock 0. The same payment confirmed again: refused, stock 0.
//
// DECISIONS
//   Test through a real transaction so rollback behaviour is proven, not assumed.
//
// WHERE USED
//   npm test in apps/api, and CI.
//
// TRADEOFFS
//   + Proves atomicity. - Needs the database (a second or two).
//
// HOW TO USE
//   cd apps/api ; npm test -- orderPayment.service
//
// REUSE IN FUTURE PROJECTS
//   Any "mark invoice paid and do the after-work" step: copy the rollback test.
//
// WHEN SOMETHING GOES WRONG
//   - Test 2 or 4 fails: markOrderPaid stopped throwing for a not-open order, or stock is
//     taken before the status check. Read the REAL LIFE line above the failing test.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   run()      = open a transaction, call markOrderPaid, commit or roll back.
//   each test  = one rule about the "paid" step.

import { markOrderPaid } from '../src/services/orderPayment.service.js';
import { pool } from '../src/db/pool.js';
import {
  withLock, makeTenant, makeProduct, makeOrder,
  stockOf, holdsOf, movementsOf, orderRow, cleanup, closeStockKit,
} from './helpers/stockKit.js';

let T;
beforeAll(async () => { T = await makeTenant('Pay'); });
afterAll(async () => {
  await cleanup([T]);
  await closeStockKit();
  await pool.end();
});

// WHAT THIS IS: run markOrderPaid the way the callback does: inside a transaction that is
// committed on success and rolled back on any error (which is re-thrown).
const run = (orderId) => withLock(T, async (db) => {
  await db.query('BEGIN');
  try {
    const res = await markOrderPaid(db, orderId);
    await db.query('COMMIT');
    return res;
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }
});

// WHAT THIS IS: a dress with `stock` of size M and an order for `qty`.
async function scene(stock, qty = 1, status = 'created') {
  const { ids } = await makeProduct(T, { sizes: [{ label: 'M', stock }] });
  const orderId = await makeOrder(T, [{ variantId: ids.M, quantity: qty, label: 'M' }], { status });
  return { variantId: ids.M, orderId };
}

describe('markOrderPaid (Batch 2)', () => {
  // REAL LIFE: the money arrived. The order is stamped PAID and the shelf count drops by one.
  test('1. marks the order paid and takes the stock', async () => {
    const { variantId, orderId } = await scene(2, 1);
    const res = await run(orderId);
    expect(res.short).toEqual([]);
    expect((await orderRow(T, orderId)).status).toBe('paid');
    expect(await stockOf(T, variantId)).toBe(1);
    expect(await movementsOf(T, orderId)).toHaveLength(1);
  });

  // REAL LIFE: a cancelled or already-paid order cannot be paid again, and the shelf is untouched.
  test('2. an order that is not open is refused and stock is not touched', async () => {
    const { variantId, orderId } = await scene(2, 1, 'cancelled');
    await expect(run(orderId)).rejects.toThrow('order could not be marked paid');
    expect(await stockOf(T, variantId)).toBe(2);
    expect((await orderRow(T, orderId)).status).toBe('cancelled');
  });

  // REAL LIFE: the same payment confirmed twice (callback AND reconcile) sells once only.
  test('3. a second call for the same order cannot sell twice', async () => {
    const { variantId, orderId } = await scene(3, 1);
    await run(orderId);
    await expect(run(orderId)).rejects.toThrow('order could not be marked paid');
    expect(await stockOf(T, variantId)).toBe(2);
    expect(await movementsOf(T, orderId)).toHaveLength(1);
  });

  // REAL LIFE: the item sold out while she paid: she is NOT refused (her money is in),
  // the order is paid, and the shop owner gets a note to refund or restock.
  test('4. short stock never throws: the order is paid and flagged', async () => {
    const { variantId, orderId } = await scene(0, 1);
    const res = await run(orderId);
    expect(res.short).toHaveLength(1);
    expect((await orderRow(T, orderId)).status).toBe('paid');
    expect((await orderRow(T, orderId)).stock_issue).toMatch(/STOCK SHORT/);
    expect(await stockOf(T, variantId)).toBe(0);
  });

  // REAL LIFE: if anything after the status change fails, the whole thing is undone together.
  test('5. a rollback undoes the paid status AND the stock together', async () => {
    const { variantId, orderId } = await scene(2, 1);
    await withLock(T, async (db) => {
      await db.query('BEGIN');
      await markOrderPaid(db, orderId);
      await db.query('ROLLBACK'); // the caller decided to undo
    });
    expect((await orderRow(T, orderId)).status).toBe('created');
    expect(await stockOf(T, variantId)).toBe(2);
  });

  // REAL LIFE: an order whose items have no counted stock (a soda) just becomes paid.
  test('6. an order with no tracked lines is simply marked paid', async () => {
    const orderId = await makeOrder(T, []);
    const res = await run(orderId);
    expect(res.short).toEqual([]);
    expect((await orderRow(T, orderId)).status).toBe('paid');
    expect(await holdsOf(T, orderId)).toEqual([]);
  });
});
