// =============================================================================
// FILE: apps/web/src/lib/paymentsView.js   (Week 31 Day 3, How customers buy: the Payments page, paid orders by method)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/paymentsView.md  its own guide
//   apps/web/src/components/owner/payments/PaymentsTabs.js  draws the two tabs and the method chips from the lists below
//   apps/web/src/components/owner/payments/PaidOrdersList.js  draws the totals and the rows
//   apps/web/src/app/(authed)/payments/page.js  reads the address, asks the API, hands the answer to the components
//   apps/web/src/lib/format.js  formatKes and formatNairobiTime
//   apps/api/src/controllers/paymentsList.controller.js  GET /v1/payments, the other end
//   apps/api/src/services/manualPaymentParams.js  parsePaymentsFilter: the method words (all, stk, till, paybill, send) this file must match
//   apps/web/tests/buyingView.test.mjs  tests every function here
//
// WHY THIS FILE EXISTS
//   The Payments page now answers "which orders did customers pay for, and how?" with a method filter (M-Pesa prompt, Till, Paybill, Number) and a label saying who confirmed each one ("Confirmed by M-Pesa" or "Confirmed by you"). The decisions (which words, which address, what a row says) are pure logic and live here.
//
// WHY IMPORTANT
//   It is the owner's money record. A wrong label tells her a payment was confirmed by M-Pesa when it was only her word, or the filter shows nothing because a word does not match the API.
//
// DANGER
//   The method words must match the API exactly (all, stk, till, paybill, send). A typo makes the API answer 400. Never add money up here: totals come from the API. Old orders have no method; the API reads them as stk / mpesa, so this file never invents a label for them.
//
// WHAT IT SOLVES
//   Zawadi taps "Till": the address becomes /payments?method=till, the page asks GET /v1/payments?method=till, and each row says "Till · Confirmed by you · QWE12ABCD3".
//
// SYSTEM DESIGN
//   Architecture: functional core; the page and components are thin shells. Layer: lib.
//   Flow: Owner phone -> /payments?method=till -> [parsePaymentsSearch] -> page.js -> serverGetPage(/payments + paymentsQuery) -> API -> Postgres, then rowView per row.
//   In: the address search params and API rows. Out: plain objects and strings. Must never: fetch, touch React, add money, throw.
//   Dependants: page.js, PaymentsTabs.js, PaidOrdersList.js. Scale: the API pages with a cursor (50 rows); this file never holds more than one page.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core / imperative shell, single source of truth (one list of methods), never trust the address bar (every value is checked).
//
// RULES
//   1. Only the words in METHOD_CHIPS are ever sent as method. Anything else becomes all.
//   2. The cursor is sent only if it looks like our bookmarks (letters, digits, _ and -).
//   3. The wallet ledger stays reachable at ?view=wallet; everything else shows paid orders.
//   4. The confirmed label is "Confirmed by M-Pesa" or "Confirmed by you"; no label if the API did not say.
//
// WHY IT IS USED
//   Without it the page would hold the word lists and label rules inline and nothing would be testable.
//
// PRACTICAL EXAMPLE
//   parsePaymentsSearch({ method: 'till', cursor: 'abc_1' }) -> { view: 'orders', method: 'till', cursor: 'abc_1' }
//   paymentsHref({ method: 'till' }) -> '/payments?method=till'
//
// DECISIONS
//   Paid orders is the default tab (the money question), the wallet ledger is one tap away. Wallet left the menu but its data is not lost.
//
// WHERE USED
//   payments/page.js, PaymentsTabs.js, PaidOrdersList.js, tests/buyingView.test.mjs.
//
// TRADEOFFS
//   Gain: shareable addresses, no client JavaScript. Cost: each chip is a page load (fast, server rendered).
//
// HOW TO USE
//   const q = parsePaymentsSearch(await searchParams);
//   const res = await serverGetPage('/payments' + paymentsQuery(q));
//   const rows = res.data.map(rowView);
//
// REUSE IN FUTURE PROJECTS
//   1. School fee tracker: payments by "Cash / Bank / M-Pesa". Rename METHOD_CHIPS and the labels.
//   2. Farm marketplace: payouts by "Bank / Mobile money". Same parse / href / row shape.
//   Specific to Rahisisha: stk / till / paybill / send. General: filter chips from the address bar.
//   Copy checklist: this file and its test, plus a list endpoint with a filter. First test: tests/buyingView.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the API answers 400 on a chip. Cause: a method word here differs from parsePaymentsFilter. Fix: align METHOD_CHIPS.
//   Symptom: Older payments loops back to page 1. Cause: the cursor was dropped by paymentsHref. Fix: pass cursor through.
//
// EXPLAINED PIECE BY PIECE
//   PIECE 1 constants and chips   PIECE 2 parsePaymentsSearch   PIECE 3 paymentsQuery   PIECE 4 paymentsHref   PIECE 5 rowView   PIECE 6 totalsView
//
// ALSO (Week 31 Day 4, Reports and Payments search)
//   Search and day filter: paymentsQuery/paymentsHref take q, from and to; new parsePaymentsFilters, filterSummary, waitingSummary, realDay, methodLabel and PAYMENTS_SEARCH_MAX. Used by apps/web/src/components/owner/payments/PaymentsSearch.js and apps/web/src/lib/reportsView.js. Tested by apps/web/tests/paymentsSearch.test.mjs.
// =============================================================================

