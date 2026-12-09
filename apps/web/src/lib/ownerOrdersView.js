// =============================================================================
// FILE: apps/web/src/lib/ownerOrdersView.js   (Week 30 Day 4, owner orders screen)
// ALSO RELATED (Week 31 Day 4): waitingPaymentLine now links to /payments?view=waiting (apps/web/src/components/owner/payments/WaitingList.js) because Mark as paid moved to Payments.
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/ownerOrdersView.md   its guide
//   apps/web/tests/ownerOrdersView.test.mjs   tests every rule below with plain node --test
//   apps/web/src/lib/ownerMessages.js   its sibling: the WhatsApp message steps (this file uses its cardNote)
//   apps/web/src/lib/deliveryMessage.js   shortOrderRef (the short order number, like A41F)
//   apps/web/src/lib/format.js   formatKes and formatNairobiTime for the card
//   apps/web/src/hooks/useOwnerOrdersList.js   turns the filter, search and sort chosen here into API calls
//   apps/web/src/components/owner/orders/OrdersOverviewCards.js   draws overviewCards()
//   apps/web/src/components/owner/orders/OrdersFilterBar.js   draws the chips (OWNER_CHIPS) and the sort switch
//   apps/web/src/components/owner/orders/OrderListCard.js   draws cardView()
//   apps/api/src/utils/orderOwnerRules.js   the API rules these query words must match (status, view, q, sort, paidOnly)
//
// WHY THIS FILE EXISTS: the owner Orders screen has chips, cards, a search box and a sort switch. What each one MEANS (which API question it asks, which number it shows, how a card looks) is decided here, once, in plain functions with no React.
// WHY IMPORTANT: if a chip asked the wrong question the owner would see the wrong orders, and if a card's number disagreed with its list the owner would stop trusting the screen.
// DANGER: 1. The words status / view / q / sort / paidOnly must stay exactly what the API accepts (apps/api/src/utils/orderOwnerRules.js). A typo makes the API answer 400. 2. Money arrives as cents; this file never changes it. 3. Never put React or fetch in here; keeping it pure is what makes it testable.
// WHAT IT SOLVES: Real life: Amina taps "Need fee message". This file says: ask the API for view=needs_fee_message, leave out unpaid orders, and highlight no chip.
// SYSTEM DESIGN: web lib layer, pure functions. Component -> this file -> plain answer. Flow: Owner taps card -> OwnerOrdersScreen -> listParams() -> toQueryString() -> api.listOrders -> API list. Depends on nothing but format helpers. Many components depend on it, so a changed return shape changes them and the tests.
// SYSTEM DESIGN PRINCIPLE: functional core and imperative shell (decisions here; React and network elsewhere), single source of truth (one table of filters), DRY (chips and cards share OWNER_FILTERS).
// RULES: 1. Every filter has a key, a label and the API words it sends. 2. The list never includes unpaid orders (paidOnly is always sent). 3. Newest first is the default, so "newest" sends nothing. 4. A card shows a New tag only when the API row has no opened_at and the order is a real order.
// HOW TO USE: const params = listParams({ filter: 'new', search: 'wanj', sort: 'oldest' }); const qs = toQueryString({ ...params, limit: 20 }); await api.listOrders(qs).  const card = cardView(row); const cards = overviewCards(overview).
// REUSE IN FUTURE PROJECTS: a salon booking app (chips = Pending, Confirmed, Done; cards = unread bookings, reminders to send), a school fee tracker (chips = Paid, Partly paid, Overdue). Copy the file, rename OWNER_FILTERS and the statuses, keep listParams / toQueryString / cardView. First test to run: the listParams tests.
// WHEN SOMETHING GOES WRONG: a chip shows the wrong orders -> look at its row in OWNER_FILTERS. The API answers 400 -> a param name or value here does not match the API rules. A card number and the list disagree -> the cards read the overview endpoint and the list reads the list endpoint; both must use the same API definitions (New, needs fee message).
//
// WHY IT IS USED
//   Pure rules for the Orders screen text and links. It is called whenever the owner opens the screen or the request this file serves; without it the owner would see nothing or the old behaviour.
//
// PRACTICAL EXAMPLE
//   Real life: the waiting line sends Amina to Payments to confirm.
//
// DECISIONS
//   Kept as one small file with one job (separation of concerns) and shared helpers instead of copied logic (DRY); changed additively in Week 31 Day 4.
//
// WHERE USED
//   See RELATED FILES at the top of this file; the app wires it in through its normal import or route.
//
// TRADEOFFS
//   Gain: one place to change and one place to test. Cost: a reader must follow one import to see the whole picture. Change this only when the behaviour itself changes.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  OWNER_FILTERS / OWNER_CHIPS   the menu of questions the owner can ask: All, New, Need fee message, Paid, Packed, Sent, Delivered, Cancelled.
//   PIECE 2  listParams / toQueryString     turn "New + search wanj + oldest first" into the words the API understands.
//   PIECE 3  filterCount / overviewCards   the numbers on the chips and the four cards, read from the overview answer.
//   PIECE 4  statusTag / cardView           how one order looks as a card: name, amount, time, status tag, New tag, message note.

