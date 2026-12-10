# PaymentsSearch.js

**FILE: apps/web/src/components/owner/payments/PaymentsSearch.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/payments/PaymentsSearch.js](../../../../../src/components/owner/payments/PaymentsSearch.js) : the code itself.
- [apps/web/docs/src/components/owner/payments/PaymentsSearch.md](PaymentsSearch.md) : its own guide
- [apps/web/src/hooks/useSearchBoxUrl.js](../../../../../src/hooks/useSearchBoxUrl.js) : types -> pause -> address (the hook behind the search box)
- [apps/web/src/components/shared/SearchBox.js](../../../../../src/components/shared/SearchBox.js) : the shared box with the orange Search button
- [apps/web/src/lib/paymentsView.js](../../../../../src/lib/paymentsView.js) : paymentsHref (builds the address) and filterSummary (the line under the box)
- [apps/web/src/lib/theme.js](../../../../../src/lib/theme.js) : THEME.field and THEME.fieldLabel for the two day boxes
- [apps/web/src/app/(authed)/payments/page.js](../../../../../src/app/%28authed%29/payments/page.js) : the only caller, on the Waiting and Paid orders tabs
- [apps/api/src/controllers/paymentsList.controller.js](../../../../../../api/src/controllers/paymentsList.controller.js) : GET /v1/payments with q, from and to
- [apps/web/tests/paymentsSearch.test.mjs](../../../../../tests/paymentsSearch.test.mjs) : checks the wiring

## WHY THIS FILE EXISTS

At the end of the month Amina asks "which payment was KES 3,500 from Wanjiru last Tuesday?". She needs to find one order by name, phone, order number, M-Pesa code or amount, and narrow by the day it was paid.

## WHY IMPORTANT

Without it she scrolls through pages of payments. A search that loses its word on refresh, or a filter that shows totals for everything, would mislead her.

## DANGER

1. The words live in the address, so Refresh, Back and a bookmark keep them; if this component kept them only in memory they would vanish. 2. The day boxes only exist on Paid orders (the waiting list has no paid day).
  3. Showing the whole-shop total under a filter would make a filtered list look like the whole month.

## WHAT IT SOLVES

Real life: she types 0712345678, pauses, and sees only that customer's paid orders with "2 orders found, KES 8,400 in total".

## SYSTEM DESIGN PRINCIPLE

The address is the single source of truth; DRY (SearchBox, the hook, THEME and paymentsHref are all shared); thin component.

## SYSTEM DESIGN

Architecture: thin client component. Flow: person types -> [PaymentsSearch] -> useSearchBoxUrl -> router.replace(paymentsHref) -> payments/page.js re-reads the address -> API with q, from and to.
  In: view, method, q, from, to, summary. Out: a search box, two day boxes, a Clear link and one summary line. Must never: fetch or filter the list itself.
  Scale: one address change per pause; the server does the searching with a bound parameter.

## RULES

1. Search works on both tabs; day boxes only on Paid orders. 2. Changing a day keeps the word and the way of paying. 3. Clear removes the word and both days. 4. Every address comes from paymentsHref.

## WHY IT IS USED

It sits under the tabs on the Waiting and Paid orders views.

## PRACTICAL EXAMPLE

<PaymentsSearch view="orders" method="all" q="wanjiru" from="2026-12-01" to={null} summary="2 orders found, KES 8,400 in total" />

## DECISIONS

Native date boxes (type=date) instead of a date-picker library: they work on every phone and need nothing installed. The word searches live (after a pause) like Products; the days apply on change.

## WHERE USED

apps/web/src/app/(authed)/payments/page.js.

## TRADEOFFS

Gain: small and familiar. Cost: the look of a native date box differs between phones. Change it if you add a design system date picker.

## HOW TO USE

Draw it between PaymentsHeader and the list, passing the filters read with parsePaymentsFilters and the summary from filterSummary.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: search bookings by client or phone and filter by day. 2. A school fee tracker: search fee payments by parent, receipt or amount.
  Copy this file and the hook; swap paymentsHref for your own address builder. Specific to Rahisisha: the words in the placeholder.

## WHEN SOMETHING GOES WRONG

Typing does nothing -> the hook is not changing the address; check useSearchBoxUrl. The list ignores the days -> they are only sent on the Paid orders tab.
  The summary says "No orders found" but you expect some -> check the API test paymentsSearch.happy-path.test.js; the same word is searched there.

## EXPLAINED PIECE BY PIECE

hrefFor makes an address for a new word. The SearchBox is driven by the hook. The two day boxes change the address on change. Clear and the summary line sit underneath.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SearchBox from '../../shared/SearchBox';
import { THEME } from '../../../lib/theme';
import { useSearchBoxUrl } from '../../../hooks/useSearchBoxUrl';
import { paymentsHref, PAYMENTS_SEARCH_MAX } from '../../../lib/paymentsView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function PaymentsSearch({ view, method = 'all', q = '', from = null, to = null, summary = '' }) {
  const router = useRouter();
  const withDays = view === 'orders';

  // An address for a word, keeping the way of paying and the days. Real life: typing "amina" while Till is chosen gives /payments?view=orders&method=till&q=amina.
  const hrefFor = (word) => paymentsHref({ view, method, q: word, from, to, explicit: true });
  const { text, setText, searchNow, clear } = useSearchBoxUrl({ word: q, hrefFor, maxLength: PAYMENTS_SEARCH_MAX });

  // A day box changed: keep everything else. An empty box removes that day.
  function setDay(which, value) {
    router.replace(paymentsHref({ view, method, q, from: which === 'from' ? value || null : from, to: which === 'to' ? value || null : to, explicit: true }), { scroll: false });
  }

  const filtered = Boolean(q || from || to);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex w-full min-w-0 sm:w-auto sm:flex-1">
          <SearchBox
            value={text}
            onChange={setText}
            onSearch={searchNow}
            onClear={clear}
            placeholder="Search name, phone, order number, code or amount"
            label="Search payments"
          />
        </div>
        {withDays && (
          <>
            <label className="flex flex-col gap-1">
              <span className={THEME.fieldLabel}>Paid from</span>
              <input type="date" value={from || ''} onChange={(e) => setDay('from', e.target.value)} className={THEME.field} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={THEME.fieldLabel}>to</span>
              <input type="date" value={to || ''} onChange={(e) => setDay('to', e.target.value)} className={THEME.field} />
            </label>
          </>
        )}
      </div>
      {filtered && (
        <p className="flex flex-wrap items-center gap-x-3 text-xs text-gray-500">
          {summary && <span role="status">{summary}</span>}
          <Link href={paymentsHref({ view, method, explicit: true })} className="font-medium text-brand-orange hover:underline">Clear search</Link>
        </p>
      )}
    </div>
  );
}
```

PaymentsSearch: the box, the days and the summary line. view = 'waiting' | 'orders'.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Typing does nothing -> the hook is not changing the address; check useSearchBoxUrl. The list ignores the days -> they are only sent on the Paid orders tab.
  The summary says "No orders found" but you expect some -> check the API test paymentsSearch.happy-path.test.js; the same word is searched there.

## If you only read this part

- **Why This File Exists:**   At the end of the month Amina asks "which payment was KES 3,500 from Wanjiru last Tuesday?". She needs to find one order by name, phone, order number, M-Pesa code or amount, and narrow by the day it was paid.
- **What It Solves:**   Real life: she types 0712345678, pauses, and sees only that customer's paid orders with "2 orders found, KES 8,400 in total".
- **How To Use:**   Draw it between PaymentsHeader and the list, passing the filters read with parsePaymentsFilters and the summary from filterSummary.
