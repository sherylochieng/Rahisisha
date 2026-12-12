// =============================================================================
// FILE: apps/api/src/utils/orderOwnerRules.js   (Week 30 Day 4, owner orders screen)
// (Week 31 Day 3) ALSO RELATED: WAITING_PAYMENT_SQL and the 'waiting' view are used by apps/api/src/controllers/ownerOrders.controller.js and tested in apps/api/tests/manualPayment.happy-path.test.js
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/src/utils/orderOwnerRules.md   its guide
//   apps/api/tests/orderOwnerRules.test.js   tests every rule below (no database needed)
//   apps/api/src/controllers/orders.controller.js   listOrders uses parseListFilters + buildOrderFilter; updateOrderStatus uses parseCourier
//   apps/api/src/controllers/ownerOrders.controller.js   the overview uses NEW_ORDER_SQL and NEEDS_FEE_MESSAGE_SQL; the message tick uses parseMessageStep
//   apps/api/src/utils/deliveryRules.js   its sibling: fee and delivery-number rules (this file never repeats them)
//   sql/migrations/041_order_owner_tracking.sql   the columns these rules protect (the CHECKs there match the limits here)
//
// WHY THIS FILE EXISTS: the owner Orders screen filters (status, New, needs fee message), searches (name, phone, order number), sorts and saves a courier. Those rules are used by more than one controller and by the tests, so they live here once.
// WHY IMPORTANT: a wrong filter hides a paid order from the owner (a lost sale). A wrong search pattern can turn "50%" into "match everything". A courier text that is not checked could carry 10,000 characters into the database.
// DANGER: 1. The SQL pieces below are built from FIXED text plus numbered placeholders ($4, $5 ...). User text is NEVER glued into SQL; it only travels in the params list. Keep it that way, or you open an SQL injection hole. 2. The words "New" and "needs fee message" are defined ONCE here as SQL pieces. If the list and the overview used different definitions, a chip would say 3 and the list would show 2.
// WHAT IT SOLVES: Real life: Amina types "wanj" in the search box, taps the "Need fee message" card and picks "Oldest first". This file turns those three choices into one safe database question.
// SYSTEM DESIGN: util layer, pure functions, no database, no Express. Flow: Owner page -> GET /v1/orders?status=paid&q=wanj -> controller -> parseListFilters -> buildOrderFilter -> SQL text + params -> Postgres (row-level security keeps only this shop). Many files depend on the shapes returned here, so a changed shape means changing the controllers and tests too.
// SYSTEM DESIGN PRINCIPLE: functional core and imperative shell (decisions here are pure and testable; the controller does the input and output), single source of truth (DRY), defence in depth (the API checks, and migration 041 repeats the limits as database CHECKs), least surprise (the default call with no options behaves exactly as before).
// RULES: 1. status must be one of the six order statuses. 2. view is "new" or "needs_fee_message". 3. q is trimmed and at most 60 characters. 4. sort is "newest" (default) or "oldest". 5. paidOnly=1 hides unpaid ("created") orders. 6. courier name and reference are at most 80 characters each, empty means "not given". 7. A message step is one of the six step names. 8. (Follow-up) A search word that looks like an M-Pesa code (8 to 12 letters and digits) also matches a paid payment with EXACTLY that code, in any letter case; never part of a code.
// HOW TO USE: const f = parseListFilters(req.query); if (!f.ok) return 400 with f.message; const { sql, params } = buildOrderFilter(f.value, 4); put sql after WHERE and spread params after your own. Courier: const c = parseCourier(req.body); if (!c.ok) return 400; save c.value.courierName and c.value.courierRef. Step: const s = parseMessageStep(req.body); if (!s.ok) return 400; save s.value.
// REUSE IN FUTURE PROJECTS: a salon booking app (filter bookings by status and "new", search by client name or phone), a school fee tracker (filter payments by class and "unread", search by pupil name or admission number). Copy the file, rename the statuses and the step names, keep buildOrderFilter's habit of returning { sql, params } so values never touch the SQL text. First test to run: the escapeLike tests.
// WHEN SOMETHING GOES WRONG: a search for "50%" returns every order -> escapeLike was skipped. A chip count and the list disagree -> one of them stopped using NEW_ORDER_SQL / NEEDS_FEE_MESSAGE_SQL. A valid phone search finds nothing -> the shop stores numbers as 2547XXXXXXXX, the search turns a typed 07... into 2547... (see phoneDigitsFor). A customer's M-Pesa code finds nothing -> the order has no PAID attempt with that code, or the code was typed with a space or a typo (only an exact code matches).
//
// WHY IT IS USED
//   The shared order rules (SQL fragments) for owner screens. It is called whenever the owner opens the screen or the request this file serves; without it the owner would see nothing or the old behaviour.
//
// PRACTICAL EXAMPLE
//   Example: PAID_ORDER_SQL decides which orders count as money received everywhere.
//
// DECISIONS
//   Kept as one small file with one job (separation of concerns) and shared helpers instead of copied logic (DRY); changed additively in Week 31 Day 4.
//
// WHERE USED
//   See RELATED FILES at the top of this file; the app wires it in through its normal import or route.
//
// TRADEOFFS
//   Gain: one place to change and one place to test. Cost: a reader must follow one import to see the whole picture. Change this only when the behaviour itself changes.
//
// ALSO (Week 31 Day 4, Reports and Payments search)
//   The search box rules moved, unchanged, into one shared function buildSearchClause so Orders and Payments search the same way (DRY). New: an amount match (a number like 3500 matches an order of KES 3,500) and the ORD- prefix is accepted. See apps/api/tests/paymentsSearch.happy-path.test.js.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  the lists (statuses, steps, views)   the menu of allowed words, like the buttons on the screen.
//   PIECE 2  NEW_ORDER_SQL and NEEDS_FEE_MESSAGE_SQL   the shop's two definitions: "a slip not yet read" and "a customer not yet told the fee".
//   PIECE 3  escapeLike, phoneDigitsFor, refPrefixFor   four translators for the search box: plain text, a phone number, an order number, an M-Pesa code (receiptFor).
//   PIECE 4  parseListFilters   the bouncer: good options in, bad options turned away with a reason.
//   PIECE 5  buildOrderFilter   the clerk who writes the question for the database with blanks ($4, $5) for the values.
//   PIECE 6  parseCourier and parseMessageStep   the checks on the Sent box and the WhatsApp tick.

