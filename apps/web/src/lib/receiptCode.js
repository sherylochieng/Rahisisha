// =============================================================================
// FILE: apps/web/src/lib/receiptCode.js   (Week 30 Day 3, receipt page: the M-Pesa code)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/receiptCode.md  (its guide, line by line)
//   apps/web/tests/receiptCode.test.mjs  (tests every rule in this file)
//   apps/web/src/hooks/useReceiptCode.js  (the hook that asks the server again and keeps the state)
//   apps/web/src/components/shop/ReceiptCodeBox.js  (draws the four looks this file decides)
//   apps/web/src/components/shop/PaymentStatus.js  (PaidView: the receipt page that uses the box)
//   apps/api/src/services/receiptBackfill.service.js  (the server side: saves the code when a late callback arrives)
//
// WHY THIS FILE EXISTS
//   The receipt page can have the M-Pesa code, or not have it yet. The rules for "which look do we show?" and "is this a
//   real code?" live here, in one place, as plain functions that a test can check without a browser.
//
// WHY IMPORTANT
//   If the rule is wrong the shopper sees an empty box or a broken pill: no proof of payment, or a button that never goes
//   away. The page also must never show a made-up value as a code.
//
// DANGER
//   1. This file only DECIDES what to draw. It never decides that money was paid; only the server does that.
//   2. cleanReceipt is a safety filter: anything that is not letters and numbers of a sensible length is treated as "no code".
//      Never show a raw server value without it.
//   3. After a failed tap the look is "sms" (no button). Do not add a second button there: a shopper who taps again and again
//      gets nothing new, and thinks the payment failed.
//
// WHAT IT SOLVES
//   Real life: Amina's shopper pays and the screen confirms in 15 seconds. The code comes a few seconds later. At first the
//   page shows a small "Get my M-Pesa code" pill. When the code arrives the pill becomes the code box. If it never arrives,
//   one calm line says the code is in the M-Pesa SMS.
//
// SYSTEM DESIGN
//   Architecture: functional core (pure functions); the hook and component are the shell. Layer: lib.
//   Flow: server order status -> useReceiptCode -> receiptView(receipt, phase) -> ReceiptCodeBox draws code | pill | looking | sms.
//   In: a text (or null) and a phase word. Out: a clean code string or a look word. Must never touch the network, storage or React.
//   Scaling: pure and tiny; 1 shop or 10,000 shops cost the same. Bad input (null, numbers, long text) becomes "no code".
//   Where it sits in Rahisisha: buyer side, receipt page, next to paymentWait.js (the waiting screen's own rules).
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell; single source of truth (the 20-second number lives here); graceful degradation
//   (no code is still a calm page); defence in depth (the server validates the code too).
//
// RULES
//   1. A real code is 6 to 20 letters and numbers (the same rule the server uses).
//   2. If we have a real code the look is always "code".
//   3. No code, nothing tried yet: "pill". While asking: "looking". After the shopper's own tap found nothing: "sms".
//   4. The page asks once by itself after 20 seconds (RECEIPT_AUTO_TRY_SECONDS).
//
// PRACTICAL EXAMPLE
//   receiptView('QGH7XYZ123', 'idle')  -> 'code'
//   receiptView(null, 'idle')          -> 'pill'
//   receiptView(null, 'looking')       -> 'looking'
//   receiptView(null, 'gaveUp')        -> 'sms'
//
// DECISIONS
//   - Four looks, not five: there is no "Try again" look. A button after a failed tap would be a loop with no way out.
//   - The auto try is silent: it never changes the look to "looking", so the page does not flicker for a shopper who did nothing.
//
// WHERE USED: useReceiptCode.js (the phase), ReceiptCodeBox.js (the look).
//
// TRADEOFFS
//   + Easy to test, easy to change the wording or timing later.   - The phase words are a tiny convention to remember.
//
// HOW TO USE
//   import { receiptView, cleanReceipt, RECEIPT_AUTO_TRY_SECONDS } from '../../lib/receiptCode';
//   const look = receiptView(serverReceipt, phase);
//
// REUSE IN FUTURE PROJECTS
//   1. Booking app with deposits: a "booking reference" that arrives a few seconds after the confirmation. Copy this file, rename
//      cleanReceipt's pattern to your reference format, keep the four looks.
//   2. School fee tracker: the bank's transaction code that arrives after the parent's payment screen. Same four looks.
//   Specific to Rahisisha: the M-Pesa code shape and the 20 seconds. General: "show it if you have it, one quiet way to ask, one
//   calm fallback". Copy checklist: this file, its test, then the hook and the box. First test to run: receiptCode.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a code that looks fine is not shown. Cause: cleanReceipt refused it (spaces, symbols, shorter than 6 or longer than 20).
//   Where to look: the value in the server answer (payment.receipt). Fix: the server value, not this file.
//
// EXPLAINED PIECE BY PIECE (real life: the cashier and the printed slip)
//   cleanReceipt = the cashier checks the slip really is an M-Pesa code before stapling it to the receipt.
//   receiptView  = she decides: show the slip, show "slip coming", show "asking", or write "it is in your SMS".
// =============================================================================

// The page asks the server once by itself this many seconds after the receipt page opens, if the code is still missing.
// Real life: a callback usually arrives within a few seconds, so 20 seconds catches most of them without any tap.
export const RECEIPT_AUTO_TRY_SECONDS = 20;

// cleanReceipt(value): returns the code (upper case, trimmed) when it looks like a real M-Pesa code, else ''.
// Why: the server rule is 6 to 20 letters and numbers. Danger: showing odd text as a "code". Real life: 'qgh7xyz123 ' -> 'QGH7XYZ123'.
export function cleanReceipt(value) {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  return /^[A-Za-z0-9]{6,20}$/.test(text) ? text.toUpperCase() : '';
}

// receiptView(receipt, phase): which of the four looks to draw.
// phase is 'idle' (nothing asked yet), 'looking' (the shopper tapped and we are asking) or 'gaveUp' (the shopper's tap found nothing).
// Real life: no code and the shopper has not tapped -> the small pill. After a failed tap -> the calm line, no button.
export function receiptView(receipt, phase) {
  if (cleanReceipt(receipt)) return 'code';
  if (phase === 'looking') return 'looking';
  if (phase === 'gaveUp') return 'sms';
  return 'pill';
}
