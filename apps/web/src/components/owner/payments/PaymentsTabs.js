/**
 * FILE: apps/web/src/components/owner/payments/PaymentsTabs.js   (Week 31 Day 3, How customers buy: Payments tabs and method chips)
 * ALSO (Week 31 Day 4): the tabs and the chips are drawn by apps/web/src/components/shared/FilterPills.js (shared pills with THEME.pill); the first version used hand-styled links.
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
 *
 * ALSO (Week 31 Day 4, Reports and Payments search):
 *      New prop filters keeps the search word and days when you switch a method chip. See apps/web/tests/paymentsSearch.test.mjs.
 */

import FilterPills from '../../shared/FilterPills';
import { visibleTabs, METHOD_CHIPS, paymentsHref } from '../../../lib/paymentsView';

// (Week 31 Day 4) Both rows are the shared FilterPills (the same pills as Orders and Stock: orange outline on the chosen one), not hand-styled links.
// Real life: Waiting for payment (3) | Paid orders on one row, and under Paid orders the chips All | Till | Paybill | Send money.
export default function PaymentsTabs({ view, method, hasWallet = false, waitingCount = 0, filters = {} }) {
  // The tabs. The waiting count goes in the label so it reads "Waiting for payment (3)".
  const tabs = visibleTabs(hasWallet).map((t) => ({
    key: t.id,
    label: t.id === 'waiting' && waitingCount > 0 ? `${t.label} (${waitingCount})` : t.label,
    href: paymentsHref({ view: t.id, explicit: true }),
  }));
  // The method chips (only for paid orders).
  // (Week 31 Day 4) a chip keeps the search word and paid days, so Till narrows what you searched instead of starting again.
  const chips = METHOD_CHIPS.map((c) => ({ key: c.id, label: c.label, href: paymentsHref({ view: 'orders', method: c.id, explicit: true, q: filters.q || '', from: filters.from || null, to: filters.to || null }) }));
  return (
    <div className="space-y-3">
      <FilterPills label="Payments views" items={tabs} current={view} />
      {view === 'orders' && <FilterPills label="Filter by how customers paid" items={chips} current={method} />}
    </div>
  );
}
