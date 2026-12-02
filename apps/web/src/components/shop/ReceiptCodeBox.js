// =============================================================================
// FILE: apps/web/src/components/shop/ReceiptCodeBox.js   (Week 30 Day 3, receipt page: the M-Pesa code)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/ReceiptCodeBox.md  (its guide, line by line)
//   apps/web/src/hooks/useReceiptCode.js  (keeps the code and asks the server again)
//   apps/web/src/lib/receiptCode.js  (decides which of the four looks to draw)
//   apps/web/tests/receiptCode.test.mjs  (tests the rules this component draws)
//   apps/web/src/components/shop/PaymentStatus.js  (PaidView: puts this box in the top card of the receipt page)
//
// WHY THIS FILE EXISTS
//   Draws the M-Pesa code on the receipt page in four looks: the dashed orange code box, a thin "Get my M-Pesa code" pill, a
//   quiet "Getting your code…" line, and one calm line that says the code is in the M-Pesa SMS.
//
// WHY IMPORTANT
//   The code is the shopper's proof of payment. The page must show it when we have it, and must never leave the shopper stuck
//   when we do not.
//
// DANGER
//   1. Never add a button to the calm line (the "sms" look): a shopper tapping again and again gets nothing and thinks the
//      payment failed.
//   2. The text says the code is in the M-Pesa SMS. It must stay true: M-Pesa always sends one.
//   3. It draws only a cleaned code (receiptCode.js), never a raw server value.
//
// WHAT IT SOLVES
//   Real life: payment confirmed, code not yet saved. The shopper sees a small orange pill. One tap and the code appears, or one
//   calm sentence tells her where else the code is.
//
// SYSTEM DESIGN
//   Layer: component (thin shell). Flow: PaidView -> ReceiptCodeBox -> useReceiptCode -> API. In: slug, orderId, receipt (text or
//   null). Out: markup only. Must never: decide the look (receiptCode.js) or call the API itself (the hook).
//   Scale: one small box per receipt page.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns; presentational component over a hook and a pure rule file.
//
// RULES
//   1. 'use client' at the top. 2. role="status" on the quiet lines so screen readers announce them. 3. Tailwind brand colours
//   only (brand-navy, brand-orange). 4. Small and quiet: the pill is thin on purpose.
//
// PRACTICAL EXAMPLE
//   <ReceiptCodeBox slug={slug} orderId={order.orderId} receipt={order.payment?.receipt} />
//
// DECISIONS
//   - Four looks in one component, not four components: they share one spot and one hook.
//   - The pill uses the brand orange outline so it is seen but is far smaller than the code box.
//
// WHERE USED: PaymentStatus.js (PaidView).
//
// TRADEOFFS: + one place for every look.   - the wording is fixed here; change it here only.
//
// HOW TO USE
//   Put it where the receipt code should be. It draws nothing else and needs no other props.
//
// REUSE IN FUTURE PROJECTS
//   1. Booking app: a "booking reference" box with the same four looks. Change the labels and the hook's fetch.
//   2. School fee tracker: "Bank code" with the same calm line. Copy the file, rename the words, keep the structure.
//   Copy checklist: this file, the hook, receiptCode.js, the test. First test to run: receiptCode.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the box is empty. Cause: receipt is not a clean code and the look is "pill" but the page was drawn without the hook's
//   view. Where to look: PaymentStatus.js PaidView. Fix: pass the same slug, orderId and receipt.
//
// EXPLAINED PIECE BY PIECE (real life: the slip holder at the till)
//   code box = the slip pinned up.  pill = a small "ask for the slip" tag.  looking = "one moment".  sms = "your slip is also in your SMS".
// =============================================================================
'use client';

import { useReceiptCode } from '../../hooks/useReceiptCode';

export default function ReceiptCodeBox({ slug, orderId, receipt }) {
  // The code, the look to draw, and the tap handler.
  const { code, view, tap } = useReceiptCode(slug, orderId, receipt);

  // LOOK 1: we have the code. The dashed orange box the shopper can screenshot.
  if (view === 'code') {
    return (
      <div className="mx-auto mt-5 max-w-xs rounded-xl border-[1.5px] border-dashed border-brand-orange bg-gray-50 p-3">
        <p className="text-xs text-gray-500">M-Pesa receipt number</p>
        <p className="mt-1 font-mono text-xl font-bold tracking-widest text-brand-navy">{code}</p>
        <p className="mt-1 text-[11px] text-gray-400">Screenshot this if you need to show it</p>
      </div>
    );
  }

  // LOOK 3: the shopper tapped and we are asking. Quiet, no button.
  if (view === 'looking') {
    return (
      <p role="status" className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1 text-xs text-gray-600">
        <i className="ti ti-loader-2 animate-spin" aria-hidden="true" />
        Getting your code…
      </p>
    );
  }

  // LOOK 4: the tap found nothing. One calm line, and NO button (see DANGER 1).
  if (view === 'sms') {
    return (
      <p role="status" className="mx-auto mt-4 max-w-xs rounded-lg bg-gray-50 px-3 py-2 text-xs leading-relaxed text-gray-600">
        Your payment is safe. Your M-Pesa code is in the SMS from M-Pesa. The shop can see your order is paid.
      </p>
    );
  }

  // LOOK 2 (the default when the code is missing): the thin pill.
  return (
    <button
      type="button"
      onClick={tap}
      className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-brand-orange px-3 py-1 text-xs font-medium text-orange-700 transition hover:bg-orange-50 active:scale-95"
    >
      <i className="ti ti-refresh" aria-hidden="true" />
      Get my M-Pesa code
    </button>
  );
}
