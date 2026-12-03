// =============================================================================
// FILE: apps/web/src/lib/myOrders.js   (Week 30 Day 3, My orders: never lose a waiting or paid order)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/myOrders.md  (its guide, line by line)
//   apps/web/tests/myOrders.test.mjs  (tests every rule in this file)
//   apps/web/src/lib/paidOrders.js  (the PAID receipt list this file reads; recordPaidOrder is reused, not copied)
//   apps/web/src/lib/cart.js  (toCheckoutItems: what a basket looks like to the till; the basket is cleared with clearCart)
//   apps/web/src/hooks/useMyOrders.js  (the hook that reads, refreshes and writes using these rules)
//   apps/web/src/components/market/MyOrdersView.js  (draws the rows these rules build)
//   apps/web/src/components/shop/CheckoutFlow.js  (calls recordWaitingOrder the moment a payment starts)
//   apps/web/src/components/shop/PaymentStatus.js  (calls dropWaitingOrder when the payment is confirmed)
//   apps/web/src/lib/checkoutApi.js  (fetchOrderStatus: the public answer classifyOrderStatus reads)
//
// WHY THIS FILE EXISTS
//   Today an order exists in the shopper's browser only while the payment screen is open. A shopper who pays, then closes the
//   tab, or whose payment arrives late, finds an empty basket and no trace of the order: nowhere to add delivery details, nowhere
//   to see "was it paid?". This file holds the pure rules of a small second list, the WAITING orders (payment started, not yet
//   confirmed), and the rules that merge it with the PAID receipt list into one "My orders" list.
//
// WHY IMPORTANT
//   An order is money. A shopper who cannot find a paid order cannot give a delivery address, and the shop packs nothing.
//   A shopper who cannot find a waiting order may pay twice. These rules make sure every order started on this phone can be found.
//
// DANGER
//   1. Everything stored here is for SHOWING only. Prices, names and states in the browser are never trusted by the server; the
//      server decides what was paid. classifyOrderStatus only reads the server's answer, it never invents one.
//   2. A waiting order turns into a paid one ONLY when the server's answer says paid. Never record a paid order from anything else.
//   3. The basket is emptied when a waiting order turns paid ONLY if the basket is still exactly what was paid for
//      (shouldClearBasket). Otherwise a shopper who added a new item meanwhile would lose it.
//   4. Storage can be full or blocked (private tabs). Every function survives that and never throws.
//
// WHAT IT SOLVES
//   Real life: Amina presses pay at Zawadi, enters her PIN, and her phone locks. M-Pesa confirms a minute later. She opens My
//   orders from the bag icon. The page asks the shop, hears "paid", writes the receipt, empties the Zawadi basket (it is still the
//   same dress she paid for) and says "Add delivery details".
//
// SYSTEM DESIGN
//   Architecture: functional core (pure functions over a store object and plain data); the hook and the view are the shell. Layer: lib.
//   Flow: CheckoutFlow -> recordWaitingOrder -> localStorage('rahisisha-waiting-orders')
//         My orders page -> useMyOrders -> fetchOrderStatus (public API) -> classifyOrderStatus -> recordPaidOrder / dropWaitingOrder
//         -> buildOrderRows(waiting, paid) -> MyOrdersView draws.
//   In: a store (localStorage or a fake), plain order objects, the server's order-status answer. Out: lists, rows, small booleans.
//   Must never: call the network, touch React, decide money.
//   Scaling: at most 10 waiting lines and 30 paid lines per phone; sorting that is nothing. 1 shop or 10,000 shops makes no
//   difference because the lists live on the shopper's phone, not on our server. Bad input becomes an empty list, not a crash.
//   Where it sits in Rahisisha: the buyer side of the marketplace, next to baskets.js (baskets) and paidOrders.js (receipts).
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell; single source of truth (one place decides what "waiting", "paid" and "stale" mean);
//   idempotency (recording the same order twice is one line); defence in depth (the server stays the only authority on money, a
//   basket is cleared only when it matches what was paid).
//
// RULES
//   1. A waiting line is written when the payment starts, once per order id (safe to repeat).
//   2. A waiting line older than 120 minutes is hidden and dropped: the shop releases the held items by then, so an old line would
//      only confuse.
//   3. The server's answer decides: paid (payment says paid, or the order is paid or packed or sent or delivered), closed (the
//      order is cancelled), failed (the payment failed, the shopper may try again), otherwise still waiting.
//   4. A paid order is never shown twice: if an order is in both lists, the paid line wins.
//   5. Rows are newest first.
//
// DECISIONS
//   Alternative: put waiting orders into the existing paid receipt list with a flag (rejected: the paid list feeds the Everything
//   is paid page and the delivery form, and a flag would have touched every one of those rules and tests).
//   Alternative: keep orders on the server per shopper (rejected for now: shoppers have no login; an account is a later feature).
//   Chosen: a small second list, merged only for display.
//
// WHERE USED
//   useMyOrders.js, MyOrdersView.js, CheckoutFlow.js, PaymentStatus.js, tests/myOrders.test.mjs.
//
// TRADEOFFS
//   Gain: nothing lost, small, testable, no server change. Cost: orders live on one phone and one browser only, and are lost when
//   the shopper clears site data. Change it when: shoppers get accounts, then My orders can come from the server.
//
// HOW TO USE
//   import { recordWaitingOrder, loadWaitingOrders, dropWaitingOrder, activeWaiting, classifyOrderStatus,
//            buildOrderRows, shouldClearBasket, basketKeyOf, agoWords } from '../lib/myOrders';
//   recordWaitingOrder(window.localStorage, { orderId, slug, shopName, totalCents, itemCount, basketKey }, new Date());
//   classifyOrderStatus({ orderStatus: 'created', payment: { status: 'paid' } })   // 'paid'
//   buildOrderRows(activeWaiting(loadWaitingOrders(store), now), paidEntries, now)  // rows for the page
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: "My bookings" for guests with no login: record a booking line when it is made, ask the server
//   later whether the deposit was paid, merge with confirmed bookings. Rename orderId to bookingId and the status words.
//   Example 2, a school fees app: "My payments" for a parent who is not logged in. Same list, same merge, same stale rule.
//   Rahisisha specific: the status words and the basket matching. General: record at start, ask the server later, merge, hide stale.
//   Copy checklist: this file, myOrders.test.mjs, a localStorage key name, and the one public "order status" call. First test to
//   run: "recording the same waiting order twice leaves one line".
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a waiting order never turns paid. Cause: the status call fails (offline) or the server says not paid; look at the
//   Network tab for GET .../orders/<id>. Symptom: a paid order shows twice. Cause: orderId differs between the two lists; look at
//   what was recorded. Symptom: the basket was not emptied after payment. Cause: it changed since (correct: shouldClearBasket is
//   false) or the line had no basketKey. Symptom: nothing is listed. Cause: storage blocked or the line is older than 120 minutes.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   The constants name the notebook and its limits. parseWaiting / load read the notebook safely. recordWaitingOrder writes one
//   line, once. dropWaitingOrder crosses a line out. markWaitingFailed notes "the payment did not go through". activeWaiting hides
//   old lines. classifyOrderStatus reads the shop's answer. shouldClearBasket decides if the basket can be emptied. buildOrderRows
//   merges both notebooks into the list the page draws. agoWords says "5 min ago".
// =============================================================================

