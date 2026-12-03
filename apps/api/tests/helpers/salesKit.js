// =============================================================================
// FILE: apps/api/tests/helpers/salesKit.js   (Week 30 Day 5, Overview and Sales tests)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/helpers/salesKit.md
//   Imports:  apps/api/tests/helpers/categoryKit.js (signupTestShop), apps/api/tests/helpers/orderKit.js (makeOrder, asShop)
//   Used by:  apps/api/tests/sales.happy-path.test.js, apps/api/tests/dashboard.overview.test.js,
//             apps/api/tests/isolation/sales.cross-tenant.test.js
//
// WHY THIS FILE EXISTS: three test files need the SAME small shop with known orders. Building it once keeps the numbers
//   in one place (DRY): if a number changes, it changes here only.
// WHY IMPORTANT / DANGER: if the world here is wrong, every sales test checks the wrong answer. Each number is written
//   next to the order that makes it, so you can add it up by hand.
// SYSTEM DESIGN: test helper layer. test -> buildSalesWorld -> real signup, real database inserts (as that shop).
// REUSE IN FUTURE PROJECTS: for a salon app, replace the orders with bookings; keep the "one world, known numbers" idea.
// WHEN SOMETHING GOES WRONG: a sales test is off by one order = look at the table below, then at the order's created_at.
// =============================================================================

// THE WORLD (all amounts in cents; "today" and "yesterday" are Nairobi days)
//   A  paid       today       2 x Kitenge dress @ 150000                    = 300000   (customer 1)
//   B  delivered  today       1 x Kitenge dress @ 150000 + 1 x Handbag @ 140000 = 290000 (customer 2)
//   G  sent       today       1 x Socks @ 50000                             =  50000   (customer 1 AGAIN: bought again)
//   E  paid       yesterday   1 x Handbag @ 140000                          = 140000   (customer 3)
//   F  delivered  40 days ago 1 x Old shoes @ 100000                        = 100000   (customer 4, outside 30 days)
//   C  created    today       1 x Ghost item @ 999900  (UNPAID, must never count)
//   D  cancelled  today       1 x Ghost item @ 888800  (CANCELLED, must never count)
//   Chats: one open chat where the customer spoke last (waiting), one open chat we answered last, one resolved chat.

import { signupTestShop } from './categoryKit.js';
import { makeOrder, asShop } from './orderKit.js';

// moveOrder(tenantId, orderId, sqlTime): WHAT THIS IS: moves an order's created_at to another moment (a SQL expression).
async function moveOrder(tenantId, orderId, sqlTime) {
  await asShop(tenantId, `UPDATE orders SET created_at = ${sqlTime} WHERE id = $1`, [orderId]);
}

// addOrderForCustomer(tenantId, customerId, status, name, price): WHAT THIS IS: one more order for an EXISTING customer.
async function addOrderForCustomer(tenantId, customerId, status, name, price) {
  const order = await asShop(
    tenantId,
    `INSERT INTO orders (tenant_id, customer_id, status, channel, total_cents) VALUES ($1, $2, $3, 'web', $4) RETURNING id`,
    [tenantId, customerId, status, price]
  );
  await asShop(
    tenantId,
    `INSERT INTO order_items (tenant_id, order_id, product_name, unit_price_cents, quantity) VALUES ($1, $2, $3, $4, 1)`,
    [tenantId, order.rows[0].id, name, price]
  );
  return order.rows[0].id;
}

// addChat(tenantId, customerId, status, lastDirection): WHAT THIS IS: a conversation whose LAST message has this direction.
async function addChat(tenantId, customerId, status, lastDirection) {
  const chat = await asShop(
    tenantId,
    `INSERT INTO conversations (tenant_id, customer_id, channel, status) VALUES ($1, $2, 'whatsapp', $3) RETURNING id`,
    [tenantId, customerId, status]
  );
  const id = chat.rows[0].id;
  // an older message first, then the last one (one hour later), so "last message" is clear
  await asShop(
    tenantId,
    `INSERT INTO messages (tenant_id, conversation_id, direction, body, sender, created_at)
     VALUES ($1, $2, 'inbound', 'Hello', 'customer', now() - interval '2 hours')`,
    [tenantId, id]
  );
  await asShop(
    tenantId,
    `INSERT INTO messages (tenant_id, conversation_id, direction, body, sender, created_at)
     VALUES ($1, $2, $3, 'Last word', $4, now() - interval '1 hour')`,
    [tenantId, id, lastDirection, lastDirection === 'inbound' ? 'customer' : 'owner']
  );
}

// customerIdOf(tenantId, orderId): WHAT THIS IS: the customer behind an order.
async function customerIdOf(tenantId, orderId) {
  const r = await asShop(tenantId, 'SELECT customer_id FROM orders WHERE id = $1', [orderId]);
  return r.rows[0].customer_id;
}

// buildSalesWorld(label): signs up a fresh shop and builds the world above. Returns { cookie, tenantId }.
export async function buildSalesWorld(label) {
  const { cookie, tenantId } = await signupTestShop(label);

  const a = await makeOrder(tenantId, { status: 'paid', items: [{ name: 'Kitenge dress', price: 150000, qty: 2 }] });
  const b = await makeOrder(tenantId, {
    status: 'delivered',
    items: [{ name: 'Kitenge dress', price: 150000, qty: 1 }, { name: 'Handbag', price: 140000, qty: 1 }],
  });
  // customer 1 buys again: the same customer as order A
  const customer1 = await customerIdOf(tenantId, a.orderId);
  await addOrderForCustomer(tenantId, customer1, 'sent', 'Socks', 50000);

  const e = await makeOrder(tenantId, { status: 'paid', items: [{ name: 'Handbag', price: 140000, qty: 1 }] });
  await moveOrder(tenantId, e.orderId, `(date_trunc('day', now() AT TIME ZONE 'Africa/Nairobi') - interval '12 hours') AT TIME ZONE 'Africa/Nairobi'`);

  const f = await makeOrder(tenantId, { status: 'delivered', items: [{ name: 'Old shoes', price: 100000, qty: 1 }] });
  await moveOrder(tenantId, f.orderId, `now() - interval '40 days'`);

  await makeOrder(tenantId, { status: 'created', items: [{ name: 'Ghost item', price: 999900, qty: 1 }] });
  await makeOrder(tenantId, { status: 'cancelled', items: [{ name: 'Ghost item', price: 888800, qty: 1 }] });

  await addChat(tenantId, customer1, 'open', 'inbound');   // waiting for a reply
  await addChat(tenantId, customer1, 'open', 'outbound');  // we answered last
  await addChat(tenantId, customer1, 'resolved', 'inbound'); // finished

  return { cookie, tenantId };
}
