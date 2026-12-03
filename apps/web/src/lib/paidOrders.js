// =============================================================================
// FILE: apps/web/src/lib/paidOrders.js   (Week 30 Day 3, marketplace paid orders and delivery)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/paidOrders.md  (its guide, line by line)
//   apps/web/tests/paidOrders.test.mjs  (tests every rule in this file)
//   apps/web/src/lib/baskets.js  (shopNameFor gives the shop's name for a receipt)
//   apps/web/src/lib/cart.js  (loadCustomer: the name the shopper typed at checkout)
//   apps/web/src/hooks/usePaidOrders.js  (the hook that reads the ledger in the browser)
//   apps/web/src/components/shop/PaymentStatus.js  (records an order here the moment it is paid)
//   apps/web/src/components/shop/NextToPay.js  (offers the next shop to pay, or the thank-you page)
//   apps/web/src/components/market/ThanksView.js  (the "Everything is paid" page body)
//   apps/web/src/lib/checkoutApi.js  (saveDeliveryNote: where the delivery words finally go)
//
// WHY THIS FILE EXISTS
//   A shopper pays several shops, one M-Pesa payment each. Each payment screen only knows its own order. This file is the
//   shopper's own small receipt book on their phone: one line per paid order. It lets the "Everything is paid" page list all
//   receipts and ask for delivery details ONCE for all shops, and it builds the one short delivery sentence the shop will read.
//
// WHY IMPORTANT
//   Without it the shopper would type their name and address again at every shop, and would have no single place to see what
//   they paid. With it the trip ends neatly and every seller gets the delivery details.
//
// DANGER
//   The ledger is for convenience only. It is NEVER proof of payment and never used to decide anything on the server: the
//   server knows what was really paid. Anyone can edit their own phone's storage, so the ledger must never be trusted for money.
//   Also: it holds a name and an area on the phone, so it must never hold secrets (no PIN, no full phone number).
//   And recording an order twice (the payment screen can re-run) must not make two lines: recordPaidOrder is safe to repeat.
//
// WHAT IT SOLVES
//   Real life: Amina pays Zawadi Fashions (KES 5,000) and Mama Njeri Shoes (KES 600). The "Everything is paid" page shows both
//   M-Pesa receipts, she types "Amina Wanjiru, Kilimani, Argwings Kodhek Road gate 3" once, and both shops receive that sentence.
//
// SYSTEM DESIGN
//   Architecture: functional core over a storage-like object (length not needed: one key), tested with a plain fake.
//   Layer: lib.
//   Flow: PaymentStatus (paid) -> recordPaidOrder -> phone storage -> usePaidOrders -> ThanksView / NextToPay
//         -> buildDeliveryNote -> saveDeliveryNote (existing API, one call per order) -> markDeliverySaved.
//   In: plain objects and the storage. Out: arrays and strings. Must never: call the network or touch React.
//   Scaling: at most MAX_ENTRIES (30) lines on one phone; independent of the number of shops on the platform.
//   Bad input: broken text gives an empty ledger, odd lines are dropped, strings are cut to safe lengths.
//   Where it sits in Rahisisha: marketplace web layer, next to cart.js (a basket before paying) and baskets.js (all baskets).
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell. Idempotent writes (same order recorded twice = one line). Server is the only
//   authority for money; the browser keeps drafts and convenience. DRY: the delivery sentence is built in one place.
//
// RULES
//   1. One line per order id, newest first, at most 30 lines.
//   2. A line holds: orderId, slug, shopName, totalCents, itemCount, receipt (the M-Pesa code), paidAt, deliverySaved.
//   3. Only recent lines (default 72 hours) are shown on the thank-you page.
//   4. The delivery sentence is "Name, area, details": blanks skipped, at most 300 characters (the API's limit).
//   5. Area is required, name is required, details are optional.
//
// DECISIONS
//   Alternative: ask the server for "all my orders". Rejected for now: the shopper has no account; the phone's own list is
//   enough and costs nothing. Alternative: one delivery note shared by the server. Rejected: each shop only sees its own order.
//   Alternative: keep delivery fields in the basket. Rejected: they are asked only after payment (the API accepts a note only
//   for a paid order).
//
// WHERE USED
//   PaymentStatus.js (record), usePaidOrders.js (read), ThanksView.js and NextToPay.js (show), and the tests.
//
// TRADEOFFS
//   Gain: no login, no server cost, one delivery form for many shops. Cost: per browser; clearing browser data loses the list
//   (the shops still have the orders). Change it when: shoppers ask to see old orders on another device (then add accounts).
//
// HOW TO USE
//   recordPaidOrder(localStorage, { orderId, slug, shopName, totalCents, itemCount, receipt }, new Date());
//   const recent = recentOrders(loadPaidOrders(localStorage), new Date());
//   const note = buildDeliveryNote({ name: 'Amina', area: 'Kilimani', details: 'gate 3' });  // 'Amina, Kilimani, gate 3'
//   markDeliverySaved(localStorage, ['order-1', 'order-2']);
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: a "paid bookings" ledger and one "where do we find you" form for several salons.
//   Example 2, a farm produce market: a ledger of paid farm orders and one drop-off point for all farms. Rename the key and
//   the fields. Rahisisha specific: the M-Pesa receipt field and the key name. General: everything else.
//   Copy checklist: this file, paidOrders.test.mjs, usePaidOrders.js. First test to run: "recording the same order twice
//   keeps one line".
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the thank-you page is empty after paying. Cause: PaymentStatus did not record the order (the storage was blocked),
//   or 72 hours have passed. Symptom: two lines for one payment. Cause: orderId changed between records. Symptom: delivery save
//   fails with "up to 300 characters". Cause: name, area and details together are too long; buildDeliveryNote cuts, but the
//   form should warn first.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   LEDGER_KEY: the name the phone files the list under. parseLedger: read it safely. recordPaidOrder: add a paid order once.
//   loadPaidOrders / recentOrders / pendingDelivery: look at the list. markDeliverySaved: tick off orders that have delivery
//   details. buildDeliveryNote / checkDelivery: make the sentence and check the form.
// =============================================================================

