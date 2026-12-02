// =============================================================================
// FILE: apps/web/src/lib/paymentCheckAnswer.js   (Week 30 Day 3, stuck payments: the kind answer to "check my payment")
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/paymentCheckAnswer.md  (its guide, line by line)
//   apps/web/tests/paymentCheckAnswer.test.mjs  (tests every rule in this file)
//   apps/web/src/hooks/useMyOrders.js  (uses answerData to read a server answer correctly, and describeCheck for the orders page)
//   apps/web/src/components/market/WaitingPaymentCheck.js  (the "Check my payment" button and its three answers on an order card)
//   apps/web/src/components/market/MyOrdersView.js  (the card that holds the button)
//   apps/web/src/components/shop/PaymentStatus.js  (the waiting screen that stops its spinner after 75 seconds)
//   apps/web/src/lib/myOrders.js  (classifyOrderStatus: paid, failed or waiting from a server answer)
//   apps/web/src/lib/checkoutApi.js  (checkPayment: asks M-Pesa through our server)
//   apps/api/src/controllers/checkout.controller.js  (the too_soon refusal: one check per order every 5 seconds)
//
// WHY THIS FILE EXISTS
//   A shopper who paid but whose order still says "Waiting for M-Pesa" needs ONE button that asks M-Pesa, and a kind sentence for
//   every possible answer. This file turns whatever the server said into one of six answers with the words to show.
//   It also holds answerData: the small safe step that takes the real data out of a server reply.
//
// WHY IMPORTANT
//   Without a kind answer the shopper taps again and again, or pays twice. Without answerData the orders page misreads every server
//   reply (it was handing the whole { ok, data } envelope to code that expects the data, so it always answered "waiting" and a
//   card could never turn to Paid by itself).
//
// DANGER
//   1. This file only DECIDES words. Only the server, after asking Safaricom, decides that money was paid.
//   2. 'notYet' must always say the payment is safe if the SMS came, and must never invite a second payment.
//   3. Never show a raw server error. Every refusal here becomes one kind sentence.
//
// WHAT IT SOLVES
//   Real life: Amina paid KES 20, got the M-Pesa SMS, and the card still says Waiting for M-Pesa. She taps Check my payment. If M-Pesa
//   already confirmed, the card turns Paid. If not, she reads "M-Pesa has not confirmed yet. If you got the SMS, your payment is safe."
//
// SYSTEM DESIGN
//   Architecture: functional core (pure functions). Layer: lib.
//   Flow: card button -> checkPayment (API -> Safaricom) -> { ok, data } or { ok:false, error } -> describeCheck -> { kind, text } -> card.
//   In: the reply of checkPayment. Out: { kind, text } where kind is paid, failed, notYet, tooSoon, offline or gone.
//   Must never: call the network, read storage, touch React, or decide payment. Scale: pure and tiny. Bad input becomes 'offline'.
//   Where in Rahisisha: buyer side, beside myOrders.js (the order states) and paymentWait.js (the waiting screen's timing).
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell; single source of truth (the words live here); graceful degradation (any odd reply is
//   still a kind sentence); defence in depth (the server limits checks to one per 5 seconds, the card also disables the button).
//
// RULES
//   1. paid / failed / waiting come from classifyOrderStatus (one definition of "paid" for the whole app).
//   2. code too_soon means "wait a few seconds"; not_found means the order is gone; anything else is 'offline'.
//   3. The text for notYet never tells the shopper to pay again.
//
// PRACTICAL EXAMPLE
//   describeCheck({ ok: true, data: { orderStatus: 'created', payment: { status: 'pending' } } })
//     -> { kind: 'notYet', text: 'M-Pesa has not confirmed yet. ...' }
//
// DECISIONS
//   - Six kinds, not two: each one needs different words and a different next step.
//   - answerData lives here so the "unwrap the reply" step is written, and tested, once.
//
// WHERE USED: useMyOrders.js, WaitingPaymentCheck.js.
//
// TRADEOFFS: + easy to reword and test.   - the six kinds are a small convention to remember.
//
// HOW TO USE
//   import { describeCheck, answerData } from '../lib/paymentCheckAnswer';
//   const r = await checkPayment(slug, orderId);
//   const { kind, text } = describeCheck(r);
//
// REUSE IN FUTURE PROJECTS
//   1. Booking app with deposits: "Check my deposit" on a booking card; change the words and the paid rule.
//   2. School fee tracker: "Check my fee payment" on a parent's invoice list.
//   Specific to Rahisisha: M-Pesa wording and the too_soon code. General: "one button, six kind answers".
//   Copy checklist: this file, its test, the card component. First test to run: paymentCheckAnswer.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a card never turns Paid although the shop shows paid. Cause: a server reply used without answerData. Fix: unwrap it.
//   Symptom: wrong wording for a refusal. Cause: the error code is new. Fix: add it in describeCheck.
//
// EXPLAINED PIECE BY PIECE (real life: the shop assistant on the phone to Safaricom)
//   answerData = opening the envelope.  describeCheck = what the assistant tells you after the call.
// =============================================================================

import { classifyOrderStatus } from './myOrders.js';

// answerData(reply): the data inside a server reply, or null when the reply was a refusal or empty.
// Why: checkoutApi returns { ok, data } or { ok:false, error }. Passing the whole envelope to classifyOrderStatus always said "waiting".
// Real life: opening the envelope before reading the letter.
export function answerData(reply) {
  return reply && reply.ok === true && reply.data && typeof reply.data === 'object' ? reply.data : null;
}

// describeCheck(reply): { kind, text } for the shopper. See RULES above.
export function describeCheck(reply) {
  const data = answerData(reply);
  if (data) {
    const verdict = classifyOrderStatus(data);
    if (verdict === 'paid') return { kind: 'paid', text: 'Payment received.' };
    if (verdict === 'failed') {
      return { kind: 'failed', text: 'M-Pesa says this payment did not go through. You can pay again.' };
    }
    if (verdict === 'closed') return { kind: 'gone', text: 'This order was closed by the shop.' };
    return {
      kind: 'notYet',
      text: 'M-Pesa has not confirmed yet. If you got the M-Pesa SMS, your payment is safe. Try again in a minute, or call the shop.',
    };
  }
  const code = reply && reply.error && typeof reply.error.code === 'string' ? reply.error.code : '';
  if (code === 'too_soon') return { kind: 'tooSoon', text: 'Please wait a few seconds, then try again.' };
  if (code === 'not_found') return { kind: 'gone', text: 'We could not find this order any more.' };
  return { kind: 'offline', text: 'Could not check right now. Check your internet and try again.' };
}
