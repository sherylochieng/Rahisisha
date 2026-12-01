// =============================================================================
// FILE: apps/web/src/lib/paymentWait.js   (Week 30 Day 3, payment screen: a way out of "waiting")
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/paymentWait.md  (its guide, line by line)
//   apps/web/tests/paymentWait.test.mjs  (tests every rule in this file)
//   apps/web/src/components/shop/PaymentStatus.js  (the payment screen: reads the clock rules from here)
//   apps/web/src/components/shop/ChangeNumberForm.js  (the "send to a different number" form: shows describePayError answers)
//   apps/web/src/lib/checkoutApi.js  (startPayment: where the new number is finally sent)
//   apps/api/src/controllers/checkout.controller.js  (the API that answers payment_in_progress and too_many_attempts)
//   apps/api/src/controllers/payments.controller.js  (the server rule that refuses a second prompt while the first may be paid)
//
// WHY THIS FILE EXISTS
//   The payment screen used to show "Check your phone" and wait for ever. If the M-Pesa prompt never arrived (wrong number, phone
//   off, Safaricom slow) the shopper could not change the number, could not cancel, and no screen ever said "this has expired".
//   This file holds the small rules of that waiting time in ONE place: how long a prompt lives, when to offer help, when to ask
//   M-Pesa by ourselves, and how to say the API's refusals kindly.
//
// WHY IMPORTANT
//   A shopper stuck on a spinner leaves, and the sale is lost. Worse, a shopper who taps "send again" while the first prompt is
//   still alive could pay twice. These rules decide WHEN each button appears and WHAT each refusal means, so the two dangers are
//   handled together.
//
// DANGER
//   1. This file only DECIDES wording and timing. It never decides that money was paid: only the server, after asking Safaricom,
//      decides that. Never use these functions to mark anything paid.
//   2. PROMPT_SECONDS is our estimate of how long a prompt stays on a phone. If it is too short we would say "expired" while the
//      prompt is still alive. That is why the real "can we send another?" decision stays on the SERVER (payment_in_progress), and
//      the screen only explains the answer.
//   3. Never show a raw server error. describePayError turns every error into a short kind sentence.
//
// WHAT IT SOLVES
//   Real life: Amina types a wrong digit. At 0:20 the screen says "Didn't get the M-Pesa request?" and offers a box for another
//   number. At 1:15 the screen asks M-Pesa by itself and, if the request has died, lets her try again, instead of spinning for ever.
//
// SYSTEM DESIGN
//   Architecture: functional core (pure functions); the React screen is the shell. Layer: lib.
//   Flow: PaymentStatus (clock ticks each second) -> waitStage / secondsLeft / shouldAutoCheck -> draws the right buttons.
//         ChangeNumberForm -> startPayment -> API -> describePayError(error) -> one kind sentence on the screen.
//   In: whole seconds (numbers) and error objects like { code, message, details }. Out: strings, numbers, booleans.
//   Must never: call the network, read storage, touch React, or decide payment.
//   Scaling: pure arithmetic, nothing per shop; 1 shop or 10,000 shops costs the same. Bad input (NaN, negative, text) is treated
//   as 0 seconds or as an unknown error, never a crash.
//   Where it sits in Rahisisha: the buyer side of checkout, next to checkoutApi.js (calls) and checkoutErrors.js (stock lines).
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell; single source of truth (the timings live here, not as numbers scattered in the screen);
//   defence in depth (the screen hides buttons by time, the SERVER still refuses a double prompt); graceful degradation (an
//   unknown error still gets a kind sentence).
//
// RULES
//   1. A prompt lives about 60 seconds (PROMPT_SECONDS).
//   2. From 20 seconds on, the screen offers help ("send to a different number").
//   3. At 75 seconds the screen asks M-Pesa once by itself (shouldAutoCheck) so the waiting always ends.
//   4. payment_in_progress is NOT an error for the shopper: it means "the first request is still alive". It is shown as information.
//   5. too_many_attempts shows the server's own sentence (it already says how many minutes).
//
// DECISIONS
//   Alternative: a real "Cancel" button that stops the prompt. Rejected: Safaricom has no way to cancel a prompt once it is on the
//   phone, so a Cancel button would lie. Switching number (after the safe wait) is honest.
//   Alternative: let the screen send a second prompt at once. Rejected: two live prompts can charge the shopper twice; the server
//   refuses it, and this file explains the refusal.
//   Alternative: auto-check every few seconds. Rejected: each check phones Safaricom; one check at 75 seconds is enough.
//
// WHERE USED
//   PaymentStatus.js (timing), ChangeNumberForm.js (the wording of refusals), tests/paymentWait.test.mjs.
//
// TRADEOFFS
//   Gain: one place to tune the timings; screens stay thin; easy to test. Cost: the 60 and 75 are our estimates; on a very slow
//   network a prompt can arrive late. Change them here when real logs show a different typical delay.
//
// HOW TO USE
//   import { waitStage, secondsLeft, formatCountdown, shouldAutoCheck, describePayError } from '../../lib/paymentWait';
//   waitStage(5)            // 'waiting'
//   waitStage(30)           // 'help'
//   waitStage(80)           // 'expired'
//   formatCountdown(18)     // '0:42'  (60 - 18 seconds left)
//   shouldAutoCheck(75, false)  // true, then the screen remembers it did it once
//   describePayError({ code: 'payment_in_progress' }).kind   // 'info'
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a school fees app (M-Pesa paybill): same screen. Copy this file, change PROMPT_SECONDS if your provider prompt
//   lives longer, and keep describePayError for the refusal wording.
//   Example 2, a salon booking app with a deposit by card: rename the codes in describePayError to your provider's codes; the
//   stages (waiting, help, expired) work for any "wait for the customer to approve on their phone" payment.
//   Rahisisha specific: the M-Pesa wording and the two API codes. General: the stage clock and the countdown.
//   Copy checklist: this file, paymentWait.test.mjs, and the matching screen code. First test to run: "waitStage at 20 seconds
//   offers help".
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the help box never appears. Cause: the screen clock is not counting (isWaiting false) or HELP_AFTER_SECONDS was
//   raised. Look at PaymentStatus.js (the waiting clock effect). Symptom: "expired" shows while a prompt is still on the phone.
//   Cause: slow network; raise PROMPT_SECONDS and AUTO_CHECK_AT_SECONDS together. Symptom: a refusal shows English from the server
//   that is too technical. Cause: a new error code; add it to describePayError.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   The three numbers are the clock of a prompt: how long it lives, when we offer help, when we ask M-Pesa ourselves. waitStage
//   says which part of the clock we are in. secondsLeft and formatCountdown make the "0:42" under the spinner. shouldAutoCheck says
//   "ask M-Pesa now, once". describePayError turns the till's refusals into one kind sentence and says whether it is plain
//   information or a real error.
// =============================================================================