import { shortOrderRef } from './deliveryMessage.js';
import { cardNote } from './ownerMessages.js';
import { formatKes, formatNairobiTime } from './format.js';

// PIECE 1 ---------------------------------------------------------------------
// Every question the owner can ask. key = our name, label = what the owner reads, query = the words the API understands.
// "needs_fee" has no chip: it is reached from its overview card only.
// Real life: the labelled drawers of the order cabinet.
export const OWNER_FILTERS = {
  all: { label: 'All', query: {} },
  new: { label: 'New', query: { view: 'new' } },
  needs_fee: { label: 'Need fee message', query: { view: 'needs_fee_message' } },
  // (Week 31 Day 3, How customers buy) orders waiting for the owner to see the money and press Mark as paid. unpaid: true = do NOT send paidOnly (these orders are not paid yet).
  waiting: { label: 'Waiting for payment', query: { view: 'waiting' }, unpaid: true },
  paid: { label: 'Paid', query: { status: 'paid' } },
  packed: { label: 'Packed', query: { status: 'packed' } },
  sent: { label: 'Sent', query: { status: 'sent' } },
  delivered: { label: 'Delivered', query: { status: 'delivered' } },
  cancelled: { label: 'Cancelled', query: { status: 'cancelled' } },
};

// The chips, in the order the owner sees them (needs_fee is a card only).
export const OWNER_CHIPS = ['all', 'new', 'waiting', 'paid', 'packed', 'sent', 'delivered', 'cancelled'];

// The filter used when none is chosen, and the default sort.
export const DEFAULT_FILTER = 'all';
export const DEFAULT_SORT = 'newest';

// filterFromAddress(word) -> a filter key from the address (?filter=waiting). Only words in OWNER_CHIPS count; anything else is All.
// Real life: a bookmark with ?filter=banana opens All instead of an error.
export function filterFromAddress(word) {
  return typeof word === 'string' && OWNER_CHIPS.includes(word) ? word : DEFAULT_FILTER;
}

// PIECE 2 ---------------------------------------------------------------------
// listParams({ filter, search, sort }) -> the options object for the API.
// - paidOnly is ALWAYS sent: an order nobody paid for is not the owner's business yet.
// - an unknown filter key falls back to "all" (never crash the screen on a bad link).
// - newest is the API default, so only "oldest" is sent.
// - blank search sends nothing.
export function listParams({ filter = DEFAULT_FILTER, search = '', sort = DEFAULT_SORT } = {}) {
  const chosen = OWNER_FILTERS[filter] || OWNER_FILTERS[DEFAULT_FILTER];
  // (Week 31 Day 3) the waiting view is about UNPAID orders, so it is the one case that must not send paidOnly.
  const params = chosen.unpaid ? { ...chosen.query } : { paidOnly: '1', ...chosen.query };
  const text = typeof search === 'string' ? search.trim() : '';
  if (text) params.q = text.slice(0, 60);
  if (sort === 'oldest') params.sort = 'oldest';
  return params;
}

