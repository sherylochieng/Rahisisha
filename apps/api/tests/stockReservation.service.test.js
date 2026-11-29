// =============================================================================
// FILE: apps/api/tests/stockReservation.service.test.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/tests/stockReservation.service.test.md
//   tests        : apps/api/src/services/stockReservation.service.js
//   uses         : apps/api/tests/helpers/stockKit.js (builds shops, sizes, orders)
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   Proves, against a real database, that stock is held, re-held, released and sold
//   correctly, and that two payments for the last item at the same moment cannot both win.
//
// WHY IMPORTANT
//   This is the money-adjacent heart of Batch 2. A bug here means a shop sells what it
//   does not have, or shows "sold out" for something it still owns.
//
// DANGER (what breaks without it)
//   The hold and the atomic decrease could silently stop working (for example a changed
//   WHERE clause) and the first sign would be an angry customer.
//
// WHAT IT SOLVES
//   21 checks: availability maths, holds, re-holds, release, sale, short stock, the race,
//   and the database's own unique rule.
//
// SYSTEM DESIGN
//   Layer: service test with a real Postgres (row level security on) through stockKit.
//   Every call runs under a shop lock, exactly like a real request.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the real database for anything about locks and races; a fake database cannot
//   prove them.
//
// RULES
//   1. Each test builds its own product and order (no shared mutable state).
//   2. Expired holds are made by writing expires_at in the past, never by sleeping.
//   3. afterAll cleans up and closes both pools.
//
// WHY IT IS USED
//   It is the safety net for stockReservation.service.js.
//
// PRACTICAL EXAMPLE
//   Stock 1, two orders both want it: exactly one is sold, the other is flagged short.
//
// DECISIONS
//   - Direct SQL setup (stockKit) so the tests can build exact states.
//   - The race test uses two real connections and BEGIN/COMMIT, like two real payments.
//
// WHERE USED
//   npm test in apps/api, and CI (where the database is built from sql/SCHEMA.sql).
//
// TRADEOFFS
//   + Real locks and real constraints. - Slower than unit tests (a second or two).
//
// HOW TO USE
//   cd apps/api ; npm test -- stockReservation.service
//
// REUSE IN FUTURE PROJECTS
//   (a) Ticketing: "two buyers, one seat" race test. (b) Booking: "two clients, one slot".
//   Copy the race test, swap the thing being sold.
//
// WHEN SOMETHING GOES WRONG
//   - "relation stock_reservations has no column order_id": migration 036 is not applied.
//   - Race test fails (both succeed): the atomic UPDATE lost its "AND stock >= qty".
//   - A test hangs: a connection was not released; check withLock in stockKit.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   scene helpers  = tiny local helpers that write holds directly.
//   describe groups: availability, holds, re-hold, release, sale, race, database rule.

import {
  readLineAvailability,
  findAvailabilityProblems,
  expireStaleHolds,
  placeHolds,
  ensureOrderHold,
  releaseOrderHold,
  confirmOrderStock,
} from '../src/services/stockReservation.service.js';
import { pool } from '../src/db/pool.js';
import {
  testPool, withLock, makeTenant, makeProduct, makeOrder, makeAttempt,
  stockOf, holdsOf, movementsOf, orderRow, cleanup, closeStockKit,
} from './helpers/stockKit.js';

let T; // the test shop

beforeAll(async () => { T = await makeTenant('Res'); });
afterAll(async () => {
  await cleanup([T]);
  await closeStockKit();
  await pool.end();
});

// WHAT THIS IS: write a hold row directly. minutes can be negative (already expired).
const insertHold = (orderId, variantId, quantity, minutes = 5, status = 'pending') =>
  withLock(T, (db) => db.query(
    `INSERT INTO stock_reservations (tenant_id, variant_id, order_id, quantity, status, expires_at)
     VALUES ($1, $2, $3, $4, $5, NOW() + make_interval(mins => $6))`,
    [T, variantId, orderId, quantity, status, minutes]));

// WHAT THIS IS: a one-size dress with the given stock, and an order for `qty` of it.
async function scene(stock, qty = 1) {
  const { ids } = await makeProduct(T, { sizes: [{ label: 'M', stock }] });
  const orderId = await makeOrder(T, [{ variantId: ids.M, quantity: qty, label: 'M' }]);
  const lines = [{ key: 'k', variantId: ids.M, quantity: qty, name: 'Ankara dress', variantLabel: 'M' }];
  return { variantId: ids.M, orderId, lines };
}

