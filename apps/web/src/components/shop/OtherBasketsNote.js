'use client';
// =============================================================================
// FILE: apps/web/src/components/shop/OtherBasketsNote.js   (Week 30 Day 3, marketplace baskets)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/OtherBasketsNote.md  (its guide, line by line)
//   apps/web/src/hooks/useAllBaskets.js  (where the numbers come from)
//   apps/web/src/lib/baskets.js  (the rules behind them)
//   apps/web/src/app/shop/[slug]/page.js  (shows it under the shop's name board)
//   apps/web/src/app/shop/[slug]/checkout/page.js  (shows it before paying)
//   apps/web/src/app/(market)/baskets/page.js  (where its link leads)
//
// WHY THIS FILE EXISTS
//   On a shop's own page the shopper only sees THAT shop's basket. This small line reminds them: "You also have items from
//   2 other shops. View baskets", so a basket at another shop is not forgotten.
//
// WHY IMPORTANT
//   It is the cross-shop reminder inside the shop pages, where the header bag of the marketplace is not shown.
//
// DANGER
//   It must not count THIS shop's own basket as "other". Without the slug check it would say "You also have items from 1
//   other shop" when the only basket is the one in front of the shopper, which is confusing. It must also draw nothing until
//   the phone has been read.
//
// WHAT IT SOLVES
//   Real life: Amina is at Mama Njeri Shoes. She already has a dress waiting at Zawadi Fashions. A line under the shop name
//   says "You also have items from 1 other shop. View baskets".
//
// SYSTEM DESIGN
//   Architecture: small client component over useAllBaskets. Layer: component (client).
//   Flow: phone storage -> useAllBaskets -> filter out this shop -> link to /baskets.
//   In: slug (this shop's address word). Out: a one-line link or nothing. Must never change any basket.
//   Scaling: per shopper only.
//   Where it sits: shop components, beside BasketBar and BasketLink.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin component; the logic is in the hook and lib. Show something only when it is useful (nothing when there are no
//   other baskets).
//
// RULES
//   1. Draw nothing until ready, and nothing when there are no OTHER baskets.
//   2. Say shop or shops correctly (1 other shop, 2 other shops).
//
// DECISIONS
//   Alternative: show the other shops' names. Rejected: the line must stay one short sentence on a phone; the names are on
//   the baskets page.
//
// WHERE USED
//   shop/[slug]/page.js and shop/[slug]/checkout/page.js.
//
// TRADEOFFS
//   Gain: nothing is forgotten. Cost: one extra line on the shop page, only when needed.
//
// HOW TO USE
//   <OtherBasketsNote slug={slug} />   // anywhere on a shop page
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: "You also have a booking waiting at 1 other salon". Example 2, a farm produce market:
//   "items from 2 other farms". Change the words and the link.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: it says "1 other shop" with only this shop's basket. Cause: the slug passed does not match the saved key.
//   Symptom: it never appears. Cause: no other basket exists, or the phone's storage is blocked.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   Get all baskets, take away this shop's own, and if any are left, show the link with the right words.
// =============================================================================
import Link from 'next/link';

import { useAllBaskets } from '../../hooks/useAllBaskets';

// OtherBasketsNote({ slug }): slug is this shop's address word.
export default function OtherBasketsNote({ slug }) {
  const { ready, baskets } = useAllBaskets();
  if (!ready) return null;

  // Only the OTHER shops' baskets count.
  const others = baskets.filter((b) => b.slug !== slug).length;
  if (others === 0) return null;

  return (
    <p className="mx-auto max-w-5xl px-4 pt-3 text-sm text-gray-600">
      You also have items from {others} other {others === 1 ? 'shop' : 'shops'}.{' '}
      <Link href="/baskets" className="font-medium text-orange-700 underline">View baskets</Link>
    </p>
  );
}