import { formatKes, formatNairobiTime } from './format.js';
// (Week 31 Day 4) prettyNumber turns 254712345678 into 0712 345 678 for the pay-to card.
import { prettyNumber } from './shopContacts.js';

// PIECE 1: the page, the API path and the two tabs.
export const PAYMENTS_PAGE_HREF = '/payments';
export const PAYMENTS_API_PATH = '/payments';
export const PAYMENTS_PAGE_SIZE = 50;
export const PAYMENTS_TABS = [
  // (Week 31 Day 4) Waiting for payment comes first: it is the tray the owner has to act on. Mark as paid lives here.
  { id: 'waiting', label: 'Waiting for payment' },
  { id: 'orders', label: 'Paid orders' },
  { id: 'wallet', label: 'Wallet' },
];

// (Week 31 Day 4) visibleTabs(hasWallet) -> the tabs to draw. The Wallet tab is only for shops that have wallet lines.
// Real life: a shop paid to its own till has no wallet lines, so it sees Waiting for payment and Paid orders only. Nothing is deleted: /payments?view=wallet still opens.
export function visibleTabs(hasWallet) {
  return PAYMENTS_TABS.filter((t) => t.id !== 'wallet' || hasWallet === true);
}

// PIECE 1: the method chips, in the order the owner sees them. id = the word the API understands.
export const METHOD_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'stk', label: 'M-Pesa prompt' },
  { id: 'till', label: 'Till' },
  { id: 'paybill', label: 'Paybill' },
  { id: 'send', label: 'Number' },
];

const CURSOR_PATTERN = /^[A-Za-z0-9_-]{1,300}$/;
const METHOD_WORDS = Object.fromEntries(METHOD_CHIPS.map((c) => [c.id, c.label]));

// PIECE 2: parsePaymentsSearch(searchParams) -> { view, method, cursor }. Never trusts the address bar.
// Real life: someone types ?method=banana; they get All, not an error page.
export function parsePaymentsSearch(sp, fallback = 'orders') {
  const s = sp && typeof sp === 'object' ? sp : {};
  const first = (v) => (Array.isArray(v) ? v[0] : v);
  // (Week 31 Day 4) three views now. A missing or unknown word uses the fallback (default 'orders', so old callers behave exactly as before).
  const v = first(s.view);
  const view = v === 'wallet' || v === 'waiting' || v === 'orders' ? v : fallback;
  const m = first(s.method);
  const method = typeof m === 'string' && METHOD_WORDS[m] ? m : 'all';
  const c = first(s.cursor);
  const cursor = typeof c === 'string' && CURSOR_PATTERN.test(c) ? c : null;
  return { view, method, cursor };
}

