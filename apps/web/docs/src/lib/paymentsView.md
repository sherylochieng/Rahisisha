# paymentsView.js

**FILE: apps/web/src/lib/paymentsView.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/paymentsView.js](../../../src/lib/paymentsView.js) : the code itself.
- [apps/web/docs/src/lib/paymentsView.md](paymentsView.md) : its own guide
- [apps/web/src/components/owner/payments/PaymentsTabs.js](../../../src/components/owner/payments/PaymentsTabs.js) : draws the two tabs and the method chips from the lists below
- [apps/web/src/components/owner/payments/PaidOrdersList.js](../../../src/components/owner/payments/PaidOrdersList.js) : draws the totals and the rows
- [apps/web/src/app/(authed)/payments/page.js](../../../src/app/%28authed%29/payments/page.js) : reads the address, asks the API, hands the answer to the components
- [apps/web/src/lib/format.js](../../../src/lib/format.js) : formatKes and formatNairobiTime
- [apps/api/src/controllers/paymentsList.controller.js](../../../../api/src/controllers/paymentsList.controller.js) : GET /v1/payments, the other end
- [apps/api/src/services/manualPaymentParams.js](../../../../api/src/services/manualPaymentParams.js) : parsePaymentsFilter: the method words (all, stk, till, paybill, send) this file must match
- [apps/web/tests/buyingView.test.mjs](../../../tests/buyingView.test.mjs) : tests every function here

## WHY THIS FILE EXISTS

The Payments page now answers "which orders did customers pay for, and how?" with a method filter (M-Pesa prompt, Till, Paybill, Number) and a label saying who confirmed each one ("Confirmed by M-Pesa" or "Confirmed by you"). The decisions (which words, which address, what a row says) are pure logic and live here.

## WHY IMPORTANT

It is the owner's money record. A wrong label tells her a payment was confirmed by M-Pesa when it was only her word, or the filter shows nothing because a word does not match the API.

## DANGER

The method words must match the API exactly (all, stk, till, paybill, send). A typo makes the API answer 400. Never add money up here: totals come from the API. Old orders have no method; the API reads them as stk / mpesa, so this file never invents a label for them.

## WHAT IT SOLVES

Zawadi taps "Till": the address becomes /payments?method=till, the page asks GET /v1/payments?method=till, and each row says "Till · Confirmed by you · QWE12ABCD3".

## SYSTEM DESIGN PRINCIPLE

Functional core / imperative shell, single source of truth (one list of methods), never trust the address bar (every value is checked).

## SYSTEM DESIGN

Architecture: functional core; the page and components are thin shells. Layer: lib.
  Flow: Owner phone -> /payments?method=till -> [parsePaymentsSearch] -> page.js -> serverGetPage(/payments + paymentsQuery) -> API -> Postgres, then rowView per row.
  In: the address search params and API rows. Out: plain objects and strings. Must never: fetch, touch React, add money, throw.
  Dependants: page.js, PaymentsTabs.js, PaidOrdersList.js. Scale: the API pages with a cursor (50 rows); this file never holds more than one page.

## RULES

1. Only the words in METHOD_CHIPS are ever sent as method. Anything else becomes all.
  2. The cursor is sent only if it looks like our bookmarks (letters, digits, _ and -).
  3. The wallet ledger stays reachable at ?view=wallet; everything else shows paid orders.
  4. The confirmed label is "Confirmed by M-Pesa" or "Confirmed by you"; no label if the API did not say.

## WHY IT IS USED

Without it the page would hold the word lists and label rules inline and nothing would be testable.

## PRACTICAL EXAMPLE

parsePaymentsSearch({ method: 'till', cursor: 'abc_1' }) -> { view: 'orders', method: 'till', cursor: 'abc_1' }
  paymentsHref({ method: 'till' }) -> '/payments?method=till'

## DECISIONS

Paid orders is the default tab (the money question), the wallet ledger is one tap away. Wallet left the menu but its data is not lost.

