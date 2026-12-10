// =============================================================================
// FILE: apps/api/src/controllers/paymentsList.controller.js   (Week 31 Day 3, how customers buy)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/src/controllers/paymentsList.controller.md  its own guide
//   apps/api/src/services/manualPaymentParams.js  parsePaymentsFilter checks method, confirmedBy and limit
//   apps/api/src/utils/keysetCursor.js  the bookmark used for "load more"
//   apps/api/src/routes/payments.routes.js  GET /v1/payments
//   apps/api/src/controllers/wallet.controller.js  the older wallet entries list this page will replace when Wallet is folded into Payments
//   sql/migrations/045_how_customers_buy.sql  paid_method, paid_confirmed_by, mpesa_code
//   apps/api/tests/manualPayment.happy-path.test.js  tests it
//
// WHY THIS FILE EXISTS
//   The Payments page must show every paid order with HOW it was paid (M-Pesa prompt, till, paybill, number) and WHO confirmed it ("Confirmed by M-Pesa" or "Confirmed by you"), and let the owner filter by method. The wallet entries list only knows M-Pesa money; this list reads the orders themselves, so manual payments appear too.
//
// WHY IMPORTANT
//   An owner who marks payments by hand needs to see them, tell them apart from M-Pesa-confirmed ones, and total them. Mixing the two silently would hide the trust difference.
//
// DANGER
//   If a paid order with NULL paid_method (every order before migration 045) were dropped from the list, the owner's old sales would vanish from Payments. The query reads NULL as 'stk' / 'mpesa' on purpose.
//
// WHAT IT SOLVES
//   Real life: Zawadi opens Payments, taps "Till". She sees only the orders paid to her till, each labelled "Confirmed by you", and a total for the filter.
//
// SYSTEM DESIGN
//   Architecture: layered, read-only. Layer: controller (one SELECT). Flow: web -> GET /v1/payments?method=till -> guards -> [this controller] -> Postgres (row-level security: this shop only).
//   In: query method, confirmedBy, limit, cursor. Out: { data:[...], nextCursor, totals:{count, totalCents}, error:null }. Must never: write, or reveal another shop's orders.
//   Scale: indexed by tenant and created_at; keyset paging keeps page 100 as cheap as page 1.
//   Position: beside salesStats and wallet; it is the future home of the Wallet page.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth (the order carries its own payment facts), keyset pagination, read old rows as the old behaviour (COALESCE).
//
// RULES
//   Only orders that are paid, packed, sent or delivered appear. method and confirmedBy are optional filters. NULL columns read as stk and mpesa. The M-Pesa code shown is the owner's typed code, else the M-Pesa receipt of the paid attempt.
//
// WHY IT IS USED
//   The Payments page, its method chips, and tests.
//
// PRACTICAL EXAMPLE
//   GET /v1/payments?method=till -> { data:[{ orderId, orderRef, customerName, amountCents, method:'till', confirmedBy:'owner', code:'QWE12ABCD3', paidAt }], nextCursor:null, totals:{ count:1, totalCents:250000 } }
//
// DECISIONS
//   Read the orders table, not the wallet: wallet entries exist only for M-Pesa money, and the shop's own till money never passes through Rahisisha.
//   totals are for the whole filter, not just the page, so the header number does not change when "load more" is tapped.
//
// WHERE USED
//   routes/payments.routes.js.
//
// TRADEOFFS
//   Gain: one honest list. Cost: the wallet balance card is not here; it is folded in later with the Wallet decision.
//
// HOW TO USE
//   router.get('/', asyncHandler(listPayments));   // mounted at /v1/payments
//
// REUSE IN FUTURE PROJECTS
//   1. School fee tracker: list received fees by channel (M-Pesa, bank, cash) and confirmed by (system, bursar). 2. Farm marketplace: payments by channel. Change the method words.
//   First test to run: the method filter test.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: 400 on method. Cause: unknown word. Fix: use all, stk, till, paybill or send.
//   Symptom: old sales missing. Cause: someone removed the COALESCE. Fix: restore it.
//
// EXPLAINED PIECE BY PIECE
//   PIECE 1 read the filters  PIECE 2 read the bookmark  PIECE 3 the SELECT  PIECE 4 the totals  PIECE 5 shape the answer
//
// ALSO (Week 31 Day 4, Reports and Payments search)
//   Payments now takes a search word and a paid-day range (q, from, to). One conditions list feeds BOTH the page query and the totals query, so the totals always follow what is on screen.
//   See apps/api/src/utils/orderOwnerRules.js (buildSearchClause) and apps/api/src/services/manualPaymentParams.js (parsePaymentsFilter). Tested by apps/api/tests/paymentsSearch.happy-path.test.js.
// =============================================================================

import { parsePaymentsFilter } from '../services/manualPaymentParams.js';
import { CURSOR_TS_SQL, decodeCursor, encodeCursor } from '../utils/keysetCursor.js';
import { orderRef } from '../services/manualPayment.service.js';
import { PAID_ORDER_SQL, buildSearchClause } from '../utils/orderOwnerRules.js';
import { localDate } from '../services/orderLineSql.js';   // (Week 31 Day 4) the one Nairobi-day expression

