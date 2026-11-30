'use client';

// =============================================================================
// FILE: apps/web/src/components/shop/ChangeNumberForm.js   (Week 30 Day 3, payment screen: a way out of "waiting")
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/ChangeNumberForm.md  (its guide, line by line)
//   apps/web/src/components/shop/PaymentStatus.js  (shows this form on the waiting screen and on the failed screen)
//   apps/web/src/components/shop/CheckoutForm.js  (checkPhone and prettyPhone: the ONE phone rule, reused here)
//   apps/web/src/lib/paymentWait.js  (describePayError: the kind sentence for every refusal)
//   apps/web/src/lib/checkoutApi.js  (startPayment: the call PaymentStatus makes with the new number)
//   apps/api/src/controllers/checkout.controller.js  (the till: cleans the number again, refuses a double prompt)
//
// WHY THIS FILE EXISTS
//   One small form: "Send the M-Pesa request to a different number". It is the shopper's way out when the prompt never arrives
//   or the phone has no money. It is used on BOTH the waiting screen and the failed screen, so it lives once, here.
//
// WHY IMPORTANT
//   Before this, a shopper with a wrong number could only leave the page. A shopper who leaves does not buy. This form keeps the
//   same order and the same basket and only changes where the prompt goes.
//
// DANGER
//   1. The form never decides that a second prompt is allowed. It asks the parent, which asks the till. The till refuses while the
//      first request may still be paid (that refusal protects the shopper from paying twice). The form only DISPLAYS that answer.
//   2. The number is private. It is never written to the console, the address bar or storage by this form.
//   3. Disable the button while sending, or a double tap sends two requests.
//
// WHAT IT SOLVES
//   Real life: Amina typed 0712 345 67 by mistake. After 20 seconds the screen says "Didn't get the request?" She taps "Send to
//   a different number", types her real number, taps Send, and the prompt arrives. Same order, same total, no starting over.
//
// SYSTEM DESIGN
//   Architecture: thin client component (state for the box and the message only); rules live in lib and in CheckoutForm.
//   Layer: component.
//   Flow: shopper types -> checkPhone (clean + check) -> onSend(msisdn) [PaymentStatus.handleSendToNumber]
//         -> startPayment(slug, orderId, msisdn) -> API (/pay) -> answer -> describePayError -> one sentence under the box.
//   In: onSend(msisdn) that returns { ok: true } or { ok: false, error }; optional startOpen. Out: draws a form.
//   Must never: call the network itself, mark anything paid, or keep the number.
//   Scaling: purely local; 10,000 shops make no difference. Bad input: checkPhone refuses it before any call is made.
//   Where it sits in Rahisisha: the buyer checkout, inside PaymentStatus.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns (the form draws and validates; the screen above owns the payment); DRY (one phone rule, one
//   refusal wording); defence in depth (the form checks the number, the till checks it again and also refuses double prompts).
//
// RULES
//   1. The box is hidden behind a button, so it does not crowd a screen where most shoppers just wait.
//   2. The number is checked with the same rule as the checkout form (checkPhone) before anything is sent.
//   3. While sending, the button is disabled and says "Sending...".
//   4. On success the form closes and clears itself (the screen above shows the new waiting state).
//   5. On refusal the sentence from describePayError stays under the box, in navy for information and red for an error.
//
// DECISIONS
//   Alternative: send the number through the old "Use a different number" link (it builds a NEW order). Rejected: a new order
//   would hold the stock twice. Here the same order is reused.
//   Alternative: a modal. Rejected: on a phone a plain box under the buttons is easier and cannot get lost behind the keyboard.
//
// WHERE USED
//   PaymentStatus.js (WaitingView and FailedView).
//
// TRADEOFFS
//   Gain: one form, two screens; no new order. Cost: the number typed here is not saved for next time (CheckoutForm saves the
//   original one). Change it when: shoppers often use the second number again, then remember it.
//
// HOW TO USE
//   <ChangeNumberForm
//     onSend={async (msisdn) => {
//       const r = await startPayment(slug, orderId, msisdn);
//       return r.ok ? { ok: true } : { ok: false, error: r.error };
//     }}
//   />
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon deposit page: the same "send the prompt to another phone" box when the client pays for a friend.
//   Example 2, a school fees app: a parent pays from another parent's M-Pesa. Copy this file and CheckoutForm's checkPhone
//   (or move checkPhone to a lib file), keep onSend as the only link to the network.
//   Rahisisha specific: the M-Pesa wording and the Kenyan number rule. General: the open/send/refuse pattern.
//   Copy checklist: this file, paymentWait.js (describePayError), the phone rule. First test: type "123" and see the refusal
//   without any network call.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: nothing happens when I tap Send. Cause: the number failed the check (a red line shows), or the button is still in
//   "Sending...". Symptom: it says "still active". Cause: that is the till protecting you; wait a minute or tap "I've paid,
//   check my payment". Symptom: the form stays open after success. Cause: onSend did not return { ok: true }.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   open / number / sending / note: what the box remembers. handleSubmit: check the number, ask the parent to send, show the
//   answer. The button row at the bottom: "Send to a different number" opens the box; "Send request" sends; "Cancel" closes it.
// =============================================================================