## WHERE USED

payments/page.js, PaymentsTabs.js, PaidOrdersList.js, tests/buyingView.test.mjs.

## TRADEOFFS

Gain: shareable addresses, no client JavaScript. Cost: each chip is a page load (fast, server rendered).

## HOW TO USE

const q = parsePaymentsSearch(await searchParams);
  const res = await serverGetPage('/payments' + paymentsQuery(q));
  const rows = res.data.map(rowView);

## REUSE IN FUTURE PROJECTS

1. School fee tracker: payments by "Cash / Bank / M-Pesa". Rename METHOD_CHIPS and the labels.
  2. Farm marketplace: payouts by "Bank / Mobile money". Same parse / href / row shape.
  Specific to Rahisisha: stk / till / paybill / send. General: filter chips from the address bar.
  Copy checklist: this file and its test, plus a list endpoint with a filter. First test: tests/buyingView.test.mjs.

## WHEN SOMETHING GOES WRONG

Symptom: the API answers 400 on a chip. Cause: a method word here differs from parsePaymentsFilter. Fix: align METHOD_CHIPS.
  Symptom: Older payments loops back to page 1. Cause: the cursor was dropped by paymentsHref. Fix: pass cursor through.

## EXPLAINED PIECE BY PIECE

PIECE 1 constants and chips   PIECE 2 parsePaymentsSearch   PIECE 3 paymentsQuery   PIECE 4 paymentsHref   PIECE 5 rowView   PIECE 6 totalsView

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { formatKes, formatNairobiTime } from './format.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const PAYMENTS_PAGE_HREF = '/payments';
export const PAYMENTS_API_PATH = '/payments';
export const PAYMENTS_PAGE_SIZE = 50;
export const PAYMENTS_TABS = [
  { id: 'orders', label: 'Paid orders' },
  { id: 'wallet', label: 'Wallet' },
];
```

PIECE 1: the page, the API path and the two tabs.

```js
export const METHOD_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'stk', label: 'M-Pesa prompt' },
  { id: 'till', label: 'Till' },
  { id: 'paybill', label: 'Paybill' },
  { id: 'send', label: 'Number' },
];
```

PIECE 1: the method chips, in the order the owner sees them. id = the word the API understands.

```js
const CURSOR_PATTERN = /^[A-Za-z0-9_-]{1,300}$/;
const METHOD_WORDS = Object.fromEntries(METHOD_CHIPS.map((c) => [c.id, c.label]));
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function parsePaymentsSearch(sp) {
  const s = sp && typeof sp === 'object' ? sp : {};
  const first = (v) => (Array.isArray(v) ? v[0] : v);
  const view = first(s.view) === 'wallet' ? 'wallet' : 'orders';
  const m = first(s.method);
  const method = typeof m === 'string' && METHOD_WORDS[m] ? m : 'all';
  const c = first(s.cursor);
  const cursor = typeof c === 'string' && CURSOR_PATTERN.test(c) ? c : null;
  return { view, method, cursor };
}
```

PIECE 2: parsePaymentsSearch(searchParams) -> { view, method, cursor }. Never trusts the address bar. Real life: someone types ?method=banana; they get All, not an error page.

```js
export function paymentsQuery({ method = 'all', cursor = null } = {}) {
  let q = `?limit=${PAYMENTS_PAGE_SIZE}`;
  if (method !== 'all' && METHOD_WORDS[method]) q += `&method=${encodeURIComponent(method)}`;
  if (cursor && CURSOR_PATTERN.test(cursor)) q += `&cursor=${encodeURIComponent(cursor)}`;
  return q;
}
```

PIECE 3: paymentsQuery({ method, cursor }) -> '?limit=50&method=till&cursor=...'. method=all sends nothing.

```js
export function paymentsHref({ view = 'orders', method = 'all', cursor = null } = {}) {
  const parts = [];
  if (view === 'wallet') parts.push('view=wallet');
  if (view !== 'wallet' && method !== 'all' && METHOD_WORDS[method]) parts.push(`method=${encodeURIComponent(method)}`);
  if (cursor) parts.push(`cursor=${encodeURIComponent(cursor)}`);
  return parts.length ? `${PAYMENTS_PAGE_HREF}?${parts.join('&')}` : PAYMENTS_PAGE_HREF;
}
```

PIECE 4: paymentsHref({ view, method, cursor }) -> the address for a tab, a chip or "Older payments". The default view and method are left out.

```js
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
```

PIECE 5: rowView(row) -> everything one paid-order line needs, from one API row (camelCase, as GET /v1/payments sends it).

```js
export function totalsView(totals) {
  const t = totals && typeof totals === 'object' ? totals : {};
  const count = Number.isInteger(t.count) ? t.count : 0;
  const amount = Number.isInteger(t.totalCents) ? formatKes(t.totalCents) : formatKes(0);
  return { count, amount, text: `${count} ${count === 1 ? 'order' : 'orders'} paid` };
}
```

PIECE 6: totalsView(totals) -> { count, amount, text } from the API totals { count, totalCents } (never added up here).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the API answers 400 on a chip. Cause: a method word here differs from parsePaymentsFilter. Fix: align METHOD_CHIPS.
  Symptom: Older payments loops back to page 1. Cause: the cursor was dropped by paymentsHref. Fix: pass cursor through.

## If you only read this part

- **Why This File Exists:**   The Payments page now answers "which orders did customers pay for, and how?" with a method filter (M-Pesa prompt, Till, Paybill, Number) and a label saying who confirmed each one ("Confirmed by M-Pesa" or "Confirmed by you"). The decisions (which words, which address, what a row says) are pure logic and live here.
- **What It Solves:**   Zawadi taps "Till": the address becomes /payments?method=till, the page asks GET /v1/payments?method=till, and each row says "Till · Confirmed by you · QWE12ABCD3".
- **How To Use:**   const q = parsePaymentsSearch(await searchParams);   const res = await serverGetPage('/payments' + paymentsQuery(q));   const rows = res.data.map(rowView);

## Week 31 Day 4 update

New pieces: waiting tab first, visibleTabs, parsePaymentsSearch fallback, paymentsHref explicit, payToView, summaryCardsView, waitingRowView, waitingPath. All pure and tested in paymentsSummaryView.test.mjs.

## Week 31 Day 4 fix: receipt link disappearing

New PIECE 10: keepConfirmedRows(rows, done) returns [{ row, saved }]: every row from the API (saved null unless confirmed) plus confirmed rows the API no longer sends, appended in the order they were confirmed. Used by WaitingList so a receipt link survives router.refresh(). Tested in paymentsSummaryView.test.mjs (test 10).

## Week 31 Day 4 update: shared pills and one header

summaryCardsView(summary, view) now takes the current view and sets active on the matching card.

## Week 31 Day 4 update (Reports and Payments search)

Search and day filter helpers, and one shared word list.

**Line by line (new pieces only):**

- `paymentsQuery`/`paymentsHref` accept q, from, to and keep them in every link (Older, Back, chips).
- `parsePaymentsFilters(sp)` : trims and caps the word at PAYMENTS_SEARCH_MAX (60), checks both days with `realDay`, swaps a backwards range.
- `filterSummary(filters, totals)` : "3 orders found, KES 1,000.00 in total" or empty when no filter.
- `waitingSummary(count)` : "2 waiting orders found" / "No waiting orders found."
- `waitingPath(q)` : the waiting list API address with the word encoded.
- `methodLabel(id)` : the owner's word for a way of paying; the Payments report uses it so both screens agree.

**Real life:** Amina searches Wanjiru, taps Older payments, and still sees only Wanjiru.

**When something goes wrong:** A link loses the search -> a new link did not pass q/from/to. Tests: apps/web/tests/paymentsSearch.test.mjs.

**Nothing was removed:** every earlier section above is unchanged; only the lines named here were added or adjusted.