// How long an M-Pesa prompt stays on a phone, in seconds. Real life: the cashier holds out the card machine for about a minute,
// then takes it back.
export const PROMPT_SECONDS = 60;

// From this many seconds on, we offer help ("Didn't get the request? Send to a different number").
// Real life: after 20 seconds of silence the cashier asks "is that the right number?".
export const HELP_AFTER_SECONDS = 20;

// At this many seconds we ask M-Pesa once by ourselves, so the waiting always ends (paid, or failed, or "still working").
// A little after PROMPT_SECONDS on purpose: the prompt must be dead before we ask. Real life: the cashier waits a bit past the
// minute, then phones the bank.
export const AUTO_CHECK_AT_SECONDS = 75;

// toSeconds(value): a safe whole number of seconds (anything odd becomes 0).
// Why: the screen clock is a number, but a test or a bug could pass text or a negative; this keeps every function below honest.
const toSeconds = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

// waitStage(sec) -> 'waiting' | 'help' | 'expired'
// What: which part of the prompt's life we are in. 'waiting' = just sent, be patient. 'help' = no answer yet, offer the other
//   number. 'expired' = the prompt has surely died, the screen asks M-Pesa and offers the way out.
// Example: waitStage(5) -> 'waiting'; waitStage(20) -> 'help'; waitStage(75) -> 'expired'.
export function waitStage(sec) {
  const s = toSeconds(sec);
  if (s >= AUTO_CHECK_AT_SECONDS) return 'expired';
  if (s >= HELP_AFTER_SECONDS) return 'help';
  return 'waiting';
}

// secondsLeft(sec) -> whole seconds the prompt probably still lives (never below 0).
// Example: secondsLeft(18) -> 42; secondsLeft(90) -> 0.
export function secondsLeft(sec) {
  return Math.max(0, PROMPT_SECONDS - toSeconds(sec));
}

// formatCountdown(sec) -> 'm:ss' of the seconds left, the way a timer is read.
// Example: formatCountdown(18) -> '0:42'; formatCountdown(0) -> '1:00'; formatCountdown(100) -> '0:00'.
export function formatCountdown(sec) {
  const left = secondsLeft(sec);
  const m = Math.floor(left / 60);
  const s = String(left % 60).padStart(2, '0');
  return `${m}:${s}`;
}