import { toCheckoutItems } from './cart.js';

// The notebook of orders whose payment has started but is not yet confirmed.
export const WAITING_KEY = 'rahisisha-waiting-orders';
// Never more than this many waiting lines on one phone (a shopper does not start ten payments at once).
export const MAX_WAITING = 10;
// A waiting line older than this is stale: the shop has released the held items. Real life: a held parcel is put back on the shelf.
export const WAITING_MINUTES = 120;
// The signal other parts of the same page use to hear that the notebook changed (the storage event only reaches OTHER tabs).
export const WAITING_CHANGED_EVENT = 'rahisisha:waiting-orders-changed';

// announceWaitingChanged(): tell this tab the notebook changed. Never throws (a server render has no window).
export function announceWaitingChanged() {
  try {
    window.dispatchEvent(new Event(WAITING_CHANGED_EVENT));
  } catch {
    // no window: nothing to tell
  }
}

// cut(value, max): a safe short text (anything that is not text becomes '').
const cut = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

// basketKeyOf(items) -> a text that is the same for the same basket.
// What: how the till sees the basket (product, size, quantity). Two baskets with the same key hold the same things.
// Why: so we can tell later "is the basket still what was paid for?". CheckoutFlow uses the same function.
// Example: basketKeyOf([{ productId:'p1', quantity:2, priceCents:8000 }]) -> '[{"productId":"p1","quantity":2}]'.
export function basketKeyOf(items) {
  return JSON.stringify(toCheckoutItems(Array.isArray(items) ? items : []));
}