describe('availability = stock minus live holds', () => {
  // REAL LIFE: Wanjiru is paying for 1 of 3 dresses; Achieng sees 2 left.
  test('1. a live hold is taken off what others can buy', async () => {
    const { variantId, orderId } = await scene(3);
    await insertHold(orderId, variantId, 1);
    const a = await withLock(T, (db) => readLineAvailability(db, [variantId]));
    expect(a.get(variantId)).toEqual({ stock: 3, held: 1, available: 2 });
  });

  // REAL LIFE: Wanjiru walked away; her hold ran out, so the dress is on sale again.
  test('2. an expired hold no longer counts', async () => {
    const { variantId, orderId } = await scene(3);
    await insertHold(orderId, variantId, 1, -1);
    const a = await withLock(T, (db) => readLineAvailability(db, [variantId]));
    expect(a.get(variantId).available).toBe(3);
  });

  // REAL LIFE: a released or confirmed hold is history and never blocks anyone.
  test('3. released and confirmed holds do not count', async () => {
    const { variantId, orderId } = await scene(3);
    await insertHold(orderId, variantId, 1, 5, 'released');
    const o2 = await makeOrder(T, [{ variantId, quantity: 1, label: 'M' }]);
    await insertHold(o2, variantId, 1, 5, 'confirmed');
    const a = await withLock(T, (db) => readLineAvailability(db, [variantId]));
    expect(a.get(variantId).available).toBe(3);
  });

  // REAL LIFE: when Wanjiru taps Pay again, her own hold must not block her.
  test('4. an order\'s own hold is ignored when it checks itself', async () => {
    const { variantId, orderId } = await scene(1);
    await insertHold(orderId, variantId, 1);
    const others = await withLock(T, (db) => readLineAvailability(db, [variantId]));
    const own = await withLock(T, (db) => readLineAvailability(db, [variantId], { excludeOrderId: orderId }));
    expect(others.get(variantId).available).toBe(0);
    expect(own.get(variantId).available).toBe(1);
  });

  // REAL LIFE: an empty basket needs no trip to the database.
  test('5. an empty list asks nothing and returns an empty map', async () => {
    const a = await withLock(T, (db) => readLineAvailability(db, []));
    expect(a.size).toBe(0);
  });

  // REAL LIFE: asking for 2 when 1 is free names the problem and says how many are left.
  test('6. findAvailabilityProblems reports a short size', async () => {
    const { lines } = await scene(1, 2);
    const problems = await withLock(T, (db) => findAvailabilityProblems(db, lines));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ reason: 'not_enough', left: 1 });
  });
});

describe('placing holds', () => {
  // REAL LIFE: the dress is set aside for about 5 minutes (the agreed time).
  test('7. placeHolds writes a pending hold that lasts about 5 minutes', async () => {
    const { orderId, lines } = await scene(2);
    await withLock(T, (db) => placeHolds(db, orderId, lines));
    const holds = await holdsOf(T, orderId);
    expect(holds).toHaveLength(1);
    expect(holds[0]).toMatchObject({ status: 'pending', quantity: 1 });
    const minutes = (new Date(holds[0].expires_at) - Date.now()) / 60000;
    expect(minutes).toBeGreaterThan(4.5);
    expect(minutes).toBeLessThanOrEqual(5.1);
  });

  // REAL LIFE: tapping Pay twice must not hold the dress twice.
  test('8. placing again extends the same hold, never a second row', async () => {
    const { orderId, lines } = await scene(2);
    await withLock(T, (db) => placeHolds(db, orderId, lines));
    await withLock(T, (db) => placeHolds(db, orderId, lines));
    expect(await holdsOf(T, orderId)).toHaveLength(1);
  });

  // REAL LIFE: a soda whose stock is not counted is never held.
  test('9. a line with no size row is not held', async () => {
    const orderId = await makeOrder(T, []);
    await withLock(T, (db) => placeHolds(db, orderId, [{ key: 'soda', variantId: null, quantity: 3 }]));
    expect(await holdsOf(T, orderId)).toHaveLength(0);
  });

  // REAL LIFE: the database itself refuses a second pending hold for one order and size.
  test('10. the database refuses a duplicate pending hold', async () => {
    const { variantId, orderId } = await scene(2);
    await insertHold(orderId, variantId, 1);
    await expect(insertHold(orderId, variantId, 1)).rejects.toThrow(/stock_reservations_order_variant_pending_unique/);
  });

  // REAL LIFE: old holds are tidied; the table does not fill with ghosts.
  test('11. expireStaleHolds marks only the holds whose time ran out', async () => {
    const { variantId, orderId } = await scene(2);
    await insertHold(orderId, variantId, 1, -2);
    const o2 = await makeOrder(T, [{ variantId, quantity: 1, label: 'M' }]);
    await insertHold(o2, variantId, 1, 5);
    const n = await withLock(T, (db) => expireStaleHolds(db));
    expect(n).toBeGreaterThanOrEqual(1);
    expect((await holdsOf(T, orderId))[0].status).toBe('expired');
    expect((await holdsOf(T, o2))[0].status).toBe('pending');
  });
});