// shouldAutoCheck(sec, alreadyDone) -> true exactly when the screen should ask M-Pesa by itself.
// What: true at or after AUTO_CHECK_AT_SECONDS, and only if it has not done so for this attempt. Doing it once keeps the calls to
//   Safaricom low (the server also limits one check per 5 seconds). The screen resets alreadyDone when a new prompt is sent.
// Example: shouldAutoCheck(74, false) -> false; shouldAutoCheck(75, false) -> true; shouldAutoCheck(80, true) -> false.
export function shouldAutoCheck(sec, alreadyDone) {
  return !alreadyDone && toSeconds(sec) >= AUTO_CHECK_AT_SECONDS;
}

// describePayError(error) -> { kind: 'info' | 'error', text }
// What: one kind sentence for a refusal from startPayment, and whether it is plain information (blue/navy) or a real error (red).
//   payment_in_progress: the first request is still alive: information, with what to do. too_many_attempts: the server's sentence
//   (it already says how many minutes and offers another number). order_not_payable: the server's sentence (already paid, or closed).
//   Anything else: the server's own short sentence, or a safe default. Never shows raw technical text.
// Example: describePayError({ code: 'payment_in_progress' }) -> { kind: 'info', text: 'Your first M-Pesa request is still active...' }
export function describePayError(error) {
  const code = error && typeof error.code === 'string' ? error.code : '';
  const message = error && typeof error.message === 'string' ? error.message.trim() : '';

  if (code === 'payment_in_progress') {
    return {
      kind: 'info',
      text:
        "Your first M-Pesa request is still active, so we can't send another one yet. If you already entered your PIN, tap " +
        '"I\'ve paid, check my payment". If not, wait about a minute and try again.',
    };
  }
  if (code === 'too_many_attempts' && message) return { kind: 'error', text: message };
  if (code === 'order_not_payable' && message) return { kind: 'info', text: message };
  if (message) return { kind: 'error', text: message };
  return { kind: 'error', text: 'Something went wrong. Please try again in a moment.' };
}

// =============================================================================
// (Payment speed) QUIET CHECKS AND THE REAL CLOCK
// =============================================================================
// Why: the screen used to ask M-Pesa for the answer only once, at 75 seconds, and it counted seconds by counting timer ticks. A
// hidden tab (you are on your phone typing the PIN) slows its timers, so both the answer and the clock ran late and the shopper
// stared at a spinner. These rules fix that without changing how the screen looks.

// From this many seconds, the screen starts asking M-Pesa quietly by itself (the shopper sees nothing, only the result).
// Real life: after 15 seconds the cashier already phones the bank to ask "did it go through?".
export const QUIET_CHECK_FIRST_SECONDS = 15;

// Then it asks again this often. The server allows one check per order every 5 seconds and Safaricom has its own limits, so 10
// keeps a safe margin while still answering within about 10 seconds of Safaricom knowing.
export const QUIET_CHECK_EVERY_SECONDS = 10;

// elapsedSeconds(startMs, nowMs) -> whole seconds between two clock readings (never below 0).
// What: the waiting time measured from the real clock, so it stays right even when the tab was asleep.
// Example: elapsedSeconds(1000, 61999) -> 60; elapsedSeconds(5000, 1000) -> 0; elapsedSeconds('x', 1000) -> 0.
export function elapsedSeconds(startMs, nowMs) {
  if (!Number.isFinite(startMs) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, Math.floor((nowMs - startMs) / 1000));
}

// quietCheckDue(sec, lastAtSec) -> true when the screen should ask M-Pesa quietly right now.
// What: true from QUIET_CHECK_FIRST_SECONDS, then every QUIET_CHECK_EVERY_SECONDS since the last quiet check, and never from
//   AUTO_CHECK_AT_SECONDS on (the older once-only check, which shows its message, takes over there so the two never collide).
//   lastAtSec is the second of the last quiet check, or null if there was none yet for this prompt.
// Example: quietCheckDue(14, null) -> false; (15, null) -> true; (20, 15) -> false; (25, 15) -> true; (75, 65) -> false.
export function quietCheckDue(sec, lastAtSec) {
  const s = toSeconds(sec);
  if (s < QUIET_CHECK_FIRST_SECONDS || s >= AUTO_CHECK_AT_SECONDS) return false;
  if (lastAtSec === null || lastAtSec === undefined) return true;
  return s - toSeconds(lastAtSec) >= QUIET_CHECK_EVERY_SECONDS;
}