// PIECE 3: paymentsQuery({ method, cursor }) -> '?limit=50&method=till&cursor=...'. method=all sends nothing.
export function paymentsQuery({ method = 'all', cursor = null, q: word = '', from = null, to = null } = {}) {
  let q = `?limit=${PAYMENTS_PAGE_SIZE}`;
  // (Week 31 Day 4) the search word and the paid-day range go to the API as they are typed (the API checks them again).
  if (word) q += `&q=${encodeURIComponent(word)}`;
  if (from) q += `&from=${encodeURIComponent(from)}`;
  if (to) q += `&to=${encodeURIComponent(to)}`;
  if (method !== 'all' && METHOD_WORDS[method]) q += `&method=${encodeURIComponent(method)}`;
  if (cursor && CURSOR_PATTERN.test(cursor)) q += `&cursor=${encodeURIComponent(cursor)}`;
  return q;
}

// PIECE 4: paymentsHref({ view, method, cursor }) -> the address for a tab, a chip or "Older payments". The default view and method are left out.
export function paymentsHref({ view = 'orders', method = 'all', cursor = null, explicit = false, q = '', from = null, to = null } = {}) {
  const parts = [];
  if (view === 'wallet') parts.push('view=wallet');
  // (Week 31 Day 4) waiting is always spelled out. orders is spelled out when explicit is true, because the page may now open on Waiting by default and a plain /payments would send the owner back to it.
  if (view === 'waiting') parts.push('view=waiting');
  if (view === 'orders' && explicit) parts.push('view=orders');
  if (view !== 'wallet' && method !== 'all' && METHOD_WORDS[method]) parts.push(`method=${encodeURIComponent(method)}`);
  // (Week 31 Day 4) search and day range stay in the address so they survive a refresh, the Back button and a bookmark. The wallet has no search.
  if (view !== 'wallet' && q) parts.push(`q=${encodeURIComponent(q)}`);
  if (view === 'orders' && from) parts.push(`from=${encodeURIComponent(from)}`);
  if (view === 'orders' && to) parts.push(`to=${encodeURIComponent(to)}`);
  if (cursor) parts.push(`cursor=${encodeURIComponent(cursor)}`);
  return parts.length ? `${PAYMENTS_PAGE_HREF}?${parts.join('&')}` : PAYMENTS_PAGE_HREF;
}

// PIECE 5: rowView(row) -> everything one paid-order line needs, from one API row (camelCase, as GET /v1/payments sends it).
export function rowView(row) {
  const r = row && typeof row === 'object' ? row : {};
  return {
    id: r.orderId,
    ref: r.orderRef || '',
    name: r.customerName || 'Customer',
    amount: Number.isInteger(r.amountCents) ? formatKes(r.amountCents) : '',
    when: r.paidAt ? formatNairobiTime(r.paidAt) : '',
    methodLabel: METHOD_WORDS[r.method] && r.method !== 'all' ? METHOD_WORDS[r.method] : '',
    confirmedLabel: r.confirmedBy === 'owner' ? 'Confirmed by you' : r.confirmedBy === 'mpesa' ? 'Confirmed by M-Pesa' : '',
    code: r.code || '',
  };
}

// PIECE 6: totalsView(totals) -> { count, amount, text } from the API totals { count, totalCents } (never added up here).
export function totalsView(totals) {
  const t = totals && typeof totals === 'object' ? totals : {};
  const count = Number.isInteger(t.count) ? t.count : 0;
  const amount = Number.isInteger(t.totalCents) ? formatKes(t.totalCents) : formatKes(0);
  return { count, amount, text: `${count} ${count === 1 ? 'order' : 'orders'} paid` };
}

// =============================================================================
// (Week 31 Day 4) Everything below was added for the three top cards, the Waiting for payment tab and the WhatsApp receipt.
// PIECE 6 payToView   PIECE 7 summaryCardsView   PIECE 8 waitingRowView   PIECE 9 waitingPath
// =============================================================================