// The six statuses an order can have. Same list as the CHECK on orders.status and the state machine in orders.controller.js.
export const ORDER_STATUSES = ['created', 'paid', 'packed', 'sent', 'delivered', 'cancelled'];

// The six WhatsApp message steps the owner can tick. Same list as the CHECK orders_messages_sent_chk in migration 041.
// ask_place = "where should we deliver?", fee = "the delivery fee is...", the other four follow the status.
export const MESSAGE_STEPS = ['ask_place', 'fee', 'packed', 'sent', 'delivered', 'cancelled'];

// The quick views behind the overview cards. (Week 31 Day 3) 'waiting' = customers shown the shop's "Pay to" card who have not been confirmed yet.
export const LIST_VIEWS = ['new', 'needs_fee_message', 'waiting'];

// The longest search text we accept. Real life: nobody types a 60-character name; the limit keeps one request cheap.
export const MAX_SEARCH_LENGTH = 60;

// The longest courier name or reference. Matches orders_courier_name_len_chk and orders_courier_ref_len_chk.
export const MAX_COURIER_LENGTH = 80;

// "New" = the owner has not opened it yet, and it is a real order (not unpaid, not cancelled).
// The alias "o" means the orders table, so every query that uses this must write FROM orders o.
// Real life: the red sticker on a slip you have not read, but never on a slip that was cancelled or never paid.
export const NEW_ORDER_SQL = "(o.opened_at IS NULL AND o.status NOT IN ('created','cancelled'))";

