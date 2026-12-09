// =============================================================================
// FILE: apps/api/src/controllers/ownerOrders.controller.js   (Week 30 Day 4, owner orders screen)
// (Week 31 Day 3) ALSO RELATED: the overview now returns `waiting` (count and total) using WAITING_PAYMENT_SQL from apps/api/src/utils/orderOwnerRules.js; tested in apps/api/tests/manualPayment.happy-path.test.js
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/src/controllers/ownerOrders.controller.md   its guide
//   apps/api/tests/ownerOrders.routes.test.js   proves the three handlers below through the real HTTP door, with two shops
//   apps/api/src/routes/orders.routes.js   mounts GET /overview, PATCH /:id/opened and PATCH /:id/messages
//   apps/api/src/utils/orderOwnerRules.js   NEW_ORDER_SQL, NEEDS_FEE_MESSAGE_SQL and parseMessageStep (the rules this file uses)
//   apps/api/src/utils/deliveryRules.js   isUuid (the same "is this an order id" check as the other owner handlers)
//   apps/api/src/controllers/orders.controller.js   the list and the status change (same screen, different job)
//   sql/migrations/041_order_owner_tracking.sql   the columns opened_at and messages_sent that these handlers read and write
//
// WHY THIS FILE EXISTS: the new owner Orders screen needs three small answers that the older order handlers do not give:
//   1. getOrdersOverview   the numbers for the overview cards and the status chips, in ONE request.
//   2. markOrderOpened     "the owner opened this order", so its New label can disappear.
//   3. markMessageSent     "the owner opened WhatsApp for this step", so its Messaged tick can show.
// WHY IMPORTANT: the chips and cards are the first thing the owner sees. If they showed a wrong number the owner would hunt for an order that is not there, or miss one that is. If the New label never cleared, the owner would stop trusting it.
// DANGER: 1. Every query runs on req.db, the shop-scoped connection, so row-level security keeps each shop to its own orders. Never switch these handlers to the raw pool. 2. markOrderOpened and markMessageSent do NOT touch updated_at: opening an order is not a change to the order, and the shopper's tracking reads updated_at. 3. "Today" means today in Kenya (Africa/Nairobi), not the server's clock (Render runs in UTC and would flip the day at 3 am Kenya time).
// WHAT IT SOLVES: Real life: Amina opens the app at 8 am. The cards say "3 new, 2 need a fee message, KES 6,400 today". She taps the first order, the red sticker goes away on her phone and on her laptop, and she taps Send under "Delivery fee"; the tick stays tomorrow too.
// SYSTEM DESIGN: controller layer (thin). Flow: Owner page -> api.js -> GET /v1/orders/overview -> this controller -> req.db (RLS) -> one aggregate query. It imports only rules (utils) and never calls another controller. Routes depend on it; a changed answer shape changes lib/ownerOrdersApi on the web side and the tests.
// SYSTEM DESIGN PRINCIPLE: one request, one aggregate (cheap for 1 shop and for 10,000 shops: the database counts, the server never loops over orders), idempotency (opening an order twice, or ticking a step twice, gives the same result as once), least privilege (only the owner's login can call these; shoppers have no door here).
// RULES: 1. All counts exclude unpaid ("created") orders except where a name says otherwise. 2. "Today" = orders CREATED today in Africa/Nairobi whose status is paid, packed, sent or delivered. 3. markOrderOpened keeps the FIRST opening time. 4. markMessageSent adds a step once and never twice. 5. A bad order id is the same plain 404 as an unknown one (a shop learns nothing about other shops' ids).
// HOW TO USE: GET /v1/orders/overview -> { data: { counts:{all,paid,packed,sent,delivered,cancelled}, newCount, needsFeeMessage, today:{orders,totalCents} } }. PATCH /v1/orders/:id/opened (no body) -> { data:{ openedAt } }. PATCH /v1/orders/:id/messages with { "step":"fee" } -> { data:{ messagesSent:["fee"] } }.
// REUSE IN FUTURE PROJECTS: a salon booking app (overview = bookings today, unread requests, reminders still to send), a farm produce marketplace (overview = orders to pack, orders on the road). Copy the file, rename the statuses in the aggregate, keep the single FILTER query. First test to run: the overview test with two shops.
// WHEN SOMETHING GOES WRONG: Symptom: all numbers are 0 but the list has orders. Cause: the request had no shop lock (req.db missing) or the wrong login. Fix: check the cookie, check withTenant in app.js. Symptom: "Today" is off by a day after 9 pm. Cause: someone replaced Africa/Nairobi with the server time. Fix: restore the time zone in the SQL below. Symptom: 500 "column opened_at does not exist". Cause: migration 041 was not run on this database. Fix: run it.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  getOrdersOverview   the tally sheet: one question to the database, every number back at once.
//   PIECE 2  markOrderOpened     the tick when you first read a slip; reading it again does not move the tick.
//   PIECE 3  markMessageSent     the tick beside a message you sent; ticking twice leaves one tick.

// isUuid: the shared "is this an order id" check (a bad id is a plain 404, not a database error).
import { isUuid } from '../utils/deliveryRules.js';
// The rules: the two SQL pieces that define "New" and "needs fee message", and the check for a message step.
import { NEW_ORDER_SQL, NEEDS_FEE_MESSAGE_SQL, WAITING_PAYMENT_SQL, parseMessageStep } from '../utils/orderOwnerRules.js';

