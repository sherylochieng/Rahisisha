// FILE: apps/web/src/lib/orderSteps.js
// RELATED FILES:
// - apps/web/docs/src/lib/orderSteps.md : the guide for this file
// - apps/web/tests/orderSteps.test.mjs : tests that pin every rule below
// - apps/web/src/components/shop/OrderTracker.js : draws the four-step tracker from these rules
// - apps/web/src/components/market/MyOrdersView.js : status pill + mini progress bar on each order
// - apps/web/src/lib/orderProgress.js : groups orders using isAwaitingDelivery / isDelivered
// - apps/web/src/components/owner/OrderActions.js : owner status buttons use nextStepsFor
// - apps/api/src/controllers/orders.controller.js : the API STATUS_TRANSITIONS this mirrors
//
// =============================================================================
// WHY THIS FILE EXISTS
// =============================================================================
// After a shopper pays, the order walks through four steps: Paid, Packed, Sent,
// Delivered. Three different screens (receipt, orders page, owner screen) need to
// say the same thing about those steps. This file is the ONE place that knows the
// steps, their order, their words and which button the owner may press next.
//
// WHY IMPORTANT
// =============================================================================
// If each screen had its own list, the receipt could say "Sent" while the orders
// page said "On the way". One list, one wording, one set of rules.
//
// DANGER
// =============================================================================
// - If the step order here differs from the API's STATUS_TRANSITIONS, the owner
//   would see a button the API refuses (409) and think the app is broken.
// - A wrong "isDelivered" would move an order into the wrong section on the
//   shopper's orders page. Nothing is lost, but the shopper is confused.
//
// WHAT IT SOLVES
// =============================================================================
// Real life: Amina packs Wanjiru's dress. Wanjiru opens her receipt and sees
// "Step 2 of 4: Packed" with two filled bars. Same words on her orders page.
//
// SYSTEM DESIGN
// =============================================================================
// Architecture: functional core (pure lib), no React, no network.
// Layer: lib.   Flow:
//   API status string -> [orderSteps.js] -> OrderTracker / MyOrdersView / OrderActions
// In: a status text such as 'paid'. Out: numbers, words, booleans, lists.
// Must never: call the API, read localStorage, or draw anything.
// Scaling: pure functions on short strings, same cost for 1 shop or 10,000 shops.
// Bad input: unknown or missing status is treated as 'paid' (the safe first step).
// Neighbours: orderProgress.js (applies lookup answers), deliveryMessage.js.
//
// SYSTEM DESIGN PRINCIPLE
// =============================================================================
// Single source of truth (one STEPS list), functional core / imperative shell
// (rules here, screens elsewhere), DRY (no screen repeats the words).
//
// RULES
// =============================================================================
// - Exactly four steps, in this order: paid, packed, sent, delivered.
// - Anything else (cancelled, created, junk) is NOT on the tracker; it maps to step 0 'paid'.
// - Owner moves: paid -> packed; packed -> sent or delivered (customer collected);
//   sent -> delivered; delivered -> nothing. Paid -> delivered is NOT allowed (API 409).
//
// WHY IT IS USED / DECISIONS
// =============================================================================
// Alternative: store step numbers in the database. Rejected: the API already has
// the status words, so we only translate them to numbers here for drawing.
//
// WHERE USED: see RELATED FILES.
//
// TRADEOFFS
// =============================================================================
// + One place to change a word ("Sent" -> "On the way").
// - A fifth step later (e.g. "Out for delivery") means changing STEPS, the API
//   transitions and the tests together.
//
// HOW TO USE
// =============================================================================
//   import { stepIndex, stepWords, progressSegments, nextStepsFor } from '../lib/orderSteps';
//   stepIndex('packed');          // 1
//   stepWords('packed');          // 'Step 2 of 4: Packed'
//   progressSegments('sent');     // [true, true, true, false]
//   nextStepsFor('packed');       // [{ status:'sent', label:'Mark as sent' }, { status:'delivered', label:'Customer collected from the shop' }]
//
// REUSE IN FUTURE PROJECTS
// =============================================================================
// 1. Salon booking app: STEPS = booked, confirmed, arrived, done. Copy this file,
//    rename the list, update the API transitions, run the tests.
// 2. Farm produce marketplace: STEPS = paid, picked, on truck, received.
// Checklist: copy orderSteps.js + orderSteps.test.mjs, edit STEPS and NEXT_MOVES,
// run `npm test`. Rahisisha-specific: the words are about shops and delivery.
// General: the idea of a list of steps with a pure "what comes next" table.
//
// WHEN SOMETHING GOES WRONG
// =============================================================================
// - Symptom: owner button gives "not allowed" (409). Cause: NEXT_MOVES differs from
//   API STATUS_TRANSITIONS. Fix: align them, run orderSteps.test.mjs.
// - Symptom: receipt shows Step 1 for a packed order. Cause: the status text was
//   not lowercase or had spaces; stepIndex lowercases and trims, check the source.
//
// EXPLAINED PIECE BY PIECE (simple words)
// - STEPS: the four boxes on the tracker, in order.
// - stepIndex: "which box is this order on?" as a number 0..3.
// - stepLabel / stepWords: the words for that box.
// - progressSegments: four true/false flags for the little progress bar.
// - isAwaitingDelivery / isDelivered: which section of the orders page it belongs in.
// - nextStepsFor: which buttons the owner sees.
// =============================================================================

