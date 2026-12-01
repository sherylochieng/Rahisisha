**FILE: apps/api/tests/helpers/orderKit.js**

## RELATED FILES

- [apps/api/tests/helpers/orderKit.js](../../../tests/helpers/orderKit.js) the file itself
- apps/api/docs/tests/helpers/orderKit.md its guide
- [apps/api/tests/helpers/categoryKit.js](../../../tests/helpers/categoryKit.js) signupTestShop and readShopSlug, used together with this kit
- [apps/api/tests/orderDelivery.routes.test.js](../../../tests/orderDelivery.routes.test.js) uses makeOrder
- [apps/api/tests/orderTracking.routes.test.js](../../../tests/orderTracking.routes.test.js) uses makeOrder
- [apps/api/tests/isolation/orderDelivery.cross-tenant.test.js](../../../tests/isolation/orderDelivery.cross-tenant.test.js) uses makeOrder

## WHY THIS FILE EXISTS

three test files need an order in a known status (paid, packed, delivered...) without running the whole M-Pesa checkout. This kit makes one with plain SQL, locked to one shop.

## WHY IMPORTANT

one helper means the three tests build orders the same way, and a schema change is fixed in one place (DRY).

## DANGER

it writes real rows into the test database. Every row belongs to a brand new test shop, so nothing of a real shop is touched. Never point it at a real shop id.

## WHAT IT SOLVES

skips the slow, mock-heavy checkout and payment steps when the thing under test is only what happens AFTER payment.

## SYSTEM DESIGN PRINCIPLE

test helpers are code too: one job, one file, no copies.

## HOW TO USE (worked example)

```js
const { orderId } = await makeOrder(tenantId, { status: 'paid', items: [{ name: 'Dress', price: 150000, qty: 2 }] });
```

## LINE BY LINE

```js
import crypto from 'node:crypto';
import { pool } from '../../src/db/pool.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export async function asShop(tenantId, sql, params = []) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query("SELECT set_config('app.current_tenant', $1, true)", [tenantId]);
    const r = await c.query(sql, params);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
```
WHAT THIS IS: runs SQL as one shop, like the shop's own connection (the shop lock is switched on for this transaction only).

```js
export async function makeOrder(tenantId, opts = {}) {
  const {
    status = 'paid',
    name = 'Wanjiru',
    items = [{ name: 'Maxi dress', price: 150000, qty: 2 }],
  } = opts;
  const customerPhone = `2547${String(crypto.randomInt(0, 100000000)).padStart(8, '0')}`;
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
```
WHAT THIS IS: makes one customer, one order in the given status, its lines, and (when paid or later) a paid M-Pesa attempt. Returns { orderId, customerPhone, receipt }. A unique stored-shape phone per order (customers are unique per shop and phone).

```js
  const cust = await asShop(
    tenantId,
    `INSERT INTO customers (tenant_id, phone, name, channel) VALUES ($1, $2, $3, 'web') RETURNING id`,
    [tenantId, customerPhone, name]
  );
  const order = await asShop(
    tenantId,
    `INSERT INTO orders (tenant_id, customer_id, status, channel, total_cents)
     VALUES ($1, $2, $3, 'web', $4) RETURNING id`,
    [tenantId, cust.rows[0].id, status, total]
  );
  const orderId = order.rows[0].id;
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
  for (const i of items) {
    await asShop(
      tenantId,
      `INSERT INTO order_items (tenant_id, order_id, product_name, unit_price_cents, quantity)
       VALUES ($1, $2, $3, $4, $5)`,
      [tenantId, orderId, i.name, i.price, i.qty]
    );
  }
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
  let receipt = null;
  if (status !== 'created') {
    receipt = `TST${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    await asShop(
      tenantId,
      `INSERT INTO payment_attempts (tenant_id, order_id, amount_cents, phone, status, mpesa_reference)
       VALUES ($1, $2, $3, $4, 'paid', $5)`,
      [tenantId, orderId, total, customerPhone, receipt]
    );
  }
  return { orderId, customerPhone, receipt };
}
```
An unpaid order has no paid attempt; every later status does (that is how the real flow ends up).

## WHEN SOMETHING GOES WRONG

an insert fails with a NOT NULL error -> the orders table gained a required column; add it to makeOrder.

## IF YOU ONLY READ THIS PART

one helper means the three tests build orders the same way, and a schema change is fixed in one place (DRY).

Use it like this: `const { orderId } = await makeOrder(tenantId, { status: 'paid', items: [{ name: 'Dress', price: 150000, qty: 2 }] });`