// The name the phone files the list under, and the limits.
export const LEDGER_KEY = 'rahisisha-paid-orders';
export const MAX_ENTRIES = 30;
export const RECENT_HOURS = 72;
export const NOTE_MAX = 300;

// Our own small signal (like the basket signal in cart.js): PaymentStatus sends it after writing, so NextToPay in the same
// tab shows the new order at once.
export const PAID_ORDERS_CHANGED_EVENT = 'rahisisha:paid-orders-changed';

export function announcePaidOrdersChanged() {
  try {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(PAID_ORDERS_CHANGED_EVENT));
  } catch {
    // No Event support: the page shows the order the next time it opens.
  }
}

// cut(value, max): a trimmed string no longer than max (anything else becomes '').
const cut = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

// parseLedger(raw) -> clean entries
// What: reads the saved text safely. Broken text gives []; lines without an order id, a shop or a valid money number are
//   dropped; strings are cut; deliverySaved is forced to true/false. Never throws.
// Example: parseLedger('{{') -> []; parseLedger('[{"orderId":"o1","slug":"a","totalCents":100}]') -> one line.
// (Shop profile) the shop's contacts are kept with a paid order, cleaned (only good numbers and short text)
import { cleanContacts } from './shopContacts.js';

export function parseLedger(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e.orderId === 'string' && e.orderId && typeof e.slug === 'string' && e.slug && Number.isInteger(e.totalCents) && e.totalCents >= 0)
      .map((e) => ({
        orderId: e.orderId.slice(0, 64),
        slug: e.slug.slice(0, 80),
        shopName: cut(e.shopName, 80),
        totalCents: e.totalCents,
        itemCount: Number.isInteger(e.itemCount) && e.itemCount > 0 ? e.itemCount : 0,
        // (Week 30 Day 4) the item names, e.g. 'ankara top × 1'. Older lines have none.
        itemsText: cut(e.itemsText, 160),
        receipt: cut(e.receipt, 40),
        paidAt: typeof e.paidAt === 'string' && !Number.isNaN(Date.parse(e.paidAt)) ? e.paidAt : new Date(0).toISOString(),
        deliverySaved: e.deliverySaved === true,
        // (Shop profile) only present when the shop shared contacts for this paid order
        ...(cleanContacts(e.contacts) ? { contacts: cleanContacts(e.contacts) } : {}),
      }))
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

