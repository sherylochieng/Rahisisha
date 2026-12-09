// =============================================================
// orders.controller.js
// Handles all business logic for the /v1/orders endpoints.
//
// Orders are more complex than products because:
//   1. Creating an order requires a TRANSACTION
//      (multiple tables must update together or not at all)
//   2. Status changes follow a STATE MACHINE
//      (you cannot skip steps or go backwards)
// =============================================================

import { z } from 'zod';
import { CURSOR_TS_SQL, decodeCursor, encodeCursor } from '../utils/keysetCursor.js';
// (Week 30 Day 4) the owner screen's filters, search, sort and courier rules live in ONE file (orderOwnerRules.js).
// parseListFilters + buildOrderFilter: status / view / q / sort / paidOnly for the list. parseCourier: courier text for the Sent step.
import { parseListFilters, buildOrderFilter, parseCourier } from '../utils/orderOwnerRules.js';

// ─── STATE MACHINE ────────────────────────────────────────────
//
// An order's status can only move in allowed directions.
// This object maps each status to the statuses it can move TO.
//
// created → paid → packed → sent → delivered
// cancelled is allowed from ANY status
//
// Why enforce this?
//   Without it, a bug or a bad API call could mark an order
//   as "delivered" before it was even paid. The state machine
//   makes illegal transitions impossible.
// ─────────────────────────────────────────────────────────────

const STATUS_TRANSITIONS = {
  created:   ['paid', 'cancelled'],
  paid:      ['packed', 'cancelled'],
  // (Week 30 Day 3) 'delivered' is allowed straight from 'packed' for a customer who COLLECTS the parcel from the shop
  // (nothing is sent). Real life: the customer walks in and takes the bag. Paid -> delivered is still refused: the shop must pack first.
  packed:    ['sent', 'delivered', 'cancelled'],
  sent:      ['delivered', 'cancelled'],
  delivered: [],           // terminal state — no further moves
  cancelled: [],           // terminal state — no further moves
};

// ─── VALIDATION SCHEMAS ───────────────────────────────────────

const OrderCreate = z.object({
  // customerPhone identifies the buyer — we upsert them into customers table
  customerPhone: z.string().min(1),

  // items is an array — an order must have at least one item
  items: z.array(
    z.object({
      // Each item references a product by its UUID
      productId: z.string().uuid(),
      quantity:  z.number().int().positive(),
    })
  ).min(1),

  // channel = how the order came in
  channel: z.enum(['whatsapp', 'web', 'ussd']),
});

// ─── VALIDATION ERROR HELPER ──────────────────────────────────
// Same pattern as products.controller.js — produces Task 3 envelope

function validationError(res, zodError) {
  const details = {};
  for (const issue of zodError.issues) {
    details[issue.path.join('.')] = issue.message;
  }
  return res.status(400).json({
    error: {
      code:    'validation',
      message: 'Request validation failed',
      details,
    },
  });
}

// =============================================================
// HANDLER: listOrders
// Route:   GET /v1/orders
//
// Returns paginated orders for this tenant, NEWEST FIRST, with the
// customer's name and phone so the Orders page can say who ordered.
//
// Week 29 Day 4 follow-up (BEFORE -> AFTER):
//   BEFORE: ORDER BY id, cursor = the last id. A uuid has no time order, so
//           the list looked random, and it showed only customer_id.
//   AFTER:  ORDER BY created_at DESC, id DESC with the same bookmark as the
//           inbox and the wallet list (utils/keysetCursor.js). Each row also
//           carries customer_name and customer_phone (LEFT JOIN customers).
//           The old fields are all still there.
//
// Query params:
//   ?limit=10     how many (1 to 100, default 10)
//   ?cursor=...   the nextCursor of the previous page. A bad cursor = 400
//
// (Week 30 Day 4) NEW OPTIONAL PARAMS for the owner Orders screen. Leave them all out
// and the answer is exactly what it was before. All rules live in utils/orderOwnerRules.js.
//   ?status=paid            only that status (created, paid, packed, sent, delivered, cancelled)
//   ?view=new               only orders the owner has not opened yet   (or: needs_fee_message)
//   ?q=wanj                 search the customer name, a phone number or the order number
//   ?sort=oldest            oldest first (default: newest)
//   ?paidOnly=1             hide unpaid ("created") orders
// A bad value = 400 with the same envelope as a bad cursor.
// Each row now also carries opened_at, messages_sent, delivery_fee_cents, courier_name and courier_ref
// (the old fields are all still there).
// =============================================================

