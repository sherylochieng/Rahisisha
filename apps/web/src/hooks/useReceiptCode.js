// =============================================================================
// FILE: apps/web/src/hooks/useReceiptCode.js   (Week 30 Day 3, receipt page: the M-Pesa code)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useReceiptCode.md  (its guide, line by line)
//   apps/web/src/lib/receiptCode.js  (the pure rules: cleanReceipt, receiptView, the 20 seconds)
//   apps/web/tests/receiptCode.test.mjs  (tests those rules)
//   apps/web/src/lib/checkoutApi.js  (fetchOrderStatus: the one call this hook makes)
//   apps/web/src/components/shop/ReceiptCodeBox.js  (the component that uses this hook)
//   apps/web/src/components/shop/PaymentStatus.js  (PaidView, the receipt page that holds the box)
//   apps/api/src/controllers/checkout.controller.js  (the order status the hook asks for: payment.receipt)
//   apps/api/src/services/receiptBackfill.service.js  (why the code can arrive AFTER the page shows "Payment received")
//
// WHY THIS FILE EXISTS
//   The receipt page can open before the M-Pesa code is saved on the server. This hook keeps the code, asks the server again
//   once by itself after 20 seconds, and again when the shopper taps the small pill, and tells the page which look to draw.
//
// WHY IMPORTANT
//   Without it the code would stay missing until the shopper reloaded the page. With it the code appears on its own, and a
//   shopper who needs it has one quiet button.
//
// DANGER
//   1. A timer left running after the page closes would update a page that is gone. The effect cleans it.
//   2. Two asks at once must not overlap (busyRef), or answers could arrive in the wrong order.
//   3. This hook only READS the order. It never marks anything paid and never sends money data.
//   4. A failed ask (no network) must not look like "the code does not exist": an ask that errors goes to the calm line only
//      after the shopper's own tap, never from the silent auto try.
//
// WHAT IT SOLVES
//   Real life: the shopper's screen confirms payment at 15 seconds, the code is not there yet. At 20 seconds the page asks once,
//   quietly. The code is there, so the dashed orange box appears. The shopper never needed to tap.
//
// SYSTEM DESIGN
//   Layer: hook (browser state). Flow: ReceiptCodeBox -> useReceiptCode -> fetchOrderStatus -> API -> payment_attempts.mpesa_reference.
//   In: shop slug, order id, the receipt the page already has. Out: { code, view, tap }.
//   Must never: decide wording (the component) or the look rules (receiptCode.js), or touch money.
//   Scale: one small state and at most two network reads per receipt page. Two taps close together: the second is ignored.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns (rules in lib, behaviour in hook, drawing in component); DRY (any page that shows a receipt code can
//   reuse it); graceful degradation (no code is a calm page, never an error).
//
// RULES
//   1. 'use client' at the top. 2. Always clean the timer. 3. Never overlap two asks. 4. The silent auto try changes nothing on
//   screen unless the code is found. 5. A tap that finds nothing ends in 'gaveUp' (no more buttons).
//
// PRACTICAL EXAMPLE
//   const { code, view, tap } = useReceiptCode(slug, order.orderId, order.payment?.receipt);
//
// DECISIONS
//   - The hook reads the whole order status (the same call the waiting screen uses) rather than a new endpoint: one source of truth.
//   - 'Getting your code…' is shown for at least 0.8 seconds so the shopper sees that the tap did something.
//
// WHERE USED: ReceiptCodeBox.js.
//
// TRADEOFFS
//   + No new API route.   - It downloads the whole order status for one field (a few hundred bytes, only twice at most).
//
// HOW TO USE
//   import { useReceiptCode } from '../../hooks/useReceiptCode';
//   function Box({ slug, order }) {
//     const { code, view, tap } = useReceiptCode(slug, order.orderId, order.payment?.receipt);
//     return view === 'code' ? <b>{code}</b> : <button onClick={tap}>Get my code</button>;
//   }
//
// REUSE IN FUTURE PROJECTS
//   1. Booking app: a booking reference that arrives after the confirmation. Swap fetchOrderStatus for your booking call and the
//      field name, keep the rest. 2. School fee tracker: the bank code for a payment. Same.
//   Copy checklist: this hook, receiptCode.js, its test. First test to run: receiptCode.test.mjs.
//   Ready-to-paste snippet in another project:
//     const { code, view, tap } = useReceiptCode('salon-x', bookingId, booking.reference);
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the pill never turns into the code. Causes: the API never saved the code (the callback did not arrive: look at the
//   Render logs); or the shop slug or order id is wrong (look at the network call). Fix: the server side, not this hook.
//   Symptom: "Getting your code…" never ends. Cause: the ask never answered. The tap ends after the answer or a failure; check the
//   network call in the browser.
//
// EXPLAINED PIECE BY PIECE (real life: asking the cashier for the slip)
//   code  = the slip in your hand.   view = what the counter shows (slip, "ask me", "asking", "it is in your SMS").
//   tap   = you ask the cashier.      auto try = the cashier looks by herself after 20 seconds.
// =============================================================================
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchOrderStatus } from '../lib/checkoutApi';
import { cleanReceipt, receiptView, RECEIPT_AUTO_TRY_SECONDS } from '../lib/receiptCode';

