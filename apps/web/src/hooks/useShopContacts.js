// =============================================================================
// FILE: apps/web/src/hooks/useShopContacts.js   (Week 30 Day 3, stuck payments: the shop's phone and WhatsApp for an unconfirmed card)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useShopContacts.md  (its guide, line by line)
//   apps/web/src/lib/publicApi.js  (fetchStorefront: the shop's PUBLIC page data, which already includes its contacts)
//   apps/web/src/lib/shopContacts.js  (cleanContacts: keeps only valid numbers and short text)
//   apps/web/src/components/market/UnconfirmedPaymentNote.js  (the component that uses this hook)
//   apps/web/src/components/shop/ShopContactTab.js  (the shop page's own Contact tab: the same public data)
//   apps/api/src/controllers/checkout.controller.js  (does NOT send contacts for an unpaid order, on purpose; that is why this hook exists)
//
// WHY THIS FILE EXISTS
//   An order card that says "Could not confirm" must offer the shop's Call and WhatsApp buttons. The order status deliberately hides
//   the shop's numbers until an order is paid ("a stranger with an order number learns nothing"). The numbers are public on the
//   shop's own page anyway, so this hook reads them from there, once per shop.
//
// WHY IMPORTANT
//   Without it the card could only say "contact the shop" with nothing to tap. And the safe privacy rule on the order status stays as it is.
//
// DANGER
//   1. It reads PUBLIC shop data only. Never use it for anything that is not already on the shop's public page.
//   2. A failed read must not break the card: no contacts means the card simply shows no buttons.
//   3. The cache is per page load. Never keep contacts in storage; a shop can change its numbers.
//
// WHAT IT SOLVES
//   Real life: Amina's payment is unconfirmed after 5 minutes. The card loads Aminas Collection's public contacts and shows Call and WhatsApp.
//
// SYSTEM DESIGN
//   Layer: hook (browser state). Flow: UnconfirmedPaymentNote -> useShopContacts -> fetchStorefront -> API public shop route.
//   In: shop slug and an "enabled" flag. Out: the cleaned contacts object, or null. Must never block the card or throw.
//   Scale: one read per shop per page load, and only when a card is unconfirmed. 10 unconfirmed cards from one shop make one read.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns; DRY (a module cache shared by all cards); least privilege (public data only).
//
// RULES
//   1. 'use client'. 2. Fetch only when enabled. 3. Cache by slug. 4. Swallow errors (no contacts is fine). 5. Ignore a late answer after unmount.
//
// PRACTICAL EXAMPLE
//   const contacts = useShopContacts(row.slug, unconfirmed);
//
// DECISIONS
//   - fetchStorefront returns products too; the extra size is small and it happens only for an unconfirmed card. A dedicated tiny
//     "contacts only" public route would be better later.
//
// WHERE USED: UnconfirmedPaymentNote.js.
// TRADEOFFS: + no API change, the privacy rule is untouched.   - downloads the first page of products for the contacts.
//
// HOW TO USE
//   const contacts = useShopContacts('aminas', true);   // null until loaded, then { callNumber, whatsappNumber, ... } or stays null
//
// REUSE IN FUTURE PROJECTS
//   1. Booking app: the salon's phone on an unconfirmed deposit card. 2. School fee tracker: the school office number on an unpaid invoice.
//   Copy checklist: this hook, shopContacts.js, the public fetch. First test to run: shopContacts tests.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the card shows no buttons. Cause: the shop shared no contacts, or the public read failed (network). Look at the shop's
//   Contact tab: if it is empty there too, the shop has to add its numbers in settings.
//
// EXPLAINED PIECE BY PIECE (real life: the notice board)
//   The shop's numbers are on its public notice board. This hook walks over once, copies them down, and remembers them for the next card.
// =============================================================================
'use client';

import { useEffect, useState } from 'react';

import { fetchStorefront } from '../lib/publicApi';
import { cleanContacts } from '../lib/shopContacts';

// Remembers the contacts already read in this page load: { slug -> contacts or null }.
const cache = new Map();

// useShopContacts(slug, enabled): the cleaned public contacts of one shop, or null.
export function useShopContacts(slug, enabled) {
  const [contacts, setContacts] = useState(() => (cache.has(slug) ? cache.get(slug) : null));

  useEffect(() => {
    // Not needed yet, or no shop: do nothing.
    if (!enabled || !slug) return undefined;
    // Already read: use it.
    if (cache.has(slug)) {
      setContacts(cache.get(slug));
      return undefined;
    }
    let alive = true;
    fetchStorefront(slug)
      .then((result) => {
        const clean = cleanContacts(result?.shop?.contacts);
        cache.set(slug, clean);
        if (alive) setContacts(clean);
      })
      .catch(() => {
        // Could not read: no buttons, the card still works. Not cached, so a later render may try again.
      });
    return () => { alive = false; };
  }, [slug, enabled]);

  return contacts;
}
