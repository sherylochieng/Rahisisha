/**
 * FILE: apps/web/src/components/owner/payments/PaymentsTabs.js   (Week 31 Day 3, How customers buy: Payments tabs and method chips)
 * ALSO RELATED (Week 31 Day 4): apps/web/src/lib/paymentsView.js visibleTabs: the Wallet tab shows only when the shop has wallet lines; the Waiting for payment tab shows a count.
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
 *
 * WHY IT IS USED:
 *      The tab strip on Payments. It is called whenever the owner opens the screen or the request this file serves; without it the owner would see nothing or the old behaviour.
 *
 * PRACTICAL EXAMPLE:
 *      Real life: Waiting for payment (3) is the first tab; Wallet is hidden when empty.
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
 */

import Link from 'next/link';
import { visibleTabs, METHOD_CHIPS, paymentsHref } from '../../../lib/paymentsView';

// (Week 31 Day 4) hasWallet hides the Wallet tab for shops with no wallet lines; waitingCount adds a small number to the Waiting for payment tab.
export default function PaymentsTabs({ view, method, hasWallet = false, waitingCount = 0 }) {
  return (
    <div className="space-y-3">
      {/* The two tabs. */}
      <nav aria-label="Payments views" className="flex gap-2">
        {visibleTabs(hasWallet).map((t) => (
          <Link
            key={t.id}
            href={paymentsHref({ view: t.id, explicit: true })}
            aria-current={view === t.id ? 'page' : undefined}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              view === t.id ? 'bg-brand-navy text-white' : 'border border-gray-300 bg-white text-brand-navy hover:bg-gray-50'
            }`}
          >
            {t.label}
            {t.id === 'waiting' && waitingCount > 0 && <span className="ml-1.5 rounded-full bg-brand-orange px-1.5 text-xs text-white">{waitingCount}</span>}
          </Link>
        ))}
      </nav>
      {/* The method chips (only for paid orders). */}
      {view === 'orders' && (
        <nav aria-label="Filter by how customers paid" className="flex flex-wrap gap-2">
          {METHOD_CHIPS.map((c) => (
            <Link
              key={c.id}
              href={paymentsHref({ view: 'orders', method: c.id, explicit: true })}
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
