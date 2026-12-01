'use client';
// =============================================================================
// FILE: apps/web/src/components/shop/CheckoutDeliveryNote.js   (Delivery tracker: the "delivery is arranged after you pay" note)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/CheckoutDeliveryNote.md  (its guide, line by line)
//   apps/web/src/components/shop/CheckoutForm.js  (shows this under the basket total)
//   apps/web/src/lib/baskets.js  (shopNameFor: the shop's saved name from the phone's notebook)
//
// WHY THIS FILE EXISTS
//   Before paying, the shopper should know how delivery works: it is arranged after payment, by the shop. This small note says
//   so and names the shop. It replaces the older one-line sentence.
//
// WHY IMPORTANT
//   Nobody is surprised after paying. It also tells the shopper where to find the shop's contacts (the receipt).
//
// DANGER
//   1. The shop name comes from localStorage, which the server cannot see. Reading it during the first render would make the
//      server page and the phone disagree (hydration error). So the name is read AFTER the first paint (useEffect).
//   2. It must not change the checkout's payment steps in any way. It is only a sentence.
//
// WHAT IT SOLVES
//   Wanjiru reads "Delivery is arranged after you pay. Amina's Boutique will contact you, or you can contact them from your
//   receipt." and does not wonder how the dress will reach her.
//
// SYSTEM DESIGN
//   Architecture: tiny client component. Layer: component. Flow: CheckoutForm -> CheckoutDeliveryNote -> localStorage name.
//   In: slug. Out: markup. Must never: fetch, or block the checkout.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns (the checkout form stays about paying), fail soft (no name -> "the shop").
//
// RULES
//   1. First paint says "the shop"; after mount it says the saved name when there is one.
//   2. Wording is fixed and promises no delivery time.
//
// DECISIONS
//   Own file instead of editing the sentence inline, so the wording can change in one place.
//
// WHERE USED
//   CheckoutForm.js.
//
// TRADEOFFS
//   Gain: no hydration mismatch. Cost: the name appears a moment after the page.
//
// HOW TO USE
//   <CheckoutDeliveryNote slug={slug} />
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: "Your stylist will confirm the time after you pay."
//   2. Farm marketplace: "The farmer will arrange the pickup after you pay."
//   Checklist: copy file, change the sentence, keep the useEffect name read.
//
// WHEN SOMETHING GOES WRONG
//   - Symptom: React hydration warning in the console. Cause: reading localStorage in the first render. Fix: keep it in useEffect.
//   - Symptom: always "the shop". Cause: the phone has never saved the shop's name. Expected for a first visit.
//
// EXPLAINED PIECE BY PIECE
//   name: what we call the shop, starts as "the shop".
//   useEffect: after the first paint, reads the saved name.
//   The markup: a small truck sign and the sentence.
// =============================================================================

import { useEffect, useState } from 'react';
import { shopNameFor } from '../../lib/baskets';

// CheckoutDeliveryNote({ slug }): see HOW TO USE above.
export default function CheckoutDeliveryNote({ slug }) {
  // Starts as "The shop" so the server page and the first phone paint are identical. (Capital T: the name now starts the sentence.)
  const [name, setName] = useState('The shop');

  // After the first paint, use the shop's real name when this phone knows it.
  useEffect(() => {
    try {
      setName(shopNameFor(window.localStorage, slug) || 'The shop');
    } catch {
      // storage blocked: keep "the shop"
    }
  }, [slug]);

  return (
    // (Payment screen update) The truck emoji is now a delivery icon, and the sentence says who contacts whom and when:
    // the shop contacts the shopper AFTER payment to arrange delivery. Icon font: Tabler, the same one the orders pages use.
    <div className="mt-2 flex items-start gap-3 rounded-lg bg-gray-50 p-3">
      <i className="ti ti-truck-delivery text-xl text-brand-orange" aria-hidden="true" />
      <p className="text-xs leading-relaxed text-gray-600">
        <span className="font-semibold text-brand-navy">Delivery is arranged after you pay.</span>{' '}
        {name} will contact you after payment to arrange delivery.
      </p>
    </div>
  );
}
