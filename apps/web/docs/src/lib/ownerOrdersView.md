# **ownerOrdersView.js**

**FILE:** `apps/web/src/lib/ownerOrdersView.js`

## RELATED FILES

- [apps/web/src/lib/ownerOrdersView.js](../../../src/lib/ownerOrdersView.js) : the code itself
- [apps/web/tests/ownerOrdersView.test.mjs](../../../tests/ownerOrdersView.test.mjs) : tests every rule below with plain node --test
- [apps/web/src/lib/ownerMessages.js](../../../src/lib/ownerMessages.js) : its sibling: the WhatsApp message steps (this file uses its cardNote)
- [apps/web/src/lib/deliveryMessage.js](../../../src/lib/deliveryMessage.js) : shortOrderRef (the short order number, like A41F)
- [apps/web/src/lib/format.js](../../../src/lib/format.js) : formatKes and formatNairobiTime for the card
- [apps/web/src/hooks/useOwnerOrdersList.js](../../../src/hooks/useOwnerOrdersList.js) : turns the filter, search and sort chosen here into API calls
- [apps/web/src/components/owner/orders/OrdersOverviewCards.js](../../../src/components/owner/orders/OrdersOverviewCards.js) : draws overviewCards()
- [apps/web/src/components/owner/orders/OrdersFilterBar.js](../../../src/components/owner/orders/OrdersFilterBar.js) : draws the chips (OWNER_CHIPS) and the sort switch
- [apps/web/src/components/owner/orders/OrderListCard.js](../../../src/components/owner/orders/OrderListCard.js) : draws cardView()
- [apps/api/src/utils/orderOwnerRules.js](../../../../api/src/utils/orderOwnerRules.js) : the API rules these query words must match (status, view, q, sort, paidOnly)

## WHY THIS FILE EXISTS

the owner Orders screen has chips, cards, a search box and a sort switch. What each one MEANS (which API question it asks, which number it shows, how a card looks) is decided here, once, in plain functions with no React.

## WHY IMPORTANT

if a chip asked the wrong question the owner would see the wrong orders, and if a card's number disagreed with its list the owner would stop trusting the screen.

## DANGER

- The words status / view / q / sort / paidOnly must stay exactly what the API accepts (apps/api/src/utils/orderOwnerRules.js). A typo makes the API answer 400.
- Money arrives as cents; this file never changes it.
- Never put React or fetch in here; keeping it pure is what makes it testable.

## WHAT IT SOLVES

Real life: Amina taps "Need fee message". This file says: ask the API for view=needs_fee_message, leave out unpaid orders, and highlight no chip.

## SYSTEM DESIGN PRINCIPLE

functional core and imperative shell (decisions here; React and network elsewhere), single source of truth (one table of filters), DRY (chips and cards share OWNER_FILTERS).

## SYSTEM DESIGN

web lib layer, pure functions. Component -> this file -> plain answer. Flow: Owner taps card -> OwnerOrdersScreen -> listParams() -> toQueryString() -> api.listOrders -> API list. Depends on nothing but format helpers. Many components depend on it, so a changed return shape changes them and the tests.

## RULES

- Every filter has a key, a label and the API words it sends.
- The list never includes unpaid orders (paidOnly is always sent).
- Newest first is the default, so "newest" sends nothing.
- A card shows a New tag only when the API row has no opened_at and the order is a real order.

## HOW TO USE

const params = listParams({ filter: 'new', search: 'wanj', sort: 'oldest' }); const qs = toQueryString({ ...params, limit: 20 }); await api.listOrders(qs).  const card = cardView(row); const cards = overviewCards(overview).

## REUSE IN FUTURE PROJECTS

a salon booking app (chips = Pending, Confirmed, Done; cards = unread bookings, reminders to send), a school fee tracker (chips = Paid, Partly paid, Overdue). Copy the file, rename OWNER_FILTERS and the statuses, keep listParams / toQueryString / cardView. First test to run: the listParams tests.

## WHEN SOMETHING GOES WRONG

a chip shows the wrong orders -> look at its row in OWNER_FILTERS. The API answers 400 -> a param name or value here does not match the API rules. A card number and the list disagree -> the cards read the overview endpoint and the list reads the list endpoint; both must use the same API definitions (New, needs fee message).

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  OWNER_FILTERS / OWNER_CHIPS   the menu of questions the owner can ask: All, New, Need fee message, Paid, Packed, Sent, Delivered, Cancelled.
- PIECE 2  listParams / toQueryString     turn "New + search wanj + oldest first" into the words the API understands.
- PIECE 3  filterCount / overviewCards   the numbers on the chips and the four cards, read from the overview answer.
- PIECE 4  statusTag / cardView           how one order looks as a card: name, amount, time, status tag, New tag, message note.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
import { shortOrderRef } from './deliveryMessage.js';
import { cardNote } from './ownerMessages.js';
import { formatKes, formatNairobiTime } from './format.js';
```

```js
export const OWNER_FILTERS = {
  all: { label: 'All', query: {} },
  new: { label: 'New', query: { view: 'new' } },
  needs_fee: { label: 'Need fee message', query: { view: 'needs_fee_message' } },
  paid: { label: 'Paid', query: { status: 'paid' } },
  packed: { label: 'Packed', query: { status: 'packed' } },
  sent: { label: 'Sent', query: { status: 'sent' } },
  delivered: { label: 'Delivered', query: { status: 'delivered' } },
  cancelled: { label: 'Cancelled', query: { status: 'cancelled' } },
};
```
**What it does, in plain words:** PIECE 1 --------------------------------------------------------------------- Every question the owner can ask. key = our name, label = what the owner reads, query = the words the API understands. "needs_fee" has no chip: it is reached from its overview card only. Real life: the labelled drawers of the order cabinet.

```js
export const OWNER_CHIPS = ['all', 'new', 'paid', 'packed', 'sent', 'delivered', 'cancelled'];
```
**What it does, in plain words:** The chips, in the order the owner sees them (needs_fee is a card only).

```js
export const DEFAULT_FILTER = 'all';
export const DEFAULT_SORT = 'newest';
```
**What it does, in plain words:** The filter used when none is chosen, and the default sort.

```js
export function listParams({ filter = DEFAULT_FILTER, search = '', sort = DEFAULT_SORT } = {}) {
  const chosen = OWNER_FILTERS[filter] || OWNER_FILTERS[DEFAULT_FILTER];
  const params = { paidOnly: '1', ...chosen.query };
  const text = typeof search === 'string' ? search.trim() : '';
  if (text) params.q = text.slice(0, 60);
  if (sort === 'oldest') params.sort = 'oldest';
  return params;
}
```
**What it does, in plain words:** PIECE 2 --------------------------------------------------------------------- listParams({ filter, search, sort }) -> the options object for the API. - paidOnly is ALWAYS sent: an order nobody paid for is not the owner's business yet. - an unknown filter key falls back to "all" (never crash the screen on a bad link). - newest is the API default, so only "oldest" is sent. - blank search sends nothing.

```js
export function toQueryString(params = {}) {
  const parts = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}
