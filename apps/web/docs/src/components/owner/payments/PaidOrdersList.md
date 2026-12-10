# PaidOrdersList.js

**FILE: apps/web/src/components/owner/payments/PaidOrdersList.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/payments/PaidOrdersList.js](../../../../../src/components/owner/payments/PaidOrdersList.js) : the code itself.
- [apps/web/docs/src/components/owner/payments/PaidOrdersList.md](PaidOrdersList.md) : the guide for this file.
- [apps/web/src/lib/paymentsView.js](../../../../../src/lib/paymentsView.js) : rowView, totalsView, paymentsHref.
- [apps/web/src/app/(authed)/payments/page.js](../../../../../src/app/%28authed%29/payments/page.js) : the only caller; it fetches and passes rows, totals and nextCursor.
- [apps/web/src/components/shared/EmptyState.js](../../../../../src/components/shared/EmptyState.js) : the "nothing yet" box.
- [apps/web/tests/buyingLayout.test.mjs](../../../../../tests/buyingLayout.test.mjs) : checks the labels and the empty state.

## WHY THIS FILE EXISTS

shows each paid order with how it was paid and who confirmed it ("Confirmed by M-Pesa" or "Confirmed by you").

## WHY IMPORTANT

"Confirmed by you" tells the owner this payment rests on her own word, which matters when she checks her books.

## DANGER

money is formatted for display only; totals come from the API, never summed here.

## WHAT IT SOLVES

Zawadi sees "Amina W. KES 1,500 Till Confirmed by you QWE12ABCD3".

## SYSTEM DESIGN PRINCIPLE

thin component, rules in paymentsView.js, no repeated code.

## SYSTEM DESIGN

layer = component (server, no state). Flow: page -> [PaidOrdersList].

## RULES

1) newest first as the API sends. 2) the label shows only if the API sent who confirmed. 3) empty state when no rows.

## HOW TO USE

<PaidOrdersList rows={res.data} totals={res.totals} nextCursor={res.nextCursor} method="all" cursor={null} />

## REUSE IN FUTURE PROJECTS

any "paid items with a confirmer" list: school fees, farm payouts.

## WHEN SOMETHING GOES WRONG

a row has no method -> an old order the API read as stk; check paymentsList.controller.js.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import EmptyState from '../../shared/EmptyState';
import { rowView, totalsView, paymentsHref } from '../../../lib/paymentsView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function PaidOrdersList({ rows, totals, nextCursor, method, cursor }) {
  const t = totalsView(totals);
  return (
    <div className="space-y-4">
      {/* Totals for the chosen filter, from the API. */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4">
        <p className="text-xs text-gray-500">{t.text}</p>
        <p className="mt-1 font-display text-2xl font-bold text-brand-navy">{t.amount}</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No paid orders here yet." message="Orders customers have paid for show up here, with how they paid." />
      ) : (
        <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white">
          {rows.map((r) => {
            const v = rowView(r);
            return (
              <li key={v.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-brand-navy">{v.name}</p>
                  <p className="text-xs text-gray-400">#{v.ref} · {v.when}</p>
                  <p className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-medium">
                    {v.methodLabel && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{v.methodLabel}</span>}
                    {v.confirmedLabel && (
                      <span className={`rounded-full px-2 py-0.5 ${v.confirmedLabel === 'Confirmed by you' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>{v.confirmedLabel}</span>
                    )}
                    {v.code && <span className="rounded-full bg-gray-100 px-2 py-0.5 font-mono text-gray-600">{v.code}</span>}
                  </p>
                </div>
                <p className="text-sm font-semibold text-green-700">{v.amount}</p>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex items-center justify-between text-sm">
        {cursor ? <Link href={paymentsHref({ view: 'orders', method })} className="font-medium text-brand-orange hover:underline">Back to newest</Link> : <span />}
        {nextCursor && <Link href={paymentsHref({ view: 'orders', method, cursor: nextCursor })} className="font-medium text-brand-orange hover:underline">Older payments</Link>}
      </div>
    </div>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

a row has no method -> an old order the API read as stk; check paymentsList.controller.js.

## If you only read this part

- **Why This File Exists:** shows each paid order with how it was paid and who confirmed it ("Confirmed by M-Pesa" or "Confirmed by you").
- **What It Solves:** Zawadi sees "Amina W. KES 1,500 Till Confirmed by you QWE12ABCD3".
- **How To Use:** <PaidOrdersList rows={res.data} totals={res.totals} nextCursor={res.nextCursor} method="all" cursor={null} />

## Week 31 Day 4 update

Each row gets a Send receipt on WhatsApp link (built by paymentReceipt.js, hidden when the order has no valid phone); the shop name is passed in.

## Week 31 Day 4 update (Reports and Payments search)

New prop `filters` keeps the search word and days in the Older and Back links; the empty state says "No paid orders match." during a search.

**Line by line (new pieces only):**

- `filters` defaults to no filters so older callers are unchanged.

**Real life:** Search Wanjiru, tap Older: the list stays filtered.

**When something goes wrong:** Older payments loses the search -> filters is not passed from the page.

**Nothing was removed:** every earlier section above is unchanged; only the lines named here were added or adjusted.