// parseWaiting(raw) -> a clean list. Anything odd (broken text, not a list, lines missing an id or a shop) is dropped.
// Example: parseWaiting('{{') -> []. A line keeps: orderId, slug, shopName, totalCents, itemCount, createdAt, basketKey, state.
export function parseWaiting(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e.orderId === 'string' && e.orderId && typeof e.slug === 'string' && e.slug
        && Number.isInteger(e.totalCents) && e.totalCents >= 0)
      .map((e) => ({
        orderId: e.orderId.slice(0, 64),
        slug: e.slug.slice(0, 80),
        shopName: cut(e.shopName, 80),
        totalCents: e.totalCents,
        itemCount: Number.isInteger(e.itemCount) && e.itemCount > 0 ? e.itemCount : 0,
        // (Week 30 Day 4) the item names, e.g. 'ankara top × 1', kept so the card can say what was bought. Older lines have none.
        itemsText: cut(e.itemsText, 160),
        createdAt: typeof e.createdAt === 'string' && !Number.isNaN(Date.parse(e.createdAt)) ? e.createdAt : new Date(0).toISOString(),
        basketKey: cut(e.basketKey, 4000),
        state: e.state === 'failed' ? 'failed' : 'waiting',
      }))
      .slice(0, MAX_WAITING);
  } catch {
    return [];
  }
}