// A short pause so "Getting your code…" is visible even when the answer comes back at once.
const MIN_LOOKING_MS = 800;

// The hook. Returns { code, view, tap }.
export function useReceiptCode(slug, orderId, serverReceipt) {
  // The code we have: the one the page already had (cleaned), or one we found later.
  const [code, setCode] = useState(() => cleanReceipt(serverReceipt));
  // 'idle' | 'looking' | 'gaveUp' (see receiptCode.js).
  const [phase, setPhase] = useState('idle');
  // True while an ask is running, so two asks never overlap.
  const busyRef = useRef(false);
  // True once the page has closed, so a late answer changes nothing.
  const goneRef = useRef(false);

  // The page itself got a newer order (for example the waiting screen refreshed): take its code.
  useEffect(() => {
    const fresh = cleanReceipt(serverReceipt);
    if (fresh) setCode(fresh);
  }, [serverReceipt]);

  // ask(): read the order once. Returns the code it found, or '' (also when the network failed).
  const ask = useCallback(async () => {
    if (busyRef.current) return '';
    busyRef.current = true;
    try {
      const r = await fetchOrderStatus(slug, orderId);
      const found = r.ok ? cleanReceipt(r.data?.payment?.receipt) : '';
      if (found && !goneRef.current) setCode(found);
      return found;
    } finally {
      busyRef.current = false;
    }
  }, [slug, orderId]);

  // Remember that the page has closed, so a late answer changes nothing. Its own effect: it must flip only when the page really
  // closes, not each time the code changes.
  useEffect(() => {
    goneRef.current = false;
    return () => { goneRef.current = true; };
  }, []);

  // The silent auto try: once, after 20 seconds, only while the code is still missing.
  useEffect(() => {
    if (code) return undefined;
    const id = setTimeout(() => { ask(); }, RECEIPT_AUTO_TRY_SECONDS * 1000);
    return () => clearTimeout(id);
  }, [code, ask]);

  // The shopper's own tap. Shows "looking", asks, then either the code appears or the calm line takes over (no more buttons).
  const tap = useCallback(async () => {
    if (busyRef.current || phase === 'looking') return;
    setPhase('looking');
    const [found] = await Promise.all([
      ask(),
      new Promise((resolve) => setTimeout(resolve, MIN_LOOKING_MS)),
    ]);
    if (goneRef.current) return;
    setPhase(found ? 'idle' : 'gaveUp');
  }, [ask, phase]);

  return { code, view: receiptView(code, phase), tap };
}