// PIECE 6: payToView(payTo) -> the words of the first card. One switch on the state word the API sends.
// Real life: { state: 'paybill', number: '123456', account: 'Zawadi' } -> title "Customers pay to", value "Paybill 123456", sub "Account: Zawadi".
// Unknown or missing answers become the safe "Not set yet" card, so a failed or older API never draws a wrong till.
export function payToView(payTo) {
  const p = payTo && typeof payTo === 'object' ? payTo : {};
  const link = '/setup/buying';
  if (p.state === 'till' && p.number) return { title: 'Customers pay to', value: `Till ${p.number}`, sub: 'Change', href: link, dashed: false };
  if (p.state === 'paybill' && p.number) {
    return { title: 'Customers pay to', value: `Paybill ${p.number}`, sub: p.account ? `Account: ${p.account}` : 'Change', href: link, dashed: false };
  }
  if (p.state === 'send' && p.number) {
    // The saved number is stored as 2547...; prettyNumber gives 0712 345 678. If it is not that shape, show it as saved.
    return { title: 'Customers send money to', value: prettyNumber(String(p.number)) || String(p.number), sub: 'Change', href: link, dashed: false };
  }
  if (p.state === 'auto') return { title: 'Customers pay by', value: 'Automatic M-Pesa', sub: 'Orders are marked paid for you', href: link, dashed: false };
  if (p.state === 'chat') return { title: 'Customers order by', value: 'Chat or phone', sub: 'Change', href: link, dashed: false };
  return { title: 'Customers pay to', value: 'Not set yet', sub: 'Add a till, paybill or number', href: link, dashed: true };
}

// PIECE 7: summaryCardsView(summary) -> { payTo, waiting, received } three card objects, or null when the answer is unreadable.
// Real life: waiting { count: 2, totalCents: 472000 } -> value "2 orders", sub "KES 4,720.00", attention true (the orange outline).
export function summaryCardsView(summary, view = '') {   // (Week 31 Day 4) view lights the card of the tab being looked at, like the stat tiles on Orders
  const s = summary && typeof summary === 'object' ? summary : null;
  if (!s || !s.payTo || !s.waiting || !s.received) return null;
  const count = Number.isInteger(s.waiting.count) ? s.waiting.count : 0;
  const waitingCents = Number.isInteger(s.waiting.totalCents) ? s.waiting.totalCents : 0;
  const orders = Number.isInteger(s.received.orders) ? s.received.orders : 0;
  const receivedCents = Number.isInteger(s.received.cents) ? s.received.cents : 0;
  return {
    payTo: payToView(s.payTo),
    waiting: {
      title: 'Waiting for you to confirm',
      value: `${count} ${count === 1 ? 'order' : 'orders'}`,
      sub: count > 0 ? formatKes(waitingCents) : 'Nothing to confirm',
      href: paymentsHref({ view: 'waiting' }),
      attention: count > 0,
      active: view === 'waiting',
    },
    received: {
      title: 'Received this week',
      value: formatKes(receivedCents),
      sub: `${orders} paid ${orders === 1 ? 'order' : 'orders'}`,
      href: paymentsHref({ view: 'orders', explicit: true }),
      attention: false,
      active: view === 'orders',
    },
    count,
  };
}

// PIECE 8: waitingRowView(row) -> what one Waiting for payment row says. The row is one order from GET /v1/orders?view=waiting.
// Real life: { id, customer_name: 'Amina', total_cents: 122000, customer_said_paid_at: '...' } -> name Amina, amount KES 1,220.00, saidPaid true.
// The order reference is built the same way the API builds it (ORD- plus the first 8 letters of the id), so the owner sees the number the customer saw.
export function waitingRowView(row) {
  const r = row && typeof row === 'object' ? row : {};
  const id = typeof r.id === 'string' ? r.id : '';
  return {
    id,
    ref: id ? `ORD-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}` : '',
    name: r.customer_name || 'Customer',
    amount: Number.isInteger(r.total_cents) ? formatKes(r.total_cents) : Number.isInteger(Number(r.total_cents)) ? formatKes(Number(r.total_cents)) : '',
    saidPaid: Boolean(r.customer_said_paid_at),
    phone: typeof r.customer_phone === 'string' ? r.customer_phone : '',
  };
}

