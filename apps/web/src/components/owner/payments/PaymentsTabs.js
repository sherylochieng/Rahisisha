/**
 * FILE: apps/web/src/components/owner/payments/PaymentsTabs.js   (Week 31 Day 3, How customers buy: Payments tabs and method chips)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/payments/PaymentsTabs.md : the guide for this file.
 *  - apps/web/src/lib/paymentsView.js : PAYMENTS_TABS, METHOD_CHIPS, paymentsHref (all the words and addresses).
 *  - apps/web/src/app/(authed)/payments/page.js : the only caller.
 *  - apps/web/tests/buyingLayout.test.mjs : checks the tabs and chips are drawn from the lists.
 *
 * WHY THIS FILE EXISTS: Payments has two views (Paid orders, Wallet) and the paid-orders view filters by how customers paid.
 * WHY IMPORTANT: the owner reaches the wallet ledger from here now that Wallet left the menu.
 * DANGER: plain links, no client code. Every address comes from paymentsHref, never typed by hand.
 * WHAT IT SOLVES: Zawadi taps Till and sees only till payments; taps Wallet and sees the ledger.
 * SYSTEM DESIGN: layer = component (server). Flow: page -> [PaymentsTabs] -> Link -> page.
 * SYSTEM DESIGN PRINCIPLE: thin component, single source of truth for words and addresses (paymentsView.js).
 * RULES: 1) current tab and chip use aria-current. 2) chips only on the Paid orders tab.
 * HOW TO USE: <PaymentsTabs view="orders" method="till" />
 * REUSE IN FUTURE PROJECTS: any page with two views and filter chips: pass your own lists.
 * WHEN SOMETHING GOES WRONG: a chip does nothing -> its id is not in METHOD_CHIPS; the page falls back to All.
 */

import Link from 'next/link';
import { PAYMENTS_TABS, METHOD_CHIPS, paymentsHref } from '../../../lib/paymentsView';

export default function PaymentsTabs({ view, method }) {
  return (
    <div className="space-y-3">
      {/* The two tabs. */}
      <nav aria-label="Payments views" className="flex gap-2">
        {PAYMENTS_TABS.map((t) => (
          <Link
            key={t.id}
            href={paymentsHref({ view: t.id })}
            aria-current={view === t.id ? 'page' : undefined}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              view === t.id ? 'bg-brand-navy text-white' : 'border border-gray-300 bg-white text-brand-navy hover:bg-gray-50'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {/* The method chips (only for paid orders). */}
      {view === 'orders' && (
        <nav aria-label="Filter by how customers paid" className="flex flex-wrap gap-2">
          {METHOD_CHIPS.map((c) => (
            <Link
              key={c.id}
              href={paymentsHref({ view: 'orders', method: c.id })}
              aria-current={method === c.id ? 'true' : undefined}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                method === c.id ? 'bg-brand-orange text-white' : 'border border-gray-300 bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {c.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