// toQueryString({ a: 1, b: 'x y' }) -> '?a=1&b=x%20y'. Empty, null and undefined values are left out. No options gives ''.
// Real life: writing the address on the envelope, leaving out the blank lines.
export function toQueryString(params = {}) {
  const parts = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

// PIECE 3 ---------------------------------------------------------------------
// The overview answer from the API looks like:
//   { counts:{all,paid,packed,sent,delivered,cancelled}, newCount, needsFeeMessage, today:{orders,totalCents} }
// filterCount(key, overview) -> the number on that chip, or null when we do not know yet (before the first answer).
export function filterCount(key, overview) {
  if (!overview || typeof overview !== 'object' || !overview.counts) return null;
  if (key === 'new') return Number.isInteger(overview.newCount) ? overview.newCount : null;
  // (Week 31 Day 3) the API overview now has waiting: { count, totalCents }.
  if (key === 'waiting') return overview.waiting && Number.isInteger(overview.waiting.count) ? overview.waiting.count : null;
  if (key === 'needs_fee') return Number.isInteger(overview.needsFeeMessage) ? overview.needsFeeMessage : null;
  const n = overview.counts[key];
  return Number.isInteger(n) ? n : null;
}

// overviewCards(overview) -> the four cards, ready to draw.
// kind 'filter'  = tapping the card shows that list (key = the filter it opens).
// kind 'split'   = one card with two tappable numbers (packed and sent).
// kind 'info'    = just a number (today).
// Before the first answer every number is null and the component draws a dash.
export function overviewCards(overview) {
  const has = overview && typeof overview === 'object' && overview.counts;
  const today = has && overview.today ? overview.today : null;
  return [
    { id: 'new', kind: 'filter', filter: 'new', label: 'New orders', value: filterCount('new', overview), hint: 'not opened yet' },
    { id: 'fee', kind: 'filter', filter: 'needs_fee', label: 'Need fee message', value: filterCount('needs_fee', overview), hint: 'paid, not messaged' },
    {
      id: 'moving',
      kind: 'split',
      label: 'To pack / on the way',
      parts: [
        { filter: 'packed', label: 'packed', value: filterCount('packed', overview) },
        { filter: 'sent', label: 'sent', value: filterCount('sent', overview) },
      ],
    },
    {
      id: 'today',
      kind: 'info',
      label: 'Today',
      value: today ? formatKes(today.totalCents) : null,
      hint: today ? `${today.orders} ${today.orders === 1 ? 'order' : 'orders'} paid` : '',
    },
    // (Week 31 Day 3) Last, so the four original cards keep their places. Waiting for payment: how many, and the money waiting on you.
    { id: 'waiting', kind: 'filter', filter: 'waiting', label: 'Waiting for payment', value: filterCount('waiting', overview), hint: waitingHint(overview) },
  ];
}

// waitingHint(overview) -> 'KES 4,500 to confirm' (or 'to confirm' before the first answer).
// Real life: the line under the number on the Waiting for payment tile.
export function waitingHint(overview) {
  const w = overview && typeof overview === 'object' ? overview.waiting : null;
  return w && Number.isInteger(w.totalCents) && w.totalCents > 0 ? `${formatKes(w.totalCents)} to confirm` : 'to confirm';
}

// waitingPaymentLine(waiting) -> { text, linkText, href } for Overview, or null when nothing waits.
// Real life: "3 orders are waiting for payment (KES 4,500). Check your M-Pesa." with a link to the Waiting tab.
export function waitingPaymentLine(waiting) {
  const w = waiting && typeof waiting === 'object' ? waiting : null;
  if (!w || !Number.isInteger(w.count) || w.count <= 0) return null;
  const money = Number.isInteger(w.totalCents) && w.totalCents > 0 ? ` (${formatKes(w.totalCents)})` : '';
  return { text: `${w.count} ${w.count === 1 ? 'order is' : 'orders are'} waiting for payment${money}. Check your M-Pesa.`, linkText: 'See them', href: '/payments?view=waiting' };   // (Week 31 Day 4) confirming money lives on Payments now
}

// PIECE 4 ---------------------------------------------------------------------
// statusTag(status) -> { label, classes } for the small status pill (same colours the old Orders page used).
const TAGS = {
  created: { label: 'Unpaid', classes: 'bg-blue-100 text-blue-700' },
  paid: { label: 'Paid', classes: 'bg-green-100 text-green-700' },
  packed: { label: 'Packed', classes: 'bg-amber-100 text-amber-700' },
  sent: { label: 'Sent', classes: 'bg-purple-100 text-purple-700' },
  delivered: { label: 'Delivered', classes: 'bg-green-200 text-green-800' },
  cancelled: { label: 'Cancelled', classes: 'bg-gray-100 text-gray-600' },
};
// (Week 31 Day 3) the pill for an unpaid order the customer is paying for.
export const WAITING_TAG = { label: 'Waiting for payment', classes: 'bg-amber-100 text-amber-700' };

// confirmedLabel('owner') -> 'Confirmed by you'; 'mpesa' -> 'Confirmed by M-Pesa'; anything else -> '' (old orders carry no label).
// Real life: the small line that tells the owner who vouched for a payment.
export function confirmedLabel(by) {
  if (by === 'owner') return 'Confirmed by you';
  if (by === 'mpesa') return 'Confirmed by M-Pesa';
  return '';
}

export function statusTag(status) {
  return TAGS[status] || { label: String(status || ''), classes: 'bg-gray-100 text-gray-600' };
}

// cardView(row) -> everything one order card needs, from one API list row (snake_case, as GET /v1/orders sends it).
// isNew uses the same rule as the API: not opened yet AND a real order (not unpaid, not cancelled).
export function cardView(row) {
  const o = row || {};
  const status = typeof o.status === 'string' ? o.status : '';
  const isNew = !o.opened_at && status !== 'created' && status !== 'cancelled' && status !== '';
  return {
    id: o.id,
    ref: shortOrderRef(o.id),
    name: o.customer_name || o.customer_phone || 'Customer',
    amount: Number.isInteger(o.total_cents) ? formatKes(o.total_cents) : '',
    when: o.created_at ? formatNairobiTime(o.created_at) : '',
    // (Week 31 Day 3) an unpaid order the customer asked to pay for shows an amber "Waiting for payment" pill instead of the plain blue "Unpaid".
    tag: status === 'created' && o.awaiting_payment_at ? WAITING_TAG : statusTag(status),
    saidPaid: status === 'created' && !!o.customer_said_paid_at,
    confirmedLabel: confirmedLabel(o.paid_confirmed_by),
    isNew,
    note: cardNote({ status, messagesSent: o.messages_sent }),
  };
}