import { useState } from 'react';

// ONE phone rule for the whole checkout (the same function the checkout form uses), so the rule lives in one place.
import { checkPhone } from './CheckoutForm';
// One kind sentence for every refusal, and whether it is information or an error.
import { describePayError } from '../../lib/paymentWait';

export default function ChangeNumberForm({ onSend, startOpen = false }) {
  // Is the box open? It starts closed so most shoppers just see one calm button.
  const [open, setOpen] = useState(startOpen);
  // What the shopper typed.
  const [number, setNumber] = useState('');
  // True while the request is on its way (blocks a double tap).
  const [sending, setSending] = useState(false);
  // The sentence under the box: { kind: 'info' | 'error', text } or null.
  const [note, setNote] = useState(null);

  // handleSubmit: runs when the shopper taps "Send request" (or presses Enter).
  // Real life: the cashier reads the new number back, checks it looks right, then presses the button.
  async function handleSubmit(event) {
    event.preventDefault();
    // A double tap does nothing.
    if (sending) return;

    // Check the number BEFORE any call, so a typo never reaches the till.
    const checked = checkPhone(number);
    if (!checked.ok) {
      setNote({ kind: 'error', text: checked.message });
      return;
    }

    setSending(true);
    setNote(null);
    // The parent sends it (PaymentStatus -> startPayment) and tells us what happened.
    const result = await onSend(checked.msisdn);
    setSending(false);

    if (result && result.ok) {
      // Sent. Close and clear; the screen above now shows the new waiting state.
      setOpen(false);
      setNumber('');
      return;
    }
    // Refused: show the kind sentence and keep the box open so the shopper can fix it or wait.
    setNote(describePayError(result && result.error));
  }

  // Closed: one calm button.
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-12 w-full rounded-lg border-2 border-brand-navy text-base font-bold text-brand-navy transition hover:bg-gray-50 active:scale-95"
      >
        Send to a different number
      </button>
    );
  }

  // Open: the number box, the send button and a way to close it.
  return (
    <form onSubmit={handleSubmit} className="text-left" noValidate>
      <label htmlFor="change-number" className="block text-sm font-medium text-gray-700">
        New M-Pesa phone number
      </label>
      <input
        id="change-number"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="0712 345 678"
        value={number}
        onChange={(e) => setNumber(e.target.value)}
        maxLength={20}
        disabled={sending}
        className="mt-1 h-12 w-full rounded-lg border border-gray-300 px-3 text-base text-brand-navy outline-none focus:border-brand-navy focus:ring-1 focus:ring-brand-navy"
      />

      {/* The sentence under the box. Information is navy, an error is red. role=alert reads it out for screen readers. */}
      {note && (
        <p
          role={note.kind === 'error' ? 'alert' : 'status'}
          className={`mt-2 text-sm ${note.kind === 'error' ? 'text-red-600' : 'text-brand-navy'}`}
        >
          {note.text}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="mt-3 h-12 w-full rounded-lg bg-brand-orange text-base font-bold text-white transition hover:bg-brand-orange-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {sending ? 'Sending…' : 'Send request'}
      </button>
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          setNote(null);
        }}
        disabled={sending}
        className="mt-2 block w-full text-center text-sm text-gray-600 underline hover:text-brand-navy"
      >
        Cancel
      </button>
    </form>
  );
}
