// =============================================================================
// FILE: apps/api/tests/helpers/stockKit.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/tests/helpers/stockKit.md
//   used by      : apps/api/tests/stockReservation.service.test.js
//                  apps/api/tests/orderPayment.service.test.js
//                  apps/api/tests/payments.stock.test.js
//                  apps/api/tests/isolation/stockReservation.cross-tenant.test.js
//   sibling      : apps/api/tests/helpers/categoryKit.js (the same idea for categories)
//
// WHY THIS FILE EXISTS
//   Four new test files all need the same scene: a shop, a product with sizes and stock,
//   an order with lines, a pending payment, and a way to look inside the database. This
//   file builds that scene ONCE so each test file only says WHAT it checks.
//
// WHY IMPORTANT
//   If the way a shop, size or order is created changes (a new column, a new rule), you
//   fix it here once, not in four files.
//
// DANGER (what breaks without it)
//   Four copies drift apart. One test then fails for a reason that has nothing to do with
//   what it tests (an old way of inserting a size), and you waste an hour on it.
//
// WHAT IT SOLVES
//   makeTenant(label)                          -> a new shop id
//   makeProduct(tenantId, { sizes })           -> { productId, ids: { M: variantId, ... } }
//   makeOrder(tenantId, lines, { status })     -> orderId (with its order_items)
//   makeAttempt(tenantId, orderId, opts)       -> a pending M-Pesa attempt
//   stockOf / holdsOf / movementsOf / orderRow -> look inside the database
//   cleanup(tenantIds) and closeStockKit()     -> tidy up after the test file
//
// SYSTEM DESIGN
//   Layer: test helper (not a test: no .test.js in the name, so Jest does not run it).
//     test file -> stockKit -> testPool (a SEPARATE connection pool) -> Postgres
//   It talks to the database directly (not through the API) so a test can build exact
//   situations (a hold that has already expired, stock of exactly 1).
//
// SYSTEM DESIGN PRINCIPLE
//   DRY and separation of concerns: tests say WHAT, the kit knows HOW. Every query runs
//   under the same shop lock the app uses (app.current_tenant), so row level security is
//   exercised for real.
//
// RULES
//   1. Always act through withLock(tenantId, ...): never as a superuser that bypasses RLS.
//   2. Use unique names (random tag) so parallel test files never collide.
//   3. Never log phone numbers or secrets.
//
// WHY IT IS USED
//   Setting the scene takes about 15 lines per test without it.
//
// PRACTICAL EXAMPLE
//   const t = await makeTenant('A');
//   const { ids } = await makeProduct(t, { sizes: [{ label: 'M', stock: 1 }] });
//   const orderId = await makeOrder(t, [{ variantId: ids.M, quantity: 1, label: 'M' }]);
//
// DECISIONS
//   - Direct SQL instead of the HTTP API for setup: faster, and it can build states the
//     API refuses (expired holds, zero stock).
//
// WHERE USED
//   The four test files listed above.
//
// TRADEOFFS
//   + Fast and exact. - It mirrors table columns, so a column change must be copied here.
//
// HOW TO USE
//   import { makeTenant, makeProduct, makeOrder, stockOf, cleanup, closeStockKit } from './helpers/stockKit.js';
//   afterAll(async () => { await cleanup([t]); await closeStockKit(); });
//
// REUSE IN FUTURE PROJECTS
//   (a) Any multi-tenant app with row level security: copy withLock and makeTenant.
//   (b) A booking app: replace makeProduct with makeSlot. Keep the "act as one tenant" idea.
//   First test to run: stockReservation.service.test.js.
//
// WHEN SOMETHING GOES WRONG
//   - "violates row-level security policy": a query ran outside withLock. Wrap it.
//   - "violates foreign key constraint": cleanup order. Delete attempts, then orders.
//   - Test hangs at the end: closeStockKit() was not awaited in afterAll.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   testPool     = our own door into the database.
//   withLock     = "act as one shop": set the shop lock, run, then let go.
//   makeTenant   = open a new test shop.
//   makeProduct  = a product with sizes and stock.
//   makeOrder    = an order slip with its lines.
//   makeAttempt  = a pending M-Pesa payment.
//   stockOf ...  = look inside.
//   cleanup      = clear the shelves.

import crypto from 'node:crypto';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Our own connection pool, separate from the app's, used to set things up and look inside.
export const testPool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// A random tag so two test files never use the same names.
const rand = crypto.randomBytes(4).toString('hex');
let counter = 0;

// withLock(tenantId, fn): borrow a connection, lock it to ONE shop (the same setting the
// API uses), run fn(db), then unlock and return it. Real life: take one kiosk's key, work
// inside that kiosk, give the key back.
export async function withLock(tenantId, fn) {
  const c = await testPool.connect();
  try {
    await c.query("SELECT set_config('app.current_tenant', $1, false)", [tenantId]);
    return await fn(c);
  } finally {
    // If the work failed in the middle of a transaction, the connection is "aborted" and
    // would refuse the next command (and then never be returned, so the whole test run
    // would hang). ROLLBACK first puts it back in order. It does nothing when no
    // transaction is open. Real life: tidy the till before handing the key back.
    await c.query('ROLLBACK').catch(() => {});
    await c.query("SELECT set_config('app.current_tenant', '', false)").catch(() => {});
    c.release();
  }
}

