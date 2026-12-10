/**
 * FILE: apps/web/src/components/owner/payments/PaidOrdersList.js   (Week 31 Day 3, How customers buy: paid orders with who confirmed them)
 * ALSO RELATED (Week 31 Day 4): apps/web/src/lib/paymentReceipt.js : the Send receipt on WhatsApp link on each row; the page passes shopName for the receipt text.
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/payments/PaidOrdersList.md : the guide for this file.
 *  - apps/web/src/lib/paymentsView.js : rowView, totalsView, paymentsHref.
 *  - apps/web/src/app/(authed)/payments/page.js : the only caller; it fetches and passes rows, totals and nextCursor.
 *  - apps/web/src/components/shared/EmptyState.js : the "nothing yet" box.
 *  - apps/web/tests/buyingLayout.test.mjs : checks the labels and the empty state.
 *
 * WHY THIS FILE EXISTS: shows each paid order with how it was paid and who confirmed it ("Confirmed by M-Pesa" or "Confirmed by you").
 * WHY IMPORTANT: "Confirmed by you" tells the owner this payment rests on her own word, which matters when she checks her books.
 * DANGER: money is formatted for display only; totals come from the API, never summed here.
 * WHAT IT SOLVES: Zawadi sees "Amina W. KES 1,500 Till Confirmed by you QWE12ABCD3".
 * SYSTEM DESIGN: layer = component (server, no state). Flow: page -> [PaidOrdersList].
 * SYSTEM DESIGN PRINCIPLE: thin component, rules in paymentsView.js, no repeated code.
 * RULES: 1) newest first as the API sends. 2) the label shows only if the API sent who confirmed. 3) empty state when no rows.
 * HOW TO USE: <PaidOrdersList rows={res.data} totals={res.totals} nextCursor={res.nextCursor} method="all" cursor={null} />
 * REUSE IN FUTURE PROJECTS: any "paid items with a confirmer" list: school fees, farm payouts.
 * WHEN SOMETHING GOES WRONG: a row has no method -> an old order the API read as stk; check paymentsList.controller.js.
 *
 * WHY IT IS USED:
 *      The Paid orders records list with a receipt link per row. It is called whenever the owner opens the screen or the request this file serves; without it the owner would see nothing or the old behaviour.
 *
 * PRACTICAL EXAMPLE:
 *      Real life: Wanjiru taps Send receipt on WhatsApp on a paid order.
 *
 * DECISIONS:
 *      Kept as one small file with one job (separation of concerns) and shared helpers instead of copied logic (DRY); changed additively in Week 31 Day 4.
 *
 * WHERE USED:
 *      See RELATED FILES at the top of this file; the app wires it in through its normal import or route.
 *
 * TRADEOFFS:
 *      Gain: one place to change and one place to test. Cost: a reader must follow one import to see the whole picture. Change this only when the behaviour itself changes.
 *
 * EXPLAINED PIECE BY PIECE:
 *      Read the comment above each block of code in this file: each says what the piece does, why it exists and what could go wrong, in plain words.
 *
 * ALSO (Week 31 Day 4, Reports and Payments search):
 *      New prop filters keeps the search word and days in the Older and Back links; the empty state says No paid orders match when a search is on. See apps/web/src/components/owner/payments/PaymentsSearch.js.
 */

import Link from 'next/link';
import EmptyState from '../../shared/EmptyState';
import { rowView, totalsView, paymentsHref } from '../../../lib/paymentsView';
// (Week 31 Day 4) the WhatsApp receipt link for each paid order.
import { receiptHref } from '../../../lib/paymentReceipt';

// (Week 31 Day 4) shopName is optional: it only fills the receipt text ("Receipt from Zawadi").
export default function PaidOrdersList({ rows, totals, nextCursor, method, cursor, shopName = '', filters = {} }) {
  const t = totalsView(totals);
  // (Week 31 Day 4) the search word and paid days stay on the Older / Back links, and an empty result says so instead of "nothing yet".
  const keep = { q: filters.q || '', from: filters.from || null, to: filters.to || null };
  const searching = Boolean(keep.q || keep.from || keep.to);
  return (
    <div className="space-y-4">
      {/* Totals for the chosen filter, from the API. */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4">
        <p className="text-xs text-gray-500">{t.text}</p>
        <p className="mt-1 font-display text-2xl font-bold text-brand-navy">{t.amount}</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={searching ? 'No paid orders match.' : 'No paid orders here yet.'}
          message={searching ? 'Try a different word or day, or clear the search.' : 'Orders customers have paid for show up here, with how they paid.'}
        />
      ) : (
        <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white">
          {rows.map((r) => {
            const v = rowView(r);
            // (Week 31 Day 4) '' when the order has no valid customer phone, so no button is drawn for it.
            const receipt = receiptHref(r, shopName);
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
                <div className="text-right">
                  <p className="text-sm font-semibold text-green-700">{v.amount}</p>
                  {receipt && (
                    <a href={receipt} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-semibold text-brand-orange hover:underline">
                      Send receipt on WhatsApp
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex items-center justify-between text-sm">
        {cursor ? <Link href={paymentsHref({ view: 'orders', method, explicit: true, ...keep })} className="font-medium text-brand-orange hover:underline">Back to newest</Link> : <span />}
        {nextCursor && <Link href={paymentsHref({ view: 'orders', method, cursor: nextCursor, explicit: true, ...keep })} className="font-medium text-brand-orange hover:underline">Older payments</Link>}
      </div>
    </div>
  );
}
