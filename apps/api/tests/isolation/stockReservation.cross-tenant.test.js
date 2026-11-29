// =============================================================================
// FILE: apps/api/tests/isolation/stockReservation.cross-tenant.test.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/tests/isolation/stockReservation.cross-tenant.test.md
//   tests        : apps/api/src/services/stockReservation.service.js (under row level security)
//   uses         : apps/api/tests/helpers/stockKit.js
//   sibling      : apps/api/tests/isolation/storefrontProduct.cross-tenant.test.js
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   Rahisisha holds many shops in one database. These tests prove that one shop can never
//   hold, see, release or SELL another shop's stock, even if a request carried the other
//   shop's ids.
//
// WHY IMPORTANT
//   Stock is money. A leak across shops would let shop B reduce shop A's stock or read how
//   much shop A holds.
//
// DANGER (what breaks without it)
//   A query that forgets the shop lock would still "work" in a single-shop test and leak in
//   production. Only a two-shop test finds it.
//
// WHAT IT SOLVES
//   5 checks with two shops (A and B), each using the other's ids.
//
// SYSTEM DESIGN
//   Layer: isolation test (real database, forced row level security, two shop locks).
//
// SYSTEM DESIGN PRINCIPLE
//   Defence in depth and least privilege: the database itself refuses cross-shop access, so
//   even a bug in the service cannot leak.
//
// RULES
//   Every operation runs under the OTHER shop's lock and must find or change nothing.
//
// WHY IT IS USED
//   It runs in the pre-push hook with the other isolation tests.
//
// PRACTICAL EXAMPLE
//   Shop B calls confirmOrderStock with shop A's order id: nothing in A changes.
//
// DECISIONS
//   Use the real service functions (not raw SQL) so the test proves the service is safe too.
//
// WHERE USED
//   npm run test:isolation in apps/api, the pre-push hook and CI.
//
// TRADEOFFS
//   + Strong proof. - Needs the database.
//
// HOW TO USE
//   cd apps/api ; npm run test:isolation
//
// REUSE IN FUTURE PROJECTS
//   Any multi-tenant app: copy the "act as B on A's ids" pattern for each new table.
//
// WHEN SOMETHING GOES WRONG
//   A failure means a query ran without the shop lock or a table lost its policy. Treat as urgent.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   A, B   = two shops. Each test uses B's lock with A's ids.

import {
  readLineAvailability, placeHolds, releaseOrderHold, confirmOrderStock, ensureOrderHold,
} from '../../src/services/stockReservation.service.js';
import { pool } from '../../src/db/pool.js';
import {
  withLock, makeTenant, makeProduct, makeOrder, stockOf, holdsOf, orderRow, cleanup, closeStockKit,
} from '../helpers/stockKit.js';

let A; let B; let variantA; let orderA;

beforeAll(async () => {
  A = await makeTenant('IsoA');
  B = await makeTenant('IsoB');
  const { ids } = await makeProduct(A, { sizes: [{ label: 'M', stock: 2 }] });
  variantA = ids.M;
  orderA = await makeOrder(A, [{ variantId: variantA, quantity: 1, label: 'M' }]);
  await withLock(A, (db) => placeHolds(db, orderA, [{ variantId: variantA, quantity: 1 }]));
});

afterAll(async () => {
  await cleanup([A, B]);
  await closeStockKit();
  await pool.end();
});

describe('stock isolation between shops (Batch 2)', () => {
  // REAL LIFE: shop B asks "how much of that size is free?" about shop A's dress: it does not exist for B.
  test('1. shop B cannot read shop A\'s stock or holds', async () => {
    const a = await withLock(B, (db) => readLineAvailability(db, [variantA]));
    expect(a.size).toBe(0);
  });

  // REAL LIFE: shop B tries to take shop A's dress off the shelf: nothing happens.
  test('2. shop B cannot sell shop A\'s stock', async () => {
    const short = await withLock(B, (db) => confirmOrderStock(db, orderA));
    expect(short).toEqual([]);
    expect(await stockOf(A, variantA)).toBe(2);
    expect((await holdsOf(A, orderA))[0].status).toBe('pending');
  });

  // REAL LIFE: shop B tries to cancel shop A's customer's hold: nothing happens.
  test('3. shop B cannot release shop A\'s hold', async () => {
    const n = await withLock(B, (db) => releaseOrderHold(db, orderA));
    expect(n).toBe(0);
    expect((await holdsOf(A, orderA))[0].status).toBe('pending');
  });

  // REAL LIFE: shop B cannot extend or create holds on shop A's order.
  test('4. shop B cannot hold or re-hold shop A\'s order', async () => {
    const problems = await withLock(B, (db) => ensureOrderHold(db, orderA));
    expect(problems).toEqual([]); // B sees no lines for that order, so there is nothing to hold
    expect(await holdsOf(A, orderA)).toHaveLength(1);
  });

  // REAL LIFE: shop B cannot mark shop A's order as having a stock problem.
  test('5. shop A\'s order is untouched by shop B\'s calls', async () => {
    expect((await orderRow(A, orderA)).stock_issue).toBeNull();
  });
});
