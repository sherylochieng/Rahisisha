// =============================================================================
// FILE: apps/web/src/lib/unconfirmedPayment.js   (Week 30 Day 3, stuck payments: when "waiting" becomes "could not confirm")
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/unconfirmedPayment.md  (its guide, line by line)
//   apps/web/tests/unconfirmedPayment.test.mjs  (tests every rule in this file)
//   apps/web/src/components/market/MyOrdersView.js  (the order card: shows the "Could not confirm" look using this rule)
//   apps/web/src/components/market/UnconfirmedPaymentNote.js  (the message and the shop's contact buttons)
//   apps/web/src/components/market/WaitingPaymentCheck.js  (the Check my payment button; says "again" once unconfirmed)
//   apps/web/src/lib/myOrders.js  (the waiting rows, whenIso, and how long a waiting order is kept)
//
// WHY THIS FILE EXISTS
//   A card that says "Waiting for M-Pesa" for ever leaves the shopper stranded. This file holds the ONE rule that decides when
//   waiting has gone on long enough that the card should stop saying "wait" and tell the shopper what to do.
//
// WHY IMPORTANT
//   Too early and a normal slow payment looks broken. Too late and a stuck shopper loses trust. The number lives here, in one place.
//
// DANGER
//   1. This only changes the WORDS and offers contact buttons. It never marks anything paid or failed; only the server does that.
//   2. A row that is already paid or failed must never become "unconfirmed".
//   3. Odd dates (missing, in the future, not a date) must give "not unconfirmed", never a crash.
//
// WHAT IT SOLVES
//   Real life: Amina paid KES 20 and got the SMS, but the callback was lost. After 5 minutes her card changes from "Waiting for
//   M-Pesa" to "Could not confirm", with the shop's Call and WhatsApp buttons, so she is not left staring at a spinner.
//
// SYSTEM DESIGN
//   Architecture: functional core (pure functions). Layer: lib.
//   Flow: order row (state, whenIso) + now -> isUnconfirmed -> the card draws the calm message and the contact buttons.
//   In: a row and a Date. Out: true or false. Must never read storage, call the network or touch React.
//   Scale: pure arithmetic. Bad input becomes false.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell; single source of truth (5 minutes lives here); graceful degradation.
//
// RULES
//   1. Only a row whose state is 'waiting' can be unconfirmed.
//   2. It is unconfirmed once it is at least UNCONFIRMED_AFTER_MINUTES (5) old.
//   3. Anything we cannot read as a date is not unconfirmed.
//
// PRACTICAL EXAMPLE
//   isUnconfirmed({ state: 'waiting', whenIso: '2026-12-02T08:55:00Z' }, new Date('2026-12-02T09:05:00Z'))  // true
//
// DECISIONS
//   - Time only, not a count of checks: a count would reset when the shopper closes the page; the order's start time does not.
//   - 5 minutes: the M-Pesa request lives about 60 seconds and Safaricom's answer normally comes within a minute or two.
//
// WHERE USED: MyOrdersView.js (Row).
// TRADEOFFS: + one number to tune.   - a payment that is merely slow for 5 minutes also gets the calm message (it is safe to say).
//
// HOW TO USE
//   import { isUnconfirmed } from '../../lib/unconfirmedPayment';
//   const unconfirmed = isUnconfirmed(row, new Date());
//
// REUSE IN FUTURE PROJECTS
//   1. Booking app with deposits: "Could not confirm your deposit" after N minutes. Change the number and the row field.
//   2. School fee tracker: an unpaid invoice that stays "pending" past N minutes shows "Contact the school".
//   Copy checklist: this file, its test. First test to run: unconfirmedPayment.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a card says Could not confirm at once. Cause: the row's whenIso is wrong (an old date). Look at the saved order's createdAt.
//
// EXPLAINED PIECE BY PIECE (real life: the shop assistant's stopwatch)
//   isUnconfirmed = after five minutes of "I'm still waiting for Safaricom", the assistant stops saying "wait" and says "let's phone the shop".
// =============================================================================

// After this many minutes of "waiting", the card stops saying wait.
export const UNCONFIRMED_AFTER_MINUTES = 5;

// isUnconfirmed(row, now): true when a waiting order is old enough that we should offer the shop's contacts.
// Real life: waiting 6 minutes -> true; waiting 2 minutes -> false; paid at any age -> false.
export function isUnconfirmed(row, now = new Date()) {
  if (!row || row.state !== 'waiting') return false;
  const started = Date.parse(row.whenIso);
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!Number.isFinite(started) || !Number.isFinite(nowMs)) return false;
  return nowMs - started >= UNCONFIRMED_AFTER_MINUTES * 60 * 1000;
}
