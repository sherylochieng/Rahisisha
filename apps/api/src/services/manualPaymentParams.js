// =============================================================================
// FILE: apps/api/src/services/manualPaymentParams.js   (Week 31 Day 3, how customers buy)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/src/services/manualPaymentParams.md  its own guide
//   apps/api/src/services/reportRange.js  (Week 31 Day 4) parseIsoDay and daysBetween for the from and to filter
//   apps/api/src/utils/orderOwnerRules.js  (Week 31 Day 4) MAX_SEARCH_LENGTH, and buildSearchClause which the Payments list uses with the parsed search word
//   apps/api/src/controllers/ownerPayment.controller.js  calls parseMarkPaid
//   apps/api/src/controllers/paymentsList.controller.js  calls parsePaymentsFilter
//   apps/api/src/services/manualPayment.service.js  receives the checked code
//   apps/api/tests/manualPaymentParams.test.js  tests every rule
//   sql/migrations/045_how_customers_buy.sql  orders_mpesa_code_len_chk, orders_paid_method_chk and orders_paid_by_chk back these rules up
//
// WHY THIS FILE EXISTS
//   Two small checks need a home away from Express and Postgres: the optional M-Pesa code the owner types on "Mark as paid", and the filters on the Payments page (by method, by who confirmed).
//
// WHY IMPORTANT
//   The code is stored and later searched. A clean, upper-case, letters-and-digits code makes searching exact and stops junk or a long essay being saved. A bad filter word must be a kind 400, not a database error.
//
// DANGER
//   If the code check is loosened, a code with spaces or lower case stops matching the search box (which looks for upper-case codes). If the filter lists drift from the database CHECKs, the page offers a filter that never matches.
//
// WHAT IT SOLVES
//   Real life: Zawadi pastes "qwe12abcd3 " from her M-Pesa message. We save QWE12ABCD3. She leaves it empty: also fine, the code is optional. She types "paid ok": refused, "An M-Pesa code is 8 to 12 letters and numbers".
//
// SYSTEM DESIGN
//   Architecture: functional core. Layer: service helper, pure, no database, no Express.
//   Flow: web -> POST /v1/orders/:id/mark-paid or GET /v1/payments -> controller -> [these parsers] -> service / SQL.
//   In: raw body or query. Out: { ok:true, value } | { ok:false, details }. Must never: read the database or throw for bad input.
//   Dependants: two controllers and their tests. Scale: pure string work. Safety: unknown keys are named, wrong types refused.
//   Position: beside buyingParams.js and setupParams.js.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell, single source of truth (the allowed method words live here once), defence in depth (database CHECKs behind).
//
// RULES
//   1. Mark as paid accepts only the key "code". The code is optional; when given it is trimmed, upper-cased, and must be 8 to 12 letters and digits.
//   2. Payments filters: method is all, stk, till, paybill or send; confirmedBy is mpesa or owner; limit is 1 to 100 (default 50).
//
// WHY IT IS USED
//   Both controllers call it. Without it each would write its own checks.
//
// PRACTICAL EXAMPLE
//   parseMarkPaid({ code: ' qwe12abcd3 ' }) -> { ok:true, value:{ code:'QWE12ABCD3' } }
//   parsePaymentsFilter({ method:'till' }) -> { ok:true, value:{ method:'till', confirmedBy:null, limit:50 } }
//
// DECISIONS
//   Same code shape as receiptFor() in orderOwnerRules.js (8 to 12 letters and digits) so a typed code is findable in the Orders search.
//
// WHERE USED
//   ownerPayment.controller.js, paymentsList.controller.js.
//
// TRADEOFFS
//   Gain: tiny and testable. Cost: M-Pesa could change its code length; change it here once.
//
// HOW TO USE
//   const r = parseMarkPaid(req.body); if (!r.ok) return 400 with r.details;
//   const f = parsePaymentsFilter(req.query); if (!f.ok) return 400 with f.details;
//
// REUSE IN FUTURE PROJECTS
//   1. School fee tracker: the bursar's receipt number is the optional code. 2. Farm marketplace: the buyer's transfer reference. Copy, change the pattern.
//   Specific to Rahisisha: M-Pesa code shape. General: optional reference plus filter words.
//   First test to run: manualPaymentParams.test.js.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: 400 "An M-Pesa code is 8 to 12 letters and numbers". Cause: spaces or symbols inside the code. Fix: paste the code only.
//   Symptom: 400 on method. Cause: the page sent an unknown word. Fix: use one of METHODS.
//
// EXPLAINED PIECE BY PIECE
//   PIECE 1 the lists  PIECE 2 parseMarkPaid (the code)  PIECE 3 parsePaymentsFilter (the filters)
//
// ALSO (Week 31 Day 4, Reports and Payments search)
//   parsePaymentsFilter also returns search, from and to (a word up to 60 letters, and two real days that are in order and at most 366 days apart, using apps/api/src/services/reportRange.js). Older tests 5 and 6 in apps/api/tests/manualPaymentParams.test.js were widened to expect the three new keys.
// =============================================================================