```
**What it does, in plain words:** toQueryString({ a: 1, b: 'x y' }) -> '?a=1&b=x%20y'. Empty, null and undefined values are left out. No options gives ''. Real life: writing the address on the envelope, leaving out the blank lines.

```js
export function filterCount(key, overview) {
  if (!overview || typeof overview !== 'object' || !overview.counts) return null;
  if (key === 'new') return Number.isInteger(overview.newCount) ? overview.newCount : null;
  if (key === 'needs_fee') return Number.isInteger(overview.needsFeeMessage) ? overview.needsFeeMessage : null;
  const n = overview.counts[key];
  return Number.isInteger(n) ? n : null;
}
```
**What it does, in plain words:** PIECE 3 --------------------------------------------------------------------- The overview answer from the API looks like: { counts:{all,paid,packed,sent,delivered,cancelled}, newCount, needsFeeMessage, today:{orders,totalCents} } filterCount(key, overview) -> the number on that chip, or null when we do not know yet (before the first answer).

```js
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
  ];
}
```
**What it does, in plain words:** overviewCards(overview) -> the four cards, ready to draw. kind 'filter'  = tapping the card shows that list (key = the filter it opens). kind 'split'   = one card with two tappable numbers (packed and sent). kind 'info'    = just a number (today). Before the first answer every number is null and the component draws a dash.

```js
const TAGS = {
  created: { label: 'Unpaid', classes: 'bg-blue-100 text-blue-700' },
  paid: { label: 'Paid', classes: 'bg-green-100 text-green-700' },
  packed: { label: 'Packed', classes: 'bg-amber-100 text-amber-700' },
  sent: { label: 'Sent', classes: 'bg-purple-100 text-purple-700' },
  delivered: { label: 'Delivered', classes: 'bg-green-200 text-green-800' },
  cancelled: { label: 'Cancelled', classes: 'bg-gray-100 text-gray-600' },
};
export function statusTag(status) {
  return TAGS[status] || { label: String(status || ''), classes: 'bg-gray-100 text-gray-600' };
}
```
**What it does, in plain words:** PIECE 4 --------------------------------------------------------------------- statusTag(status) -> { label, classes } for the small status pill (same colours the old Orders page used).

```js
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
    tag: statusTag(status),
    isNew,
    note: cardNote({ status, messagesSent: o.messages_sent }),
  };
}
```
**What it does, in plain words:** cardView(row) -> everything one order card needs, from one API list row (snake_case, as GET /v1/orders sends it). isNew uses the same rule as the API: not opened yet AND a real order (not unpaid, not cancelled).

## If you only read this part

- **What it is:** the owner Orders screen has chips, cards, a search box and a sort switch. What each one MEANS (which API question it asks, which number it shows, how a card looks) is decided here, once, in plain functions with no React.
- **Real life:** Real life: Amina taps "Need fee message". This file says: ask the API for view=needs_fee_message, leave out unpaid orders, and highlight no chip.
- **Use it like this:** const params = listParams({ filter: 'new', search: 'wanj', sort: 'oldest' }); const qs = toQueryString({ ...params, limit: 20 }); await api.listOrders(qs).  const card = cardView(row); const cards = overviewCards(overview).
- **If it breaks:** a chip shows the wrong orders -> look at its row in OWNER_FILTERS. The API answers 400 -> a param name or value here does not match the API rules. A card number and the list disagree -> the cards read the overview endpoint and the list reads the list endpoint; both must use the same API definitions (New, needs fee message).

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*

## Week 31 Day 3 additions (How customers buy)

Added the `waiting` filter ({ view: 'waiting' }, `unpaid: true`), so `listParams` leaves out `paidOnly` for it only; `waiting` chip after New; `filterCount('waiting')` from `overview.waiting.count`; a fifth overview card (placed LAST so the original four keep their places) with `waitingHint`; `WAITING_TAG` amber pill and `saidPaid` / `confirmedLabel` fields on `cardView`; `confirmedLabel(by)`; `filterFromAddress(word)` for `/orders?filter=waiting`; `waitingPaymentLine(waiting)` for the Overview line. Tests: tests/buyingView.test.mjs (16, 17). Two old exact-list expectations in tests/ownerOrdersView.test.mjs were widened to include `waiting`.

## Week 31 Day 4 update

waitingPaymentLine now links to /payments?view=waiting.
