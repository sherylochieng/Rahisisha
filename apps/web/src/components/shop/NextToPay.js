'use client';
// =============================================================================
// FILE: apps/web/src/components/shop/NextToPay.js   (Week 30 Day 3, marketplace paid orders and delivery)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/NextToPay.md  (its guide, line by line)
//   apps/web/src/hooks/useAllBaskets.js  (the baskets still waiting)
//   apps/web/src/hooks/usePaidOrders.js  (the orders already paid)
//   apps/web/src/lib/baskets.js  (what a basket looks like)
//   apps/web/src/lib/marketplaceView.js  (kesWords)
//   apps/web/src/components/shop/PaymentStatus.js  (shows it on the "Payment received" screen)
//   apps/web/src/components/market/ThanksView.js  (where "Everything is paid" leads)
//
// WHY THIS FILE EXISTS
//   After a shopper pays one shop, the payment-received screen should say what comes next: either "Next: pay <shop>" (other
//   baskets are still waiting) or "Everything is paid" with a way to give delivery details once. This card is that message.
//
// WHY IMPORTANT
//   Without it the shopper pays one shop, sees "Thank you", and forgets the baskets at the other shops: lost sales and
//   half-finished trips.
//
// DANGER
//   It must never count the shop just paid as "waiting" (its basket was cleared, but the order of effects on screen can lag by
//   a moment, so it is filtered by slug), and it must not appear on a failed or waiting payment (PaymentStatus only draws it
//   inside the paid view).
//
// WHAT IT SOLVES
//   Real life: Amina has paid Zawadi Fashions. The screen shows "Next: pay Mama Njeri Shoes, KES 600" with a button to that
//   shop's checkout, and "View all baskets". After the last shop she sees "Everything is paid, add your delivery details once".
//
// SYSTEM DESIGN
//   Architecture: small client component over two hooks. Layer: component (client).
//   Flow: useAllBaskets (waiting) + usePaidOrders (paid) -> decide -> one card -> link to the next shop's checkout or /thanks.
//   In: slug (the shop just paid). Out: a card or nothing. Must never: change any basket or order.
//   Scaling: per shopper only. Where it sits: shop components, inside PaymentStatus's paid view.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin component, logic in the hooks and lib; show a next step only when there is one.
//
// RULES
//   1. If other shops have baskets: offer the first one (by name) and say how many more wait.
//   2. Else, if two or more recent paid orders still lack delivery details: offer the thank-you page.
//   3. Else draw nothing (one paid order already shows its own delivery form on the same screen).
//
// DECISIONS
//   Alternative: auto-redirect to the next shop. Rejected: the shopper may want to stop; a button respects that.
//
// WHERE USED
//   PaymentStatus.js (PaidView).
//
// TRADEOFFS
//   Gain: finishes the trip. Cost: one more card on the success screen, only when useful.
//
// HOW TO USE
//   <NextToPay slug={slug} />   // inside the paid view
//
// REUSE IN FUTURE PROJECTS
//   Salon app: "Next: pay the deposit at <salon>". Farm market: "Next: pay <farm>". Change the words and links.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: it offers the shop that was just paid. Cause: the basket was not cleared (see PaymentStatus clear()).
//   Symptom: nothing shows with two paid shops. Cause: the ledger was not written; check PaymentStatus and storage access.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   Get waiting baskets and paid orders. Remove this shop from the waiting list. If any are left, show the first. Otherwise, if
//   two or more paid orders still need delivery details, show the thank-you link.
// =============================================================================
import Link from 'next/link';

import { useAllBaskets } from '../../hooks/useAllBaskets';
import { usePaidOrders } from '../../hooks/usePaidOrders';
import { kesWords } from '../../lib/marketplaceView';

// NextToPay({ slug }): slug is the shop that was just paid.
export default function NextToPay({ slug }) {
  const baskets = useAllBaskets();
  const paid = usePaidOrders();
  if (!baskets.ready || !paid.ready) return null;

  // Other shops that still have a basket waiting.
  const waiting = baskets.baskets.filter((b) => b.slug !== slug);

  if (waiting.length > 0) {
    const next = waiting[0];
    const more = waiting.length - 1;
    return (
      <section className="rounded-lg border border-brand-orange bg-orange-50 p-4">
        <h3 className="text-base font-semibold text-brand-navy">Next: pay {next.shopName}</h3>
        <p className="mt-1 text-sm text-gray-700">
          {next.count} {next.count === 1 ? 'item' : 'items'} waiting, {kesWords(next.totalCents)}.
        </p>
        <Link href={`/shop/${encodeURIComponent(next.slug)}/checkout`} className="mt-3 block h-12 rounded-lg bg-brand-orange text-center text-base font-bold leading-[3rem] text-white hover:bg-brand-orange-dark">
          Pay {next.shopName} with M-Pesa
        </Link>
        <p className="mt-2 text-center text-xs text-gray-600">
          {more > 0 ? `${more} more ${more === 1 ? 'shop is' : 'shops are'} waiting. ` : ''}
          <Link href="/baskets" className="font-medium text-orange-700 underline">View all baskets</Link>
        </p>
      </section>
    );
  }

  // Nothing waiting: if two or more paid orders still need delivery details, offer the one-form page.
  if (paid.pending.length >= 2) {
    return (
      <section className="rounded-lg border border-green-600 bg-green-50 p-4">
        <h3 className="text-base font-semibold text-green-900">Everything is paid</h3>
        <p className="mt-1 text-sm text-green-900">You paid {paid.pending.length} shops. Add your delivery details once for all of them.</p>
        <Link href="/thanks" className="mt-3 block h-12 rounded-lg bg-brand-navy text-center text-base font-bold leading-[3rem] text-white hover:bg-brand-navy-light">
          Add delivery details
        </Link>
      </section>
    );
  }

  return null;
}