// PIECE 9: waitingPath() -> the API address of the waiting list, oldest first so the order that has waited longest is on top.
// Real life: GET /orders?view=waiting&sort=oldest&limit=50.
export function waitingPath(q = '') {
  // (Week 31 Day 4) the same search box works on the waiting list: Orders already understands q (name, phone, ORD- number, M-Pesa code, amount).
  return `/orders?view=waiting&sort=oldest&limit=${PAYMENTS_PAGE_SIZE}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
}

// PIECE 10 (Week 31 Day 4): keepConfirmedRows(rows, done) -> the rows to draw, as [{ row, saved }].
// Why: after Mark as paid the page refreshes and the API no longer sends that order, so the row (and its Send receipt link) would disappear before the owner can tap it.
// How: every row from the API is drawn (saved = null unless already confirmed). Confirmed rows the API no longer sends are put back, in the order they were confirmed, after the rows still waiting.
// Real life: 3 orders wait, Amina confirms one, the API now sends 2, and this returns 3 with the confirmed one still showing Paid and its receipt link.
export function keepConfirmedRows(rows, done) {
  const list = Array.isArray(rows) ? rows : [];
  const kept = Array.isArray(done) ? done : [];
  const byId = new Map(kept.map((d) => [d.id, d.saved]));
  const out = list.map((row) => ({ row, saved: byId.has(row.id) ? byId.get(row.id) : null }));
  const present = new Set(list.map((r) => r.id));
  for (const d of kept) if (!present.has(d.id)) out.push({ row: d.row, saved: d.saved });
  return out;
}

// PIECE 11 (Week 31 Day 4): parsePaymentsFilters(sp) -> { q, from, to } read from the page address. Kept apart from parsePaymentsSearch so the older rules and their tests stay exactly as they were.
// q: trimmed text of at most 60 characters ('' when absent). from and to: a real day written YYYY-MM-DD, else null (junk in the address is ignored, never an error page).
// Real life: /payments?view=orders&q=wanjiru&from=2026-12-01 -> { q: 'wanjiru', from: '2026-12-01', to: null }.
export const PAYMENTS_SEARCH_MAX = 60;
export function realDay(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const d = new Date(`${text}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== text ? null : text;
}
export function parsePaymentsFilters(sp) {
  const s = sp && typeof sp === 'object' ? sp : {};
  const first = (v) => (Array.isArray(v) ? v[0] : v);
  const raw = first(s.q);
  const q = typeof raw === 'string' ? raw.trim().slice(0, PAYMENTS_SEARCH_MAX) : '';
  let from = realDay(first(s.from));
  let to = realDay(first(s.to));
  // A backwards range would be refused by the API, so swap it here instead of showing an error: from 5 Dec to 1 Dec means 1 Dec to 5 Dec.
  if (from && to && from > to) [from, to] = [to, from];
  return { q, from, to };
}

// PIECE 12 (Week 31 Day 4): filterSummary({ q, from, to }, totals) -> the one line under the search box, or '' when nothing is filtered.
// Real life: q = wanjiru, 2 orders, KES 8,400 -> 2 orders found, KES 8,400 in total.
export function filterSummary(filters, totals) {
  const f = filters || {};
  if (!f.q && !f.from && !f.to) return '';
  const count = totals && Number.isInteger(totals.count) ? totals.count : 0;
  const cents = totals && Number.isInteger(totals.totalCents) ? totals.totalCents : 0;
  if (count === 0) return 'No orders found. Try a different word or day.';
  return `${count} ${count === 1 ? 'order' : 'orders'} found, ${formatKes(cents)} in total`;
}

// PIECE 13 (Week 31 Day 4): waitingSummary(count) -> the line under the search box on the Waiting tab.
// Real life: 3 -> "3 waiting orders found"; 0 -> "No waiting orders found."
export function waitingSummary(count) {
  const n = Number.isInteger(count) ? count : 0;
  return n === 0 ? 'No waiting orders found.' : `${n} waiting ${n === 1 ? 'order' : 'orders'} found`;
}

// PIECE 14 (Week 31 Day 4): methodLabel(id) -> the owner's word for a way of paying ('stk' -> 'M-Pesa prompt'), or '' when unknown. Used by the Payments report so both screens use the same words.
export function methodLabel(id) {
  return METHOD_WORDS[id] && id !== 'all' ? METHOD_WORDS[id] : '';
}

