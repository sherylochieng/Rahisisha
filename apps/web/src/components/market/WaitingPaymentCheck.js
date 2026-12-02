// =============================================================================
// FILE: apps/web/src/components/market/WaitingPaymentCheck.js   (Week 30 Day 3, stuck payments: "Check my payment" on an order card)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/market/WaitingPaymentCheck.md  (its guide, line by line)
//   apps/web/src/hooks/useMyOrders.js  (askMpesaForOrder: asks M-Pesa through our server and records the result)
//   apps/web/src/lib/paymentCheckAnswer.js  (the six kind answers: paid, failed, notYet, tooSoon, offline, gone)
//   apps/web/tests/paymentCheckAnswer.test.mjs  (tests those answers)
//   apps/web/src/components/market/MyOrdersView.js  (the order card that holds this button; the shop's orders tab uses the same card)
//   apps/web/src/lib/unconfirmedPayment.js  (after 5 minutes the card passes again=true: the label says Check my payment again)
//   apps/web/src/components/shop/PaymentStatus.js  (the payment screen the "Open payment screen" link goes to)
//   apps/api/src/controllers/checkout.controller.js  (check-payment: asks Safaricom, one check per order every 5 seconds)
//
// WHY THIS FILE EXISTS
//   An order card that says "Waiting for M-Pesa" had no way to ask M-Pesa. A shopper who paid, but whose callback was lost, could be
//   stuck on that card for ever. This is the one button and the kind answers under it.
//
// WHY IMPORTANT
//   It is the shopper's way out of a stuck payment, and it stops them paying twice by saying, every time, that the payment is safe
//   if they got the M-Pesa SMS.
//
// DANGER
//   1. The button only ASKS. Only the server, after asking Safaricom, decides that money was paid.
//   2. It must never invite a second payment while the answer is "not confirmed yet".
//   3. Never show a raw server error: describeCheck turns every refusal into one kind sentence.
//
// WHAT IT SOLVES
//   Real life: Amina paid KES 20, got the SMS, and the card says Waiting for M-Pesa. She taps Check my payment. The card turns Paid, or
//   she reads "M-Pesa has not confirmed yet. If you got the SMS, your payment is safe." and knows what to do.
//
// SYSTEM DESIGN
//   Layer: component (thin shell). Flow: card -> WaitingPaymentCheck -> askMpesaForOrder -> checkPayment -> API -> Safaricom.
//   In: the order row. Out: markup. When M-Pesa confirms, the saved lists change and every order list redraws the card as Paid.
//   Must never: decide payment or call the network itself (the hook does). Scale: one button per waiting card; the server allows one
//   check per order every 5 seconds, and the button is disabled while a check runs.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns; DRY (the marketplace orders page and a shop's orders tab share the card, so they share this button);
//   defence in depth (button disabled while checking, and the server rate limit).
//
// RULES
//   1. 'use client' at the top. 2. role="status" on the answer line. 3. Brand colours only. 4. The note goes away when the card turns Paid.
//
// PRACTICAL EXAMPLE
//   {row.state === 'waiting' && <WaitingPaymentCheck row={row} />}
//
// DECISIONS
//   - A secondary "Open payment screen" link instead of making the whole card a link: the card also holds other buttons and links, and a
//     whole-card link makes taps on those go to the wrong place.
//
// WHERE USED: MyOrdersView.js (Row, shared by the marketplace orders page and the shop's orders tab).
//
// TRADEOFFS: + one button solves the stuck card.   - one more server call per tap (limited to one per 5 seconds per order).
//
// HOW TO USE
//   import WaitingPaymentCheck from './WaitingPaymentCheck';
//   <WaitingPaymentCheck row={row} />   // row needs orderId, slug and shopName
//
// REUSE IN FUTURE PROJECTS
//   1. Booking app with deposits: a Check my deposit button on a waiting booking card. Swap askMpesaForOrder for your check call.
//   2. School fee tracker: a Check my payment button on an unpaid invoice row.
//   Copy checklist: this file, paymentCheckAnswer.js, the hook function, the test. First test to run: paymentCheckAnswer.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the button does nothing visible. Cause: the order is no longer in the saved waiting list (old order), the note says so.
//   Symptom: always "Could not check right now". Cause: no internet or the API is down; check the API address and the network tab.
//
// EXPLAINED PIECE BY PIECE (real life: the shop assistant)
//   The button is the shopper asking the assistant to phone Safaricom. The line under it is what the assistant says back.
// =============================================================================
'use client';

import Link from 'next/link';
import { useState } from 'react';

import { askMpesaForOrder } from '../../hooks/useMyOrders';

// How each kind of answer is coloured (words come from paymentCheckAnswer.js).
const NOTE_LOOK = {
  paid: 'bg-green-50 text-green-800',
  failed: 'bg-red-50 text-red-700',
  notYet: 'bg-slate-50 text-slate-600',
  tooSoon: 'bg-slate-50 text-slate-600',
  gone: 'bg-slate-50 text-slate-600',
  offline: 'bg-red-50 text-red-700',
};

// (again) true once the card is unconfirmed: the label says Check my payment again.
export default function WaitingPaymentCheck({ row, again = false }) {
  // True while M-Pesa is being asked, so a second tap does nothing.
  const [busy, setBusy] = useState(false);
  // The kind answer under the button, or null before the first tap.
  const [note, setNote] = useState(null);
  const shopHref = `/shop/${encodeURIComponent(row.slug)}`;

  // The tap. Ask M-Pesa through our server, then show the answer. A paid answer also updates the saved lists, so the card redraws as Paid.
  async function check() {
    if (busy) return;
    setBusy(true);
    setNote(null);
    const answer = await askMpesaForOrder(row.orderId);
    setNote(answer);
    setBusy(false);
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={check}
        disabled={busy}
        className="block w-full rounded-lg bg-brand-orange px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-brand-orange-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {busy ? 'Checking with M-Pesa…' : (again ? 'Check my payment again' : 'Check my payment')}
      </button>
      {note && (
        <p role="status" className={`mt-2 rounded-lg px-3 py-2 text-xs leading-relaxed ${NOTE_LOOK[note.kind] || NOTE_LOOK.notYet}`}>
          {note.text}
        </p>
      )}
      <Link href={`${shopHref}/checkout`} className="mt-2 block text-center text-xs text-orange-700 hover:underline">
        Open payment screen
      </Link>
    </div>
  );
}