// "Needs fee message" = a paid or packed order where the owner has not yet opened the fee message.
// Real life: the customer has paid, but nobody has told them the delivery fee yet.
export const NEEDS_FEE_MESSAGE_SQL = "(o.status IN ('paid','packed') AND NOT ('fee' = ANY(o.messages_sent)))";

// (Week 31 Day 3) "Waiting for payment" = the customer was shown the shop's "Pay to" card (awaiting_payment_at is set) and the
// owner has not confirmed it yet (status is still 'created'). An abandoned basket never has awaiting_payment_at, so it never shows.
// Real life: the customer has said "I will pay your till"; the slip sits in the "waiting" tray until the owner sees the M-Pesa message.
export const WAITING_PAYMENT_SQL = "(o.status = 'created' AND o.awaiting_payment_at IS NOT NULL)";

// (Week 31 Day 4) "Paid" = money was received: the order has moved past 'created' and is not cancelled. One definition shared by the Payments list, the Payments summary and the dashboard, so the three can never disagree about what counts as paid.
// Real life: Paid, Packed, Sent and Delivered orders all count as received money; a cancelled order never does.
export const PAID_ORDER_SQL = "o.status IN ('paid','packed','sent','delivered')";

// escapeLike(text) -> the same text where %, _ and \ are made harmless inside a LIKE pattern.
// Real life: a customer called "50%_off" must be found as that exact text, not as "50 then anything".
export function escapeLike(text) {
  return String(text).replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

// phoneDigitsFor(q) -> the digits to look for inside stored phone numbers, or null when q does not look like a phone.
// Stored numbers look like 2547XXXXXXXX. An owner types 0712 345 678 or 712345. Rules:
//   keep digits only; need at least 3 of them; a leading 0 becomes 254 (0712 -> 254712).
// Real life: typing "0712 34" finds 254712345678.
export function phoneDigitsFor(q) {
  const digits = String(q).replace(/\D/g, '');
  if (digits.length < 3) return null;
  return digits.startsWith('0') ? `254${digits.slice(1)}` : digits;
}

// refPrefixFor(q) -> the start of the order number to look for, or null when q cannot be one.
// The short order number the owner sees (A41F) is the first 6 letters/digits of the order id without dashes.
// We accept a leading # and 3 to 32 hex characters (0-9, a-f).
export function refPrefixFor(q) {
  const cleaned = String(q).replace(/^#/, '').trim().replace(/^ORD-/i, '');   // (Week 31 Day 4) also accepts the ORD-AB12CD34 form shown on screen
  return /^[0-9a-f]{3,32}$/i.test(cleaned) ? cleaned.toLowerCase() : null;
}

// receiptFor(q) -> the M-Pesa code to look for (upper case), or null when q cannot be one.
// (Week 30 Day 4, follow-up) A customer can quote the code from their M-Pesa message instead of the order number.
// M-Pesa codes are 10 letters and digits (UL36I4MJ5P); we accept 8 to 12 so a slightly different code still works.
// EXACT match only: no part-of-a-code search, so it stays fast and a short word never matches a code.
// Real life: the customer says "my code is ul36i4mj5p" and the owner types it in any letter case.
export function receiptFor(q) {
  const cleaned = String(q).trim();
  return /^[A-Za-z0-9]{8,12}$/.test(cleaned) ? cleaned.toUpperCase() : null;
}

// parseListFilters(query) -> { ok:true, value } or { ok:false, message, field }.
// "query" is req.query. Every option is optional; an empty call gives the OLD behaviour (newest first, everything).
export function parseListFilters(query) {
  const q = query || {};

  // status: one of the six, or absent.
  let status = null;
  if (q.status !== undefined && q.status !== '') {
    if (typeof q.status !== 'string' || !ORDER_STATUSES.includes(q.status)) {
      return { ok: false, field: 'status', message: `status must be one of: ${ORDER_STATUSES.join(', ')}` };
    }
    status = q.status;
  }

  // view: "new" or "needs_fee_message", or absent.
  let view = null;
  if (q.view !== undefined && q.view !== '') {
    if (typeof q.view !== 'string' || !LIST_VIEWS.includes(q.view)) {
      return { ok: false, field: 'view', message: `view must be one of: ${LIST_VIEWS.join(', ')}` };
    }
    view = q.view;
  }

  // q: free search text, trimmed. An all-spaces text counts as no search.
  let search = null;
  if (q.q !== undefined) {
    if (typeof q.q !== 'string') return { ok: false, field: 'q', message: 'q must be text' };
    const trimmed = q.q.trim();
    if (trimmed.length > MAX_SEARCH_LENGTH) {
      return { ok: false, field: 'q', message: `Search text can be at most ${MAX_SEARCH_LENGTH} characters` };
    }
    search = trimmed === '' ? null : trimmed;
  }

  // sort: newest (default) or oldest.
  let sort = 'newest';
  if (q.sort !== undefined && q.sort !== '') {
    if (q.sort !== 'newest' && q.sort !== 'oldest') {
      return { ok: false, field: 'sort', message: 'sort must be newest or oldest' };
    }
    sort = q.sort;
  }

  // paidOnly: "1" or "true" means hide unpaid ("created") orders.
  const paidOnly = q.paidOnly === '1' || q.paidOnly === 'true';

  return { ok: true, value: { status, view, search, sort, paidOnly } };
}

// (Week 31 Day 4) buildSearchClause(search, add) -> one SQL condition (as text) or null. `add(value)` must push a bound value and return its $n placeholder.
// Why: the Orders list and the Payments list both search by customer name, phone, order number and M-Pesa code, so the rule lives here once (DRY) instead of being copied.
// Real life: you type "wanjiru", "0712", "ORD-AB12CD34" or "QK12ABC34D" and the same orders are found on Orders and on Payments.
// Amount: a plain number such as 3500 also matches an order whose total is KES 3,500 (new in Week 31 Day 4).
// Safety: every typed word is a bound parameter; the % and _ characters are escaped; the query must alias orders as o and customers as c.
export function buildSearchClause(search, add) {
  if (!search) return null;
  const f = { search };
  // One search box, four ways to match: the customer name, a phone number, the order number, the M-Pesa code.
  const alternatives = [];
  alternatives.push(`c.name ILIKE ${add(`%${escapeLike(f.search)}%`)} ESCAPE '\\'`);

  // (Week 31 Day 5) Text that starts with # or ORD- is an ORDER NUMBER, never a phone number. Without this, #2f5a4c
  // lost its letters, became the "phone" 254 and matched every customer whose number starts 2547 (a rare random
  // failure in CI). Real life: typing #A41F must find order A41F, not every customer whose phone has a 4 and a 1.
  const looksLikeOrderNumber = /^(#|ORD-)/i.test(f.search);
  const digits = looksLikeOrderNumber ? null : phoneDigitsFor(f.search);
  if (digits) {
    const p = add(`%${digits}%`);
    alternatives.push(`c.phone LIKE ${p}`);
    alternatives.push(`o.delivery_phone LIKE ${p}`);
  }

  const ref = refPrefixFor(f.search);
  if (ref) {
    alternatives.push(`replace(o.id::text, '-', '') LIKE ${add(`${ref}%`)}`);
  }

  // (Week 30 Day 4, follow-up) The M-Pesa code lives on the paid payment attempt, not on the order itself, so ask "does this
  // order have a paid attempt with exactly this code?". Row-level security keeps the lookup inside the shop.
  const receipt = receiptFor(f.search);
  if (receipt) {
    alternatives.push(
      `EXISTS (SELECT 1 FROM payment_attempts pa WHERE pa.order_id = o.id AND pa.status = 'paid' AND pa.mpesa_reference = ${add(receipt)})`
    );
  }

  // (Week 31 Day 3) A code the OWNER typed when marking an order paid lives on the order itself (orders.mpesa_code).
  if (receipt) alternatives.push(`o.mpesa_code = ${add(receipt)}`);

  // (Week 31 Day 4) a plain number (3500 or 3,500 or KES 3500) also matches an order with that total.
  const amountText = String(search).replace(/[,\s]/g, '').replace(/^KES/i, '');
  if (/^[0-9]{1,7}$/.test(amountText)) alternatives.push(`o.total_cents = ${add(Number(amountText) * 100)}`);

  return `(${alternatives.join(' OR ')})`;
}

// buildOrderFilter(filters, firstParam) -> { sql, params }.
// sql is a list of conditions joined with AND (or "TRUE" when there are none), ready to put after WHERE.
// params are the values for the placeholders, in order. firstParam is the number the FIRST placeholder gets
// (the controller already uses $1 to $3 for the bookmark and the limit, so it passes 4).
// The query must use the aliases: orders o, customers c (LEFT JOIN).
// Real life: "show paid orders from Wanj..." becomes   o.status = $4 AND (c.name ILIKE $5 ...)   with params ['paid', '%wanj%', ...].
export function buildOrderFilter(filters, firstParam = 1) {
  const f = filters || {};
  const parts = [];
  const params = [];

  // Small helper: add a value and get its placeholder text ($4, $5 ...).
  const add = (value) => {
    params.push(value);
    return `$${firstParam + params.length - 1}`;
  };

  if (f.paidOnly) parts.push("o.status <> 'created'");
  if (f.status) parts.push(`o.status = ${add(f.status)}`);
  if (f.view === 'new') parts.push(NEW_ORDER_SQL);
  if (f.view === 'needs_fee_message') parts.push(NEEDS_FEE_MESSAGE_SQL);
  if (f.view === 'waiting') parts.push(WAITING_PAYMENT_SQL);

  // (Week 31 Day 4) the search rule moved into buildSearchClause so Payments can reuse it.
  const searchClause = buildSearchClause(f.search, add);
  if (searchClause) parts.push(searchClause);

  return { sql: parts.length ? parts.join(' AND ') : 'TRUE', params };
}

// parseCourier(body) -> { ok:true, value:{ courierName, courierRef } } or { ok:false, message, details }.
// Both are optional. A missing, null or blank value becomes null. Text is trimmed.
// Real life: the owner types "G4S" and leaves the reference empty -> { courierName:'G4S', courierRef:null }.
export function parseCourier(body) {
  const b = body || {};
  const out = {};
  const details = {};
  for (const [key, label] of [['courierName', 'Courier or rider'], ['courierRef', 'Reference or phone']]) {
    const raw = b[key];
    if (raw === undefined || raw === null) {
      out[key] = null;
      continue;
    }
    if (typeof raw !== 'string') {
      details[key] = `${label} must be text`;
      continue;
    }
    const text = raw.trim();
    if (text.length > MAX_COURIER_LENGTH) {
      details[key] = `${label} can be at most ${MAX_COURIER_LENGTH} characters`;
      continue;
    }
    out[key] = text === '' ? null : text;
  }
  if (Object.keys(details).length) {
    return { ok: false, message: Object.values(details)[0], details };
  }
  return { ok: true, value: out };
}

// parseMessageStep(body) -> { ok:true, value:'fee' } or { ok:false, message }.
export function parseMessageStep(body) {
  const step = body && body.step;
  if (typeof step !== 'string' || !MESSAGE_STEPS.includes(step)) {
    return { ok: false, message: `step must be one of: ${MESSAGE_STEPS.join(', ')}` };
  }
  return { ok: true, value: step };
}
