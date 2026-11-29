// =============================================================================
// FILE: apps/web/src/hooks/useProductSwitch.js   (Week 30 Day 3, Products page, step 2a)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useProductSwitch.md  (its guide)
//   apps/web/src/lib/productsView.js  (visibilityBody and marketplaceBody: what to save)
//   apps/web/src/lib/api.js  (updateProduct: the save the caller passes)
//   apps/web/src/components/owner/ProductRow.js  (will use it in 2b)
//   apps/api/src/controllers/products.controller.js  (PATCH /products/:id)
//
// WHY THIS FILE EXISTS
//   The Products page has two on/off switches on every row ("Visible to buyers" and the marketplace). Each must move at once,
//   save itself, and go back with a sentence if the save fails. This hook is that behaviour for any switch.
//
// WHY IMPORTANT
//   Two switches times many rows would otherwise be two copies of the same optimistic-update code per row. A bug (a switch
//   stuck in the wrong position, two requests racing) would show the owner a state that is not what buyers see.
//
// DANGER
//   1. On failure the switch MUST go back; a switch that stays on while the server says off means the owner thinks a product
//      is visible when buyers cannot see it.
//   2. A second tap while saving must be ignored (no two requests fighting).
//   3. After a refresh the switch must follow the server's value (the effect on initialOn).
//
// WHAT IT SOLVES
//   Real life: the owner flips "Visible to buyers" off. It moves at once; the page refreshes its numbers. If her data
//   bundle drops, the switch jumps back and says "We couldn't reach the server...".
//
// SYSTEM DESIGN
//   Layer: hook. Flow: component -> useProductSwitch -> save(next) (the caller supplies it: api.updateProduct with a
//   visibilityBody or marketplaceBody) -> onSaved (router.refresh). In: initialOn, save, onSaved. Out: { on, busy, error, toggle }.
//   Must never: know WHICH field it saves (the caller decides). Scale: one boolean and a flag per switch. Two taps: the second
//   is ignored while busy.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns (the hook knows switching, not products); optimistic UI with rollback; DRY across both switches.
//
// RULES
//   1. 'use client'. 2. Always restore on error. 3. Ignore taps while busy. 4. Follow initialOn after refresh.
//
// WHY IT IS USED
//   ProductRow (2b) uses it twice per row: once for visibility, once for the marketplace.
//
// PRACTICAL EXAMPLE
//   const vis = useProductSwitch({ initialOn: view.visible, save: (on) => api.updateProduct(id, visibilityBody(on)), onSaved: () => router.refresh() });
//   <ToggleSwitch on={vis.on} busy={vis.busy} onToggle={vis.toggle} /> <p>{vis.error}</p>
//
// DECISIONS
//   - Optimistic: the owner sees the change immediately (feels fast on slow data). Rejected: wait-for-server, which feels broken.
//   - The caller supplies save: keeps the hook reusable for any boolean (status, marketplace, a future "featured").
//
// WHERE USED
//   Step 2b ProductRow. Behaviour checked by a harness (see guide).
//
// TRADEOFFS
//   + Fast-feeling and reusable. - Between the tap and the failure the screen shows the wrong state for a moment.
//
// HOW TO USE
//     const sw = useProductSwitch({ initialOn: product.list_in_marketplace, save: (on) => api.updateProduct(id, { listInMarketplace: on }), onSaved: () => router.refresh() });
//     sw.on, sw.busy, sw.error, sw.toggle
//
// REUSE IN FUTURE PROJECTS
//   (a) Salon app: "Accept online bookings" per service. (b) School app: "Show to parents" per notice. Copy the hook unchanged;
//   only your save function differs. Snippet: useProductSwitch({ initialOn, save: (on) => api.patch(id, { open: on }) }).
//
// WHEN SOMETHING GOES WRONG
//   - Switch stays on after an error: the catch no longer restores it.
//   - Switch does not change after the page refreshes: the effect on initialOn was removed.
//   - Two requests at once: the busy guard was removed.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   on / busy / error = THE SWITCH, "SAVING...", and the failure sentence.
//   useEffect(initialOn) = FOLLOW THE SERVER after the page refreshes.
//   toggle = MOVE IT NOW, SAVE, and put it back if the save fails.
// =============================================================================


'use client';

import { useCallback, useEffect, useState } from 'react';

// useProductSwitch({ initialOn, save, onSaved }): one on/off switch that saves itself.
//   initialOn = what the server says now (true/false)
//   save(next) = async function that stores the new value (throws if it fails)
//   onSaved(next) = optional, called after a successful save (the page refreshes its numbers)
//   Returns { on, busy, error, toggle }.
// The switch moves AT ONCE (optimistic), then goes back and shows a sentence if the save failed.
// Real life: you flip a light switch and the light changes now; if the wire is broken it flicks back.
export function useProductSwitch({ initialOn, save, onSaved }) {
  const [on, setOn] = useState(Boolean(initialOn));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // When the server's answer changes (after the page refreshes), follow it.
  useEffect(() => {
    setOn(Boolean(initialOn));
  }, [initialOn]);

  const toggle = useCallback(async () => {
    // A second tap while saving is ignored, so two requests never fight.
    if (busy) return;
    const next = !on;
    setOn(next);
    setBusy(true);
    setError('');
    try {
      await save(next);
      if (onSaved) onSaved(next);
    } catch (err) {
      // Put the switch back and say why.
      setOn(!next);
      setError(err?.message || 'Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  }, [busy, on, save, onSaved]);

  return { on, busy, error, toggle };
}