describe('holding again when the shopper is slow', () => {
  // REAL LIFE: Wanjiru took 8 minutes; nobody else wanted the dress, so it is held again.
  test('12. an expired hold is renewed if the stock is still free', async () => {
    const { variantId, orderId } = await scene(1);
    await insertHold(orderId, variantId, 1, -3);
    const problems = await withLock(T, (db) => ensureOrderHold(db, orderId));
    expect(problems).toEqual([]);
    const live = (await holdsOf(T, orderId)).filter((h) => h.status === 'pending');
    expect(live).toHaveLength(1);
    expect(new Date(live[0].expires_at) > new Date()).toBe(true);
  });

  // REAL LIFE: Wanjiru took 8 minutes and Achieng is now paying for the last dress: Wanjiru is told.
  test('13. an expired hold is NOT renewed if someone else holds the last one', async () => {
    const { variantId, orderId } = await scene(1);
    await insertHold(orderId, variantId, 1, -3);
    const other = await makeOrder(T, [{ variantId, quantity: 1, label: 'M' }]);
    await insertHold(other, variantId, 1, 5);
    const problems = await withLock(T, (db) => ensureOrderHold(db, orderId));
    expect(problems).toHaveLength(1);
    expect(problems[0].reason).toBe('sold_out');
  });
});

describe('releasing after a failed payment', () => {
  // REAL LIFE: the PIN was wrong and she gave up: the dress goes back on the shelf.
  test('14. a failed payment releases the hold and stock is unchanged', async () => {
    const { variantId, orderId, lines } = await scene(2);
    await withLock(T, (db) => placeHolds(db, orderId, lines));
    const n = await withLock(T, (db) => releaseOrderHold(db, orderId));
    expect(n).toBe(1);
    expect((await holdsOf(T, orderId))[0].status).toBe('released');
    expect(await stockOf(T, variantId)).toBe(2);
  });

  // REAL LIFE: she is paying from two phones; one failed but the other may still succeed.
  test('15. the hold is kept while another payment for the order is still pending', async () => {
    const { orderId, lines } = await scene(2);
    await withLock(T, (db) => placeHolds(db, orderId, lines));
    await makeAttempt(T, orderId);
    const n = await withLock(T, (db) => releaseOrderHold(db, orderId));
    expect(n).toBe(0);
    expect((await holdsOf(T, orderId))[0].status).toBe('pending');
  });
});

describe('the sale (stock goes down)', () => {
  // REAL LIFE: the money arrived: the shelf count drops, and the book says why.
  test('16. confirmOrderStock reduces stock, logs a sale and confirms the hold', async () => {
    const { variantId, orderId, lines } = await scene(3, 2);
    await withLock(T, (db) => placeHolds(db, orderId, lines));
    const short = await withLock(T, (db) => confirmOrderStock(db, orderId));
    expect(short).toEqual([]);
    expect(await stockOf(T, variantId)).toBe(1);
    expect(await movementsOf(T, orderId)).toEqual([{ variant_id: variantId, type: 'sale', quantity: -2 }]);
    expect((await holdsOf(T, orderId))[0].status).toBe('confirmed');
    expect((await orderRow(T, orderId)).stock_issue).toBeNull();
  });

  // REAL LIFE: a late payment found the item gone: stock never goes below zero, the shop is told.
  test('17. when stock is short it is flagged, never negative, and never throws', async () => {
    const { variantId, orderId } = await scene(0, 1);
    const short = await withLock(T, (db) => confirmOrderStock(db, orderId));
    expect(short).toHaveLength(1);
    expect(short[0]).toMatchObject({ variantId, quantity: 1, name: 'Ankara dress, M' });
    expect(await stockOf(T, variantId)).toBe(0);
    expect(await movementsOf(T, orderId)).toEqual([]);
    expect((await orderRow(T, orderId)).stock_issue).toMatch(/STOCK SHORT after payment: 1 x Ankara dress, M/);
  });

  // REAL LIFE: only the stock counted by the shop is touched: a soda has no row to reduce.
  test('18. an order with no tracked lines changes nothing', async () => {
    const orderId = await makeOrder(T, []);
    expect(await withLock(T, (db) => confirmOrderStock(db, orderId))).toEqual([]);
  });

  // REAL LIFE: THE RACE. Two shoppers pay for the last dress at the SAME moment.
  // Exactly one is sold; the other is flagged short; stock ends at 0, not -1.
  test('19. two payments for the last item at once: one wins, one is flagged', async () => {
    const { ids } = await makeProduct(T, { sizes: [{ label: 'M', stock: 1 }] });
    const o1 = await makeOrder(T, [{ variantId: ids.M, quantity: 1, label: 'M' }]);
    const o2 = await makeOrder(T, [{ variantId: ids.M, quantity: 1, label: 'M' }]);

    // Two separate connections, each in its own transaction, started together.
    const payOne = (orderId) => withLock(T, async (db) => {
      await db.query('BEGIN');
      const short = await confirmOrderStock(db, orderId);
      await db.query('COMMIT');
      return short;
    });
    const [s1, s2] = await Promise.all([payOne(o1), payOne(o2)]);

    expect(s1.length + s2.length).toBe(1);           // exactly one was short
    expect(await stockOf(T, ids.M)).toBe(0);          // never -1
  });
});