// makeTenant(label) -> the id of a brand new shop.
export async function makeTenant(label) {
  counter += 1;
  const { rows } = await testPool.query(
    'INSERT INTO tenants (name, slug) VALUES ($1, $2) RETURNING id',
    [`SK ${label} ${rand}`, `sk-${label.toLowerCase()}-${rand}-${counter}`]
  );
  return rows[0].id;
}

// makeProduct(tenantId, { name, priceCents, sizes })
//   sizes: [{ label: 'M', stock: 1, priceCents?: number }, ...]
//   A size with label null makes the "plain stock number" row (no size name).
//   Returns { productId, ids } where ids is { M: variantId, ... } (key 'plain' for null).
export async function makeProduct(tenantId, { name = 'Ankara dress', priceCents = 250000, sizes = [{ label: 'M', stock: 1 }] } = {}) {
  return withLock(tenantId, async (db) => {
    const hasNames = sizes.some((s) => s.label);
    const p = await db.query(
      `INSERT INTO products (tenant_id, name, price_cents, status, option1_name)
       VALUES ($1, $2, $3, 'active', $4) RETURNING id`,
      [tenantId, name, priceCents, hasNames ? 'Size' : null]
    );
    const productId = p.rows[0].id;
    const ids = {};
    for (const s of sizes) {
      const v = await db.query(
        `INSERT INTO product_variants (tenant_id, product_id, option1_value, stock, price_cents)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [tenantId, productId, s.label ?? null, s.stock, s.priceCents ?? null]
      );
      ids[s.label ?? 'plain'] = v.rows[0].id;
    }
    return { productId, ids };
  });
}

// makeOrder(tenantId, lines, { status, totalCents })
//   lines: [{ variantId, quantity, label, name, unitPriceCents }]
//   Writes a customer, the order and one order_item per line (with the size id and words,
//   exactly like checkout does). Returns the order id.
export async function makeOrder(tenantId, lines, { status = 'created', totalCents } = {}) {
  return withLock(tenantId, async (db) => {
    const phone = `07${String(crypto.randomInt(0, 100000000)).padStart(8, '0')}`;
    const cust = await db.query(
      'INSERT INTO customers (tenant_id, phone) VALUES ($1, $2) RETURNING id', [tenantId, phone]);
    const total = totalCents ?? lines.reduce((s, l) => s + (l.unitPriceCents ?? 250000) * l.quantity, 0);
    const ord = await db.query(
      `INSERT INTO orders (tenant_id, customer_id, total_cents, channel, status)
       VALUES ($1, $2, $3, 'web', $4) RETURNING id`,
      [tenantId, cust.rows[0].id, total, status]
    );
    for (const l of lines) {
      await db.query(
        `INSERT INTO order_items
                (tenant_id, order_id, variant_id, product_name, variant_label, unit_price_cents, quantity)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [tenantId, ord.rows[0].id, l.variantId, l.name ?? 'Ankara dress', l.label ?? null,
         l.unitPriceCents ?? 250000, l.quantity]
      );
    }
    return ord.rows[0].id;
  });
}

// makeAttempt(tenantId, orderId, { amountCents }) -> { id, checkout }
// A PENDING M-Pesa attempt with a unique checkout id.
export async function makeAttempt(tenantId, orderId, { amountCents = 250000 } = {}) {
  const checkout = `ws_CO_${rand}_${crypto.randomBytes(4).toString('hex')}`;
  const id = await withLock(tenantId, async (db) => (await db.query(
    `INSERT INTO payment_attempts
            (tenant_id, order_id, amount_cents, phone, checkout_request_id, merchant_request_id)
     VALUES ($1, $2, $3, '254711111111', $4, $5) RETURNING id`,
    [tenantId, orderId, amountCents, checkout, `mr-${checkout}`]
  )).rows[0].id);
  return { id, checkout };
}

// Look inside the database, always under the shop lock.
export const stockOf = (tenantId, variantId) => withLock(tenantId, async (db) =>
  (await db.query('SELECT stock FROM product_variants WHERE id = $1', [variantId])).rows[0].stock);

export const holdsOf = (tenantId, orderId) => withLock(tenantId, async (db) =>
  (await db.query(
    'SELECT variant_id, quantity, status, expires_at FROM stock_reservations WHERE order_id = $1 ORDER BY created_at, id',
    [orderId])).rows);

export const movementsOf = (tenantId, orderId) => withLock(tenantId, async (db) =>
  (await db.query(
    'SELECT variant_id, type, quantity FROM inventory_movements WHERE reference_id = $1', [orderId])).rows);

export const orderRow = (tenantId, orderId) => withLock(tenantId, async (db) =>
  (await db.query('SELECT status, source, stock_issue FROM orders WHERE id = $1', [orderId])).rows[0]);

// cleanup(tenantIds): remove everything the test created. Attempts first (they point at
// orders with ON DELETE RESTRICT), then the shop; the rest cascades.
export async function cleanup(tenantIds) {
  for (const t of tenantIds) {
    await withLock(t, async (db) => {
      await db.query('DELETE FROM payment_attempts');
      await db.query('DELETE FROM wallet_entries');
    });
  }
  await testPool.query('DELETE FROM tenants WHERE id = ANY($1)', [tenantIds]);
}

// closeStockKit(): close our pool so Jest can exit. Call it in afterAll.
export async function closeStockKit() {
  await testPool.end();
}
