# PaymentsTabs.js

**FILE: apps/web/src/components/owner/payments/PaymentsTabs.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/payments/PaymentsTabs.js](../../../../../src/components/owner/payments/PaymentsTabs.js) : the code itself.
- [apps/web/docs/src/components/owner/payments/PaymentsTabs.md](PaymentsTabs.md) : the guide for this file.
- [apps/web/src/lib/paymentsView.js](../../../../../src/lib/paymentsView.js) : PAYMENTS_TABS, METHOD_CHIPS, paymentsHref (all the words and addresses).
- [apps/web/src/app/(authed)/payments/page.js](../../../../../src/app/%28authed%29/payments/page.js) : the only caller.
- [apps/web/tests/buyingLayout.test.mjs](../../../../../tests/buyingLayout.test.mjs) : checks the tabs and chips are drawn from the lists.

## WHY THIS FILE EXISTS

Payments has two views (Paid orders, Wallet) and the paid-orders view filters by how customers paid.

## WHY IMPORTANT

the owner reaches the wallet ledger from here now that Wallet left the menu.

## DANGER

plain links, no client code. Every address comes from paymentsHref, never typed by hand.

## WHAT IT SOLVES

Zawadi taps Till and sees only till payments; taps Wallet and sees the ledger.

## SYSTEM DESIGN PRINCIPLE

thin component, single source of truth for words and addresses (paymentsView.js).

## SYSTEM DESIGN

layer = component (server). Flow: page -> [PaymentsTabs] -> Link -> page.

## RULES

1) current tab and chip use aria-current. 2) chips only on the Paid orders tab.

## HOW TO USE

<PaymentsTabs view="orders" method="till" />

## REUSE IN FUTURE PROJECTS

any page with two views and filter chips: pass your own lists.

## WHEN SOMETHING GOES WRONG

a chip does nothing -> its id is not in METHOD_CHIPS; the page falls back to All.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import { PAYMENTS_TABS, METHOD_CHIPS, paymentsHref } from '../../../lib/paymentsView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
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
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

a chip does nothing -> its id is not in METHOD_CHIPS; the page falls back to All.

## If you only read this part

- **Why This File Exists:** Payments has two views (Paid orders, Wallet) and the paid-orders view filters by how customers paid.
- **What It Solves:** Zawadi taps Till and sees only till payments; taps Wallet and sees the ledger.
- **How To Use:** <PaymentsTabs view="orders" method="till" />

## Week 31 Day 4 update

Tabs now come from visibleTabs(hasWallet); Waiting for payment is first and shows a count badge.

## Week 31 Day 4 update: shared pills and one header

The tab row and the method chips are now two shared FilterPills (the same orange-outline pills as Orders and Stock) instead of hand-styled links. The Waiting tab shows its count in the label, for example Waiting for payment (3).

## Week 31 Day 4 update (Reports and Payments search)

New prop `filters` keeps the search word and days when you tap a method chip.

**Line by line (new pieces only):**

- The chips call paymentsHref with `...filters`.

**Real life:** Search 3500, tap Till: only Till payments of KES 3,500 remain.

**When something goes wrong:** Chip drops the search -> filters is not passed from PaymentsHeader.

**Nothing was removed:** every earlier section above is unchanged; only the lines named here were added or adjusted.
