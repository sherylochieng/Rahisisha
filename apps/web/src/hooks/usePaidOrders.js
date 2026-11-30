'use client';
// =============================================================================
// FILE: apps/web/src/hooks/usePaidOrders.js   (Week 30 Day 3, marketplace paid orders and delivery)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/usePaidOrders.md  (its guide, argument by argument)
//   apps/web/src/lib/paidOrders.js  (the rules it calls: loadPaidOrders, recentOrders, pendingDelivery, markDeliverySaved)
//   apps/web/tests/paidOrders.test.mjs  (tests those rules)
//   apps/web/src/hooks/useAllBaskets.js  (the sister hook for baskets; same pattern)
//   apps/web/src/components/shop/NextToPay.js  (uses it to decide what to offer after a payment)
//   apps/web/src/components/market/ThanksView.js  (uses it for the receipts and the delivery form)
//
// WHY THIS FILE EXISTS
//   Two screens need the same live answer to "which orders has this shopper paid recently, and which still need delivery
//   details?". One hook reads the phone's ledger and keeps it current, so neither screen repeats the reading (DRY).
//
// WHY IMPORTANT
//   The payment-received screen records an order and, in the same moment, the "Next" card must notice it. A stale list would
//   offer the wrong next step or hide the thank-you link.
//
// DANGER
//   Phone storage does not exist while the server builds the page, so it is read only after the first paint (useEffect):
//   reading earlier makes the server page and the phone disagree (a hydration error). Also never use this list to decide anything
//   about money: it is a convenience list on the phone, the server is the only authority.
//
// WHAT IT SOLVES
//   Real life: Amina pays the second shop. The payment screen records the order and sends a small signal; this hook re-reads
//   the list and the screen shows "Everything is paid" with a button to add delivery details once.
//
// SYSTEM DESIGN
//   Architecture: custom hook (imperative shell) over pure rules. Layer: hook (client).
//   Flow: mount -> read ledger -> state; "storage" event (other tab) or rahisisha:paid-orders-changed (this tab) -> read again.
//   In: nothing. Out: { ready, orders, pending, refresh, markSaved }.
//   Must never: call the network, or read storage during the first render.
//   Scaling: a few reads of the shopper's own storage; no server work.
//   Where it sits: client hooks, beside useAllBaskets.
//
// SYSTEM DESIGN PRINCIPLE
//   Single responsibility, functional core / imperative shell, event-driven updates (subscribe, no polling), listener clean-up.
//
// RULES
//   1. ready is false until the phone has been read once.
//   2. orders = paid within the last 72 hours, newest first. pending = those still without delivery details.
//   3. markSaved(ids) ticks orders and re-reads at once.
//   4. Listeners are removed when the component goes away.
//
// DECISIONS
//   Alternative: one shared React context. Rejected: the payment screen and the thank-you page are different pages; the phone's
//   storage is the shared place. Alternative: poll. Rejected: needless work.
//
// WHERE USED
//   NextToPay.js and ThanksView.js.
//
// TRADEOFFS
//   Gain: always current, no server cost. Cost: each user of the hook reads storage on its own (two small reads).
//
// HOW TO USE
//   const { ready, orders, pending, markSaved } = usePaidOrders();
//   if (!ready) return null;
//   markSaved(['order-1', 'order-2']);   // after the delivery details were saved for them
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: paid bookings across salons. Example 2, a farm market: paid farm orders. Copy the hook,
//   paidOrders.js and its test; change the key name. First test to run: "recording the same order twice keeps one line".
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the Next card does not notice a new payment. Cause: PaymentStatus no longer calls announcePaidOrdersChanged.
//   Symptom: a hydration warning. Cause: storage was read during render. Symptom: stale in another tab. Cause: the storage
//   listener was removed.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   state holds what was last read. refresh() looks at the phone again. The effect reads once, listens for two signals and stops
//   listening when the screen goes away. markSaved ticks orders and refreshes.
// =============================================================================
import { useCallback, useEffect, useMemo, useState } from 'react';

import { PAID_ORDERS_CHANGED_EVENT, loadPaidOrders, markDeliverySaved, pendingDelivery, recentOrders } from '../lib/paidOrders';

// usePaidOrders() -> { ready, orders, pending, refresh, markSaved }
export function usePaidOrders() {
  // Starts empty and not ready, so the server page and the first paint on the phone are the same.
  const [state, setState] = useState({ ready: false, all: [] });

  // The phone's storage, or null when blocked (private mode).
  const getStore = () => {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  };

  // Read the ledger again.
  const refresh = useCallback(() => {
    let store = null;
    try {
      store = window.localStorage;
    } catch {
      store = null;
    }
    setState({ ready: true, all: loadPaidOrders(store) });
  }, []);

  // After the first paint: read once, then listen. The returned function stops listening.
  useEffect(() => {
    refresh();
    window.addEventListener('storage', refresh);                    // another tab changed the ledger
    window.addEventListener(PAID_ORDERS_CHANGED_EVENT, refresh);    // this tab changed the ledger
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener(PAID_ORDERS_CHANGED_EVENT, refresh);
    };
  }, [refresh]);

  // Recent orders (this shopping trip) and the ones still missing delivery details.
  const orders = useMemo(() => recentOrders(state.all, new Date()), [state.all]);
  const pending = useMemo(() => pendingDelivery(orders), [orders]);

  // Tick orders whose delivery details were saved, then read again.
  const markSaved = useCallback((ids) => {
    markDeliverySaved(getStore(), ids);
    refresh();
  }, [refresh]);

  return { ready: state.ready, orders, pending, refresh, markSaved };
}