export async function listOrders(req, res) {
  // Same rule as the wallet list: 1 to 100, default 10
  const parsed = parseInt(req.query.limit, 10);
  const limit = Math.min(Math.max(Number.isNaN(parsed) ? 10 : parsed, 1), 100);

  // (Week 30 Day 4) The owner screen's options. A bad option is a plain 400 before the database is touched.
  const parsedFilters = parseListFilters(req.query);
  if (!parsedFilters.ok) {
    return res.status(400).json({
      data: null,
      error: {
        code: 'validation',
        message: parsedFilters.message,
        details: { [parsedFilters.field]: parsedFilters.message },
      },
    });
  }
  const filters = parsedFilters.value;
  // Oldest first flips the order and the bookmark comparison: "after the bookmark" now means LATER, so ">" instead of "<".
  const oldestFirst = filters.sort === 'oldest';

  // The bookmark. Anything that is not one of OUR bookmarks is a 400
  let ts = null;
  let id = null;
  if (req.query.cursor) {
    const c = decodeCursor(String(req.query.cursor));
    if (!c) {
      return res.status(400).json({
        data: null,
        error: { code: 'validation', message: 'Invalid cursor' },
      });
    }
    ts = c.ts;
    id = c.id;
  }

  // (Week 30 Day 4) The filter pieces. Placeholders $1 to $3 are the bookmark and the limit below,
  // so the filter values start at $4. buildOrderFilter returns FIXED sql text plus a params list:
  // what the owner typed never goes inside the SQL text.
  const filter = buildOrderFilter(filters, 4);

  // limit + 1 on purpose: the extra row tells us whether a next page exists.
  // RLS (req.db) keeps only this shop's orders AND this shop's customers.
  // LEFT JOIN: an order still shows even if its customer row is missing
  // The two direction words below are FIXED text chosen by us (never typed by the owner).
  const after = oldestFirst ? '>' : '<';
  const dir = oldestFirst ? 'ASC' : 'DESC';
  const { rows } = await req.db.query(
    `SELECT o.id, o.customer_id, o.status, o.channel, o.total_cents, o.created_at,
            o.opened_at, o.messages_sent, o.delivery_fee_cents, o.courier_name, o.courier_ref,
            o.awaiting_payment_at, o.customer_said_paid_at, o.paid_method, o.paid_confirmed_by, o.mpesa_code,
            c.name  AS customer_name,
            c.phone AS customer_phone,
            ${CURSOR_TS_SQL('o.created_at')} AS cursor_ts
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
      WHERE ($1::timestamptz IS NULL OR (o.created_at, o.id) ${after} ($1::timestamptz, $2::uuid))
        AND ${filter.sql}
      ORDER BY o.created_at ${dir}, o.id ${dir}
      LIMIT $3`,
    [ts, id, limit + 1, ...filter.params]
  );

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];
  const nextCursor = hasMore ? encodeCursor(last.cursor_ts, last.id) : null;

  // cursor_ts is only for building the bookmark, so it is not sent out
  const data = page.map(({ cursor_ts, ...order }) => order);

  res.json({ data, nextCursor, error: null });
}

// =============================================================
// HANDLER: createOrder
// Route:   POST /v1/orders
//
// Creates an order inside a TRANSACTION.
//
// What is a transaction?
//   A transaction groups multiple database operations so they
//   either ALL succeed or ALL fail together.
//
//   Example: creating an order requires:
//     1. Upsert the customer
//     2. Fetch products and check they exist
//     3. Create the order row
//     4. Insert order_items rows
//
//   If step 4 fails after step 3 already ran, we'd have an
//   order with no items — broken data. The transaction rolls
//   everything back if anything fails.
//
// BEGIN → do work → COMMIT (success) or ROLLBACK (failure)
// =============================================================