// loadPaidOrders(store) -> entries (newest first). A missing or blocked store gives [].
export function loadPaidOrders(store) {
  if (!store) return [];
  try {
    return parseLedger(store.getItem(LEDGER_KEY)).sort((a, b) => Date.parse(b.paidAt) - Date.parse(a.paidAt));
  } catch {
    return [];
  }
}

// Write the list back (never throws). Returns true when it was written.
function writeLedger(store, entries) {
  try {
    store.setItem(LEDGER_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
    return true;
  } catch {
    return false; // storage full or blocked: the payment itself is fine, only the convenience list is lost
  }
}

// recordPaidOrder(store, order, now) -> the list after recording
// What: adds one paid order to the ledger. SAFE TO REPEAT: an order id already in the list is left alone (so a payment screen
//   that runs its "paid" step twice does not make two lines, and does not undo a saved delivery tick).
//   order = { orderId, slug, shopName, totalCents, itemCount, receipt }. now = a Date (for tests).
// Example: record order o1, then record o1 again -> still one line.
export function recordPaidOrder(store, order, now = new Date()) {
  if (!store || !order) return [];
  const existing = loadPaidOrders(store);
  const [line] = parseLedger(JSON.stringify([{ ...order, paidAt: now.toISOString(), deliverySaved: false }]));
  if (!line) return existing;
  if (existing.some((e) => e.orderId === line.orderId)) return existing;
  const next = [line, ...existing].slice(0, MAX_ENTRIES);
  writeLedger(store, next);
  return next;
}

// recentOrders(entries, now, hours) -> entries paid within the last `hours` (default 72), newest first.
// Why: the thank-you page is about THIS shopping trip, not an order from last month.
export function recentOrders(entries = [], now = new Date(), hours = RECENT_HOURS) {
  const since = now.getTime() - hours * 3600 * 1000;
  return entries.filter((e) => Date.parse(e.paidAt) >= since);
}

// pendingDelivery(entries) -> the orders that still have no delivery details saved.
export function pendingDelivery(entries = []) {
  return entries.filter((e) => !e.deliverySaved);
}

// markDeliverySaved(store, orderIds) -> the list after ticking those orders. Unknown ids are ignored.
export function markDeliverySaved(store, orderIds = []) {
  if (!store) return [];
  const ids = new Set(orderIds);
  const next = loadPaidOrders(store).map((e) => (ids.has(e.orderId) ? { ...e, deliverySaved: true } : e));
  writeLedger(store, next);
  return next;
}

// buildDeliveryNote({ name, area, details }) -> 'Amina, Kilimani, gate 3'
// What: the ONE sentence a shop reads. Blank parts are skipped; the whole thing is cut at 300 characters (the API's limit).
// Why: one place builds it, so every shop gets the same tidy format ("Name, area, details").
export function buildDeliveryNote({ name = '', area = '', details = '' } = {}) {
  return [name, area, details]
    .map((part) => String(part ?? '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(', ')
    .slice(0, NOTE_MAX);
}

// checkDelivery({ name, area, details }) -> { ok, errors }
// What: checks the form before saving. name and area are required; the finished sentence must fit in 300 characters.
// Example: ({ name:'', area:'Kilimani' }) -> { ok:false, errors:{ name:'Type your name' } }
export function checkDelivery({ name = '', area = '', details = '' } = {}) {
  const errors = {};
  if (!String(name).trim()) errors.name = 'Type your name';
  if (!String(area).trim()) errors.area = 'Type the area or town';
  const full = [name, area, details].map((p) => String(p ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(', ');
  if (full.length > NOTE_MAX) errors.details = `Too long: ${full.length} of ${NOTE_MAX} characters. Shorten the details.`;
  return { ok: Object.keys(errors).length === 0, errors };
}