// loadWaitingOrders(store) -> lines, newest first. A missing or blocked store gives [].
export function loadWaitingOrders(store) {
  if (!store) return [];
  try {
    return parseWaiting(store.getItem(WAITING_KEY)).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

// writeWaiting(store, entries) -> true when written. Never throws (full or blocked storage just loses this convenience).
function writeWaiting(store, entries) {
  try {
    store.setItem(WAITING_KEY, JSON.stringify(entries.slice(0, MAX_WAITING)));
    return true;
  } catch {
    return false;
  }
}

// recordWaitingOrder(store, order, now) -> the list after recording.
// What: writes one waiting line. SAFE TO REPEAT: an order id already in the list is left alone.
//   order = { orderId, slug, shopName, totalCents, itemCount, basketKey }. now = a Date (so a test can fix the time).
// Example: record o1 twice -> one line. A line with no order id is ignored.
export function recordWaitingOrder(store, order, now = new Date()) {
  if (!store || !order) return [];
  const existing = loadWaitingOrders(store);
  const [line] = parseWaiting(JSON.stringify([{ ...order, createdAt: now.toISOString(), state: 'waiting' }]));
  if (!line) return existing;
  if (existing.some((e) => e.orderId === line.orderId)) return existing;
  const next = [line, ...existing].slice(0, MAX_WAITING);
  writeWaiting(store, next);
  return next;
}

// dropWaitingOrder(store, orderId) -> the list after crossing that order out. An unknown id changes nothing.
export function dropWaitingOrder(store, orderId) {
  if (!store) return [];
  const existing = loadWaitingOrders(store);
  const next = existing.filter((e) => e.orderId !== orderId);
  if (next.length !== existing.length) writeWaiting(store, next);
  return next;
}

// markWaitingFailed(store, orderId) -> the list after noting "the payment did not go through" (the shopper may try again).
export function markWaitingFailed(store, orderId) {
  if (!store) return [];
  const next = loadWaitingOrders(store).map((e) => (e.orderId === orderId ? { ...e, state: 'failed' } : e));
  writeWaiting(store, next);
  return next;
}

// activeWaiting(entries, now, minutes) -> only the lines younger than `minutes` (default 120).
// Why: the shop releases held items after a while; an older line is a dead order and would only confuse.
export function activeWaiting(entries = [], now = new Date(), minutes = WAITING_MINUTES) {
  const since = now.getTime() - minutes * 60 * 1000;
  return entries.filter((e) => Date.parse(e.createdAt) >= since);
}

// classifyOrderStatus(answer) -> 'paid' | 'failed' | 'closed' | 'waiting'
// What: reads the server's order-status answer ({ orderStatus, payment: { status } }). The same rule the payment screen uses:
//   paid when the payment says paid, or the order is paid / packed / sent / delivered. 'closed' when the order is cancelled.
//   'failed' when the payment failed (the shopper may try again). Anything else, including a missing answer, is 'waiting'.
// Example: { orderStatus:'created', payment:{ status:'pending' } } -> 'waiting'; { orderStatus:'cancelled' } -> 'closed'.
export function classifyOrderStatus(answer) {
  const orderStatus = answer && typeof answer.orderStatus === 'string' ? answer.orderStatus : '';
  const paymentStatus = answer && answer.payment && typeof answer.payment.status === 'string' ? answer.payment.status : '';
  if (paymentStatus === 'paid' || ['paid', 'packed', 'sent', 'delivered'].includes(orderStatus)) return 'paid';
  if (orderStatus === 'cancelled') return 'closed';
  if (paymentStatus === 'failed') return 'failed';
  return 'waiting';
}

// shouldClearBasket(paidKey, currentKey) -> true only when the basket is STILL exactly what was paid for.
// Why: if the shopper added another dress after starting to pay, emptying the basket would lose it. When in doubt, keep it.
// Example: ('[{"p":1}]', '[{"p":1}]') -> true; ('[{"p":1}]', '[{"p":1},{"p":2}]') -> false; ('', '[]') -> false.
export function shouldClearBasket(paidKey, currentKey) {
  const a = typeof paidKey === 'string' ? paidKey : '';
  const b = typeof currentKey === 'string' ? currentKey : '';
  return a !== '' && a !== '[]' && a === b;
}

// buildOrderRows(waiting, paid, now) -> rows for the page, newest first.
// What: merges the waiting lines and the paid receipt lines. A row = { orderId, slug, shopName, totalCents, itemCount,
//   state: 'waiting' | 'failed' | 'paid', receipt, whenIso, needsDelivery }.
//   If an order is in both lists the PAID line wins (one row per order).
// Example: waiting [o1], paid [o1, o2] -> rows for o1 (paid) and o2 (paid); no duplicate.
export function buildOrderRows(waiting = [], paid = []) {
  const paidIds = new Set(paid.map((p) => p.orderId));
  const paidRows = paid.map((p) => ({
    orderId: p.orderId,
    slug: p.slug,
    shopName: p.shopName,
    totalCents: p.totalCents,
    itemCount: p.itemCount,
    // (Week 30 Day 4) item names for the card and the search ('' for orders saved before names were kept)
    itemsText: p.itemsText || '',
    state: 'paid',
    receipt: p.receipt || '',
    whenIso: p.paidAt,
    needsDelivery: p.deliverySaved !== true,
    // (Shop profile) the shop's contacts for this paid order, when it shared them
    ...(p.contacts ? { contacts: p.contacts } : {}),
  }));
  const waitingRows = waiting
    .filter((w) => !paidIds.has(w.orderId))
    .map((w) => ({
      orderId: w.orderId,
      slug: w.slug,
      shopName: w.shopName,
      totalCents: w.totalCents,
      itemCount: w.itemCount,
      itemsText: w.itemsText || '',
      state: w.state === 'failed' ? 'failed' : 'waiting',
      receipt: '',
      whenIso: w.createdAt,
      needsDelivery: false,
    }));
  return [...waitingRows, ...paidRows].sort((a, b) => Date.parse(b.whenIso) - Date.parse(a.whenIso));
}

// agoWords(iso, now) -> 'just now' | '5 min ago' | '2 hours ago' | '3 days ago'
// What: a short "how long ago", easier than a clock time for an order started a few minutes ago.
// Example: 90 seconds ago -> '1 min ago'; 3 hours ago -> '3 hours ago'; a time in the future or not a date -> 'just now'.
export function agoWords(iso, now = new Date()) {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return 'just now';
  const minutes = Math.floor((now.getTime() - then) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

// (Single-shop flow) THE SHOP'S OWN ORDERS PAGE: rules.
// rowsForShop(rows, slug) -> only the rows that belong to this shop.
// Example: rows from shops "aminas" and "brio", slug "aminas" -> only Aminas's rows.
export function rowsForShop(rows = [], slug = '') {
  return rows.filter((r) => r && r.slug === slug);
}

// defaultShopTab(basketCount, orderCount) -> 'baskets' | 'orders'
// Opens on what needs attention: an unpaid basket first; otherwise the orders.
// Example: (2, 5) -> 'baskets'; (0, 5) -> 'orders'; (0, 0) -> 'orders'.
export function defaultShopTab(basketCount, orderCount) {
  return basketCount > 0 ? 'baskets' : 'orders';
}

// shopTabLabel('Baskets', 2) -> 'Baskets (2)'; a zero count shows only the word.
export function shopTabLabel(word, count) {
  return count > 0 ? `${word} (${count})` : word;
}