const refuse = (res, message, details) =>
  res.status(400).json({ data: null, error: { code: 'validation', message, ...(details ? { details } : {}) } });

// The two readings of an old (NULL) order, written once and used in the SELECT and the filters.
const METHOD_SQL = "COALESCE(o.paid_method, 'stk')";
const BY_SQL = "COALESCE(o.paid_confirmed_by, 'mpesa')";
// (Week 31 Day 4) the paid definition now lives in orderOwnerRules.js so the summary and the dashboard share it.
const PAID_SQL = PAID_ORDER_SQL;

// (Week 31 Day 4) the moment the order counts as paid: the owner's confirmation time, else the last update (automatic M-Pesa). Used by the from/to day filter.
const PAID_AT_SQL = 'COALESCE(o.paid_marked_at, o.updated_at)';

export async function listPayments(req, res) {
  const f = parsePaymentsFilter(req.query);
  if (!f.ok) return refuse(res, 'Request validation failed', f.details);
  const { method, confirmedBy, limit, search, from, to } = f.value;

  let ts = null;
  let id = null;
  if (req.query.cursor) {
    const c = decodeCursor(String(req.query.cursor));
    if (!c) return refuse(res, 'Invalid cursor');
    ts = c.ts;
    id = c.id;
  }

  // (Week 31 Day 4) ONE list of conditions feeds both the page query and the totals query, so the totals always describe exactly what the filters show
  // (before, the totals could not be narrowed by a search). Every typed value goes in as a bound parameter through `add`.
  // Real life: you search "wanjiru" for November; the rows and the "3 orders, KES 8,400" line both mean "Wanjiru, November".
  const values = [];
  const add = (value) => {
    values.push(value);
    return `$${values.length}`;
  };
  const conditions = [PAID_SQL];
  if (method) conditions.push(`${METHOD_SQL} = ${add(method)}`);
  if (confirmedBy) conditions.push(`${BY_SQL} = ${add(confirmedBy)}`);
  const searchClause = buildSearchClause(search, add);
  if (searchClause) conditions.push(searchClause);
  if (from) conditions.push(`${localDate(PAID_AT_SQL)} >= ${add(from)}::date`);
  if (to) conditions.push(`${localDate(PAID_AT_SQL)} <= ${add(to)}::date`);
  const filterSql = conditions.join(' AND ');
  const filterValues = [...values];

  // The page query adds the cursor and the limit after the filter values.
  const cursorTs = add(ts);
  const cursorId = add(id);
  const pageLimit = add(limit + 1);

  const { rows } = await req.db.query(
    `SELECT o.id, o.total_cents, o.created_at, o.paid_marked_at, o.updated_at,
            ${METHOD_SQL} AS method, ${BY_SQL} AS confirmed_by,
            COALESCE(o.mpesa_code,
                     (SELECT pa.mpesa_reference FROM payment_attempts pa
                       WHERE pa.order_id = o.id AND pa.status = 'paid' ORDER BY pa.created_at DESC LIMIT 1)) AS code,
            c.name AS customer_name,
            c.phone AS customer_phone,
            (SELECT COALESCE(json_agg(json_build_object('name', oi.product_name, 'label', oi.variant_label, 'quantity', oi.quantity) ORDER BY oi.id), '[]'::json)
               FROM order_items oi WHERE oi.order_id = o.id) AS items,
            ${CURSOR_TS_SQL('o.created_at')} AS cursor_ts
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
      WHERE ${filterSql}
        AND (${cursorTs}::timestamptz IS NULL OR (o.created_at, o.id) < (${cursorTs}::timestamptz, ${cursorId}::uuid))
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT ${pageLimit}`,
    values,
  );

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];
  const nextCursor = hasMore ? encodeCursor(last.cursor_ts, last.id) : null;

  // The totals use the same filters but no cursor, so they cover every page. The customers join is needed because the search may look at the name or phone.
  const { rows: tot } = await req.db.query(
    `SELECT count(*)::int AS n, COALESCE(sum(o.total_cents), 0) AS cents
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
      WHERE ${filterSql}`,
    filterValues,
  );

  const data = page.map((r) => ({
    orderId: r.id,
    orderRef: orderRef(r.id),
    customerName: r.customer_name,
    customerPhone: r.customer_phone ?? null,
    items: Array.isArray(r.items) ? r.items : [],
    amountCents: Number(r.total_cents),
    method: r.method,
    confirmedBy: r.confirmed_by,
    code: r.code ?? null,
    paidAt: r.paid_marked_at ?? r.updated_at,
    createdAt: r.created_at,
  }));

  res.set('Cache-Control', 'no-store');
  res.json({ data, nextCursor, totals: { count: tot[0].n, totalCents: Number(tot[0].cents) }, error: null });
}