// fail(res, status, code, message): the project's error envelope { data:null, error:{ code, message } }. Same shape as orderDelivery.controller.js.
function fail(res, status, code, message) {
  return res.status(status).json({ data: null, error: { code, message } });
}

// notFound(res): the one plain 404 used for a bad id AND an unknown id, so nothing leaks.
const notFound = (res) => fail(res, 404, 'not_found', 'Order not found');

// =============================================================================
// HANDLER: getOrdersOverview        Route: GET /v1/orders/overview
// One query counts everything the cards and chips need. FILTER (WHERE ...) is Postgres for "count only the rows that match".
// Real life: instead of asking the clerk six questions, you ask once "give me the tally sheet".
// =============================================================================
export async function getOrdersOverview(req, res) {
  const { rows } = await req.db.query(
    `SELECT
        count(*) FILTER (WHERE o.status <> 'created')                       AS all_count,
        count(*) FILTER (WHERE o.status = 'paid')                           AS paid_count,
        count(*) FILTER (WHERE o.status = 'packed')                         AS packed_count,
        count(*) FILTER (WHERE o.status = 'sent')                           AS sent_count,
        count(*) FILTER (WHERE o.status = 'delivered')                      AS delivered_count,
        count(*) FILTER (WHERE o.status = 'cancelled')                      AS cancelled_count,
        count(*) FILTER (WHERE ${NEW_ORDER_SQL})                            AS new_count,
        count(*) FILTER (WHERE ${NEEDS_FEE_MESSAGE_SQL})                    AS needs_fee_count,
        count(*) FILTER (WHERE ${WAITING_PAYMENT_SQL})                      AS waiting_count,
        COALESCE(sum(o.total_cents) FILTER (WHERE ${WAITING_PAYMENT_SQL}), 0) AS waiting_cents,
        count(*) FILTER (WHERE o.status IN ('paid','packed','sent','delivered')
                           AND (o.created_at AT TIME ZONE 'Africa/Nairobi')::date
                             = (NOW()        AT TIME ZONE 'Africa/Nairobi')::date) AS today_orders,
        COALESCE(sum(o.total_cents) FILTER (WHERE o.status IN ('paid','packed','sent','delivered')
                           AND (o.created_at AT TIME ZONE 'Africa/Nairobi')::date
                             = (NOW()        AT TIME ZONE 'Africa/Nairobi')::date), 0) AS today_cents
       FROM orders o`
  );
  const r = rows[0];

  // count() and sum() come back from Postgres as text (bigint), so every number is turned into a real number here.
  res.set('Cache-Control', 'no-store');
  return res.json({
    data: {
      counts: {
        all: Number(r.all_count),
        paid: Number(r.paid_count),
        packed: Number(r.packed_count),
        sent: Number(r.sent_count),
        delivered: Number(r.delivered_count),
        cancelled: Number(r.cancelled_count),
      },
      newCount: Number(r.new_count),
      needsFeeMessage: Number(r.needs_fee_count),
      // (Week 31 Day 3) orders whose customer was shown the "Pay to" card and who the owner has not confirmed yet
      waiting: { count: Number(r.waiting_count), totalCents: Number(r.waiting_cents) },
      today: { orders: Number(r.today_orders), totalCents: Number(r.today_cents) },
    },
    error: null,
  });
}

// =============================================================================
// HANDLER: markOrderOpened          Route: PATCH /v1/orders/:id/opened
// Sets opened_at to now ONLY if it is still empty (COALESCE keeps the first opening time). No body needed.
// Real life: the first time you read a slip you put a tick on it; reading it again does not move the tick.
// =============================================================================
export async function markOrderOpened(req, res) {
  const { id } = req.params;
  if (!isUuid(id)) return notFound(res);

  const { rows } = await req.db.query(
    `UPDATE orders
        SET opened_at = COALESCE(opened_at, NOW())
      WHERE id = $1
      RETURNING opened_at`,
    [id]
  );
  if (!rows[0]) return notFound(res);

  res.set('Cache-Control', 'no-store');
  return res.json({ data: { openedAt: rows[0].opened_at }, error: null });
}

// =============================================================================
// HANDLER: markMessageSent          Route: PATCH /v1/orders/:id/messages    Body: { "step": "fee" }
// Adds the step name to messages_sent unless it is already there (so a second tap changes nothing).
// "ANY" is Postgres for "is this value in the list". Real life: you tick the box once; ticking it again leaves it ticked.
// =============================================================================
export async function markMessageSent(req, res) {
  const { id } = req.params;
  if (!isUuid(id)) return notFound(res);

  const step = parseMessageStep(req.body);
  if (!step.ok) return fail(res, 400, 'validation', step.message);

  const { rows } = await req.db.query(
    `UPDATE orders
        SET messages_sent = CASE WHEN $2 = ANY(messages_sent)
                                 THEN messages_sent
                                 ELSE array_append(messages_sent, $2) END
      WHERE id = $1
      RETURNING messages_sent`,
    [id, step.value]
  );
  if (!rows[0]) return notFound(res);

  res.set('Cache-Control', 'no-store');
  return res.json({ data: { messagesSent: rows[0].messages_sent }, error: null });
}