describe('the check takes a lock', () => {
  // REAL LIFE: while Wanjiru's basket is being checked, Achieng's check for the SAME size must
  // WAIT its turn, so they can never both see "1 left" and both say yes. This test is
  // deterministic (it does not rely on lucky timing): we hold the first check open, and prove
  // the second one cannot finish until the first has committed.
  test('20. a second shopper\'s check waits until the first has finished', async () => {
    const { lines } = await scene(1);
    const c1 = await testPool.connect();
    const c2 = await testPool.connect();
    try {
      for (const c of [c1, c2]) await c.query("SELECT set_config('app.current_tenant', $1, false)", [T]);

      await c1.query('BEGIN');
      await findAvailabilityProblems(c1, lines, { forUpdate: true }); // c1 now holds the lock

      await c2.query('BEGIN');
      let secondDone = false;
      const second = findAvailabilityProblems(c2, lines, { forUpdate: true }).then(() => { secondDone = true; });

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(secondDone).toBe(false);   // still waiting: the lock works

      await c1.query('COMMIT');         // the first shopper finishes
      await second;
      expect(secondDone).toBe(true);    // now the second can go
      await c2.query('COMMIT');
    } finally {
      for (const c of [c1, c2]) {
        await c.query('ROLLBACK').catch(() => {});
        await c.query("SELECT set_config('app.current_tenant', '', false)").catch(() => {});
        c.release();
      }
    }
  });

  // REAL LIFE (found by CI, Week 30 Day 3): Wanjiru and Achieng both press Pay for the LAST
  // dress. Achieng's check waits in the queue while Wanjiru finishes. When Wanjiru's hold is
  // saved, Achieng must SEE it and be refused. Before the fix she counted the holds as they
  // were before she started waiting, saw none, and both were let in (about 1 run in 12).
  // This test makes that order of events happen EVERY time, so it cannot pass by luck.
  test('21. a check that waited for the lock sees the hold saved by the one before it', async () => {
    const { lines, orderId } = await scene(1);
    const c1 = await testPool.connect();
    const c2 = await testPool.connect();
    try {
      for (const c of [c1, c2]) await c.query("SELECT set_config('app.current_tenant', $1, false)", [T]);

      await c1.query('BEGIN');
      await findAvailabilityProblems(c1, lines, { forUpdate: true });   // Wanjiru takes the lock
      await placeHolds(c1, orderId, lines);                              // and saves her hold (not committed yet)

      await c2.query('BEGIN');
      const second = findAvailabilityProblems(c2, lines, { forUpdate: true }); // Achieng starts and waits
      await new Promise((resolve) => setTimeout(resolve, 300));

      await c1.query('COMMIT');                                          // Wanjiru finishes
      const problems = await second;
      expect(problems).toHaveLength(1);                                  // Achieng is refused: nothing left
      await c2.query('COMMIT');
    } finally {
      for (const c of [c1, c2]) {
        await c.query('ROLLBACK').catch(() => {});
        await c.query("SELECT set_config('app.current_tenant', '', false)").catch(() => {});
        c.release();
      }
    }
  });
});