// STEPS: the four steps in order. `status` is the API word, `label` is what people read.
// Real life: the owner screen button "Mark as sent" writes status 'sent'.
export const STEPS = [
  { status: 'paid', label: 'Paid' },
  { status: 'packed', label: 'Packed' },
  { status: 'sent', label: 'Sent' },
  { status: 'delivered', label: 'Delivered' },
];

// How many steps there are, so "Step n of 4" never hard-codes the 4 in two places.
export const STEP_COUNT = STEPS.length;

// clean(status): lowercase trimmed text, or '' for anything that is not text.
// Example: ' Packed ' -> 'packed'. Guards against odd data in storage or the network.
function clean(status) {
  return typeof status === 'string' ? status.trim().toLowerCase() : '';
}

// stepIndex(status) -> 0..3. Unknown status falls back to 0 (Paid), the safe first step.
// Example: stepIndex('sent') -> 2; stepIndex('cancelled') -> 0.
export function stepIndex(status) {
  const i = STEPS.findIndex((s) => s.status === clean(status));
  return i === -1 ? 0 : i;
}

// stepLabel(status) -> 'Paid' | 'Packed' | 'Sent' | 'Delivered'.
// Example: stepLabel('delivered') -> 'Delivered'.
export function stepLabel(status) {
  return STEPS[stepIndex(status)].label;
}

// stepWords(status) -> the caption under the tracker.
// Example: stepWords('packed') -> 'Step 2 of 4: Packed'.
export function stepWords(status) {
  return `Step ${stepIndex(status) + 1} of ${STEP_COUNT}: ${stepLabel(status)}`;
}

// progressSegments(status) -> four booleans, true for every step reached.
// Example: progressSegments('packed') -> [true, true, false, false].
export function progressSegments(status) {
  const at = stepIndex(status);
  return STEPS.map((_, i) => i <= at);
}

// isDelivered(status): the order reached the last step.
export function isDelivered(status) {
  return clean(status) === 'delivered';
}

// isAwaitingDelivery(status): paid, packed or sent, i.e. the shopper is still waiting.
// Example: 'sent' -> true, 'delivered' -> false, 'cancelled' -> false.
export function isAwaitingDelivery(status) {
  return ['paid', 'packed', 'sent'].includes(clean(status));
}

// NEXT_MOVES: what the owner may do from each status. Mirrors the API's STATUS_TRANSITIONS
// (without cancel, which has no screen yet). Real life: from 'packed' the owner can send it
// OR mark it delivered when the customer collected it from the shop.
const NEXT_MOVES = {
  paid: [{ status: 'packed', label: 'Mark as packed' }],
  packed: [
    { status: 'sent', label: 'Mark as sent' },
    { status: 'delivered', label: 'Customer collected from the shop' },
  ],
  sent: [{ status: 'delivered', label: 'Mark as delivered' }],
  delivered: [],
};

// nextStepsFor(status) -> list of buttons (a fresh copy). Unknown status gives [].
// Example: nextStepsFor('paid') -> [{ status:'packed', label:'Mark as packed' }].
export function nextStepsFor(status) {
  const moves = NEXT_MOVES[clean(status)];
  return moves ? moves.map((m) => ({ ...m })) : [];
}