// (Week 31 Day 4) shared rules for the new search and day filter on Payments (one place for the length limit and the day checks).
import { MAX_SEARCH_LENGTH } from '../utils/orderOwnerRules.js';
import { parseIsoDay, daysBetween, MAX_RANGE_DAYS } from './reportRange.js';

// PIECE 1: the allowed words, same as the CHECKs in migration 045.
export const PAY_METHOD_WORDS = ['stk', 'till', 'paybill', 'send'];
export const CONFIRMED_BY_WORDS = ['mpesa', 'owner'];

// PIECE 2: parseMarkPaid(body). Real life: the owner pastes the code from the M-Pesa message (or leaves it empty).
export function parseMarkPaid(body) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const details = {};
  for (const key of Object.keys(b)) if (key !== 'code') details[key] = 'Not a known field';

  let code = null;
  if (b.code !== undefined && b.code !== null && b.code !== '') {
    if (typeof b.code !== 'string') {
      details.code = 'An M-Pesa code is 8 to 12 letters and numbers';
    } else {
      const cleaned = b.code.trim().toUpperCase();
      if (cleaned === '') code = null;
      else if (!/^[A-Z0-9]{8,12}$/.test(cleaned)) details.code = 'An M-Pesa code is 8 to 12 letters and numbers';
      else code = cleaned;
    }
  }
  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, value: { code } };
}

// PIECE 3: parsePaymentsFilter(query). Real life: the Payments page "Till only" chip and "Confirmed by me" chip.
export function parsePaymentsFilter(query) {
  const q = query && typeof query === 'object' ? query : {};
  const details = {};

  let method = null;
  if (q.method !== undefined && q.method !== '' && q.method !== 'all') {
    if (typeof q.method !== 'string' || !PAY_METHOD_WORDS.includes(q.method)) {
      details.method = `method must be one of: all, ${PAY_METHOD_WORDS.join(', ')}`;
    } else method = q.method;
  }

  let confirmedBy = null;
  if (q.confirmedBy !== undefined && q.confirmedBy !== '') {
    if (typeof q.confirmedBy !== 'string' || !CONFIRMED_BY_WORDS.includes(q.confirmedBy)) {
      details.confirmedBy = `confirmedBy must be one of: ${CONFIRMED_BY_WORDS.join(', ')}`;
    } else confirmedBy = q.confirmedBy;
  }

  // (Week 31 Day 4) search words: name, phone, order number, M-Pesa code or amount (the same rule as the Orders search).
  let search = null;
  if (q.q !== undefined && q.q !== '') {
    if (typeof q.q !== 'string') details.q = 'q must be text';
    else if (q.q.trim().length > MAX_SEARCH_LENGTH) details.q = `Search text can be at most ${MAX_SEARCH_LENGTH} characters`;
    else search = q.q.trim() === '' ? null : q.q.trim();
  }

  // (Week 31 Day 4) optional day range on the day the order was PAID, Nairobi days written YYYY-MM-DD. Either end may be left out.
  let from = null;
  let to = null;
  if (q.from !== undefined && q.from !== '') {
    from = parseIsoDay(q.from);
    if (!from) details.from = 'from must be a real day written YYYY-MM-DD';
  }
  if (q.to !== undefined && q.to !== '') {
    to = parseIsoDay(q.to);
    if (!to) details.to = 'to must be a real day written YYYY-MM-DD';
  }
  if (from && to) {
    if (from > to) details.to = 'to cannot be before from';
    else if (daysBetween(from, to) > MAX_RANGE_DAYS) details.to = `the range can be at most ${MAX_RANGE_DAYS} days`;
  }

  const parsed = parseInt(q.limit, 10);
  const limit = Math.min(Math.max(Number.isNaN(parsed) ? 50 : parsed, 1), 100);

  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, value: { method, confirmedBy, limit, search, from, to } };
}