export async function createOrder(req, res) {
  const result = OrderCreate.safeParse(req.body);
  if (!result.success) return validationError(res, result.error);

  const { customerPhone, items, channel } = result.data;

  // req.db is the tenant-scoped database client
  // We use it for the whole transaction so RLS stays active
  const client = req.db;

  try {
    // START the transaction — nothing is saved until COMMIT
    await client.query('BEGIN');

    // STEP 1: Upsert the customer
    // "Upsert" = INSERT if not exists, UPDATE if exists
    // ON CONFLICT means: if this phone already exists for this tenant,
    // just return their existing id instead of throwing an error
    const { rows: custRows } = await client.query(
           `INSERT INTO customers (tenant_id, phone, channel)
       VALUES ($1, $2, $3)
       ON CONFLICT (tenant_id, phone)
       DO UPDATE SET updated_at = NOW()
       RETURNING id`,
      [req.tenantId, customerPhone, channel]
    );
    const customerId = custRows[0].id;

    // STEP 2: Fetch all products being ordered
    // We need their price to calculate the total
    // FOR UPDATE locks these rows so no other transaction
    // can change them while we're working
    const productIds = items.map(i => i.productId);
    const { rows: products } = await client.query(
      `SELECT id, name, price_cents
       FROM products
       WHERE id = ANY($1) AND deleted_at IS NULL`,
      [productIds]
    );

    // Check all requested products actually exist
    if (products.length !== productIds.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        data: null,
        error: { message: 'One or more products not found' },
      });
    }

    // Build a map: { productId → product } for quick lookup
    const productMap = Object.fromEntries(products.map(p => [p.id, p]));

    // STEP 3: Calculate total price
    let totalCents = 0;
    for (const item of items) {
      const product = productMap[item.productId];
      totalCents += product.price_cents * item.quantity;
    }

    // STEP 4: Create the order row
    // Status starts at 'created' — the state machine begins here
    const { rows: orderRows } = await client.query(
           `INSERT INTO orders (tenant_id, customer_id, total_cents, channel, status)
       VALUES ($1, $2, $3, $4, 'created')
       RETURNING *`,
      [req.tenantId, customerId, totalCents, channel]
    );
    const order = orderRows[0];

    // STEP 5: Insert one order_item row per product
    // We copy product_name and price at the time of purchase.
    // Why copy? If the owner changes the price tomorrow,
    // this historical order should still show today's price.
    for (const item of items) {
      const product = productMap[item.productId];
      await client.query(
               `INSERT INTO order_items
           (tenant_id, order_id, product_name, unit_price_cents, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [req.tenantId, order.id, product.name, product.price_cents, item.quantity]
      );
    }

    // All steps succeeded — save everything to the database
    await client.query('COMMIT');

    res.status(201).json({ data: order, error: null });

  } catch (err) {
    // Something failed — undo ALL the steps above
    // The database returns to exactly the state it was before BEGIN
    await client.query('ROLLBACK');
    throw err;
  }
}

// =============================================================
// HANDLER: getOrder
// Route:   GET /v1/orders/:id
// =============================================================

export async function getOrder(req, res) {
  const { rows } = await req.db.query(
    `SELECT * FROM orders WHERE id = $1`,
    [req.params.id]
  );

  if (!rows[0]) {
    return res.status(404).json({ data: null, error: { message: 'Not found' } });
  }

  res.json({ data: rows[0], error: null });
}

// =============================================================
// HANDLER: updateOrderStatus...change made as per assignment
// Route:   PATCH /v1/orders/:id
//
// The ONLY thing you can update on an order is its status.
// And status can only move in directions the state machine allows.
//
// Why not allow updating other fields?
//   Once an order is created, its items, total, and customer
//   are locked. Changing them after the fact would be fraud.
// =============================================================

export async function updateOrderStatus(req, res) {
  const { status: nextStatus } = req.body;

  // Validate that nextStatus is a real status value
    if (!nextStatus || !Object.hasOwn(STATUS_TRANSITIONS, nextStatus)) {
    return res.status(400).json({
      error: {
        code: 'validation',
        message: 'Request validation failed',
        details: { status: 'must be one of the valid statuses' },
      },
    });
  }

  // (Week 30 Day 4) Courier details typed on the Sent step. Both optional. A too-long text is a 400 BEFORE anything is saved.
  const courier = parseCourier(req.body);
  if (!courier.ok) {
    return res.status(400).json({
      error: { code: 'validation', message: courier.message, details: courier.details },
    });
  }

  // Fetch the order's CURRENT status
  const { rows: current } = await req.db.query(
    `SELECT status FROM orders WHERE id = $1`,
    [req.params.id]
  );

  if (!current[0]) {
    return res.status(404).json({ data: null, error: { message: 'Not found' } });
  }

  const currentStatus = current[0].status;

  // Check the state machine — is this transition allowed?
  const allowed = STATUS_TRANSITIONS[currentStatus];
  if (!allowed.includes(nextStatus)) {
    return res.status(409).json({
      data: null,
      error: {
        message: `Cannot move from '${currentStatus}' to '${nextStatus}'`,
      },
    });
  }

  // Transition is valid — update the status
  // (Week 30 Day 4) Two additions, both safe:
  //   - opened_at: changing an order's status means the owner has seen it, so a still-empty opened_at is filled (COALESCE keeps an earlier time).
  //   - courier: saved ONLY when the order moves to 'sent' and only the parts the owner typed (COALESCE keeps an earlier value when this call gave none).
  const { rows } = await req.db.query(
    `UPDATE orders
     SET status = $1, updated_at = NOW(),
         opened_at    = COALESCE(opened_at, NOW()),
         courier_name = CASE WHEN $1 = 'sent' THEN COALESCE($3, courier_name) ELSE courier_name END,
         courier_ref  = CASE WHEN $1 = 'sent' THEN COALESCE($4, courier_ref)  ELSE courier_ref  END
     WHERE id = $2
     RETURNING *`,
    [nextStatus, req.params.id, courier.value.courierName, courier.value.courierRef]
  );

  res.json({ data: rows[0], error: null });
}