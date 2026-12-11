// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/components/shop/PaymentStatus.js
// ═══════════════════════════════════════════════════════════
//
// (Receipt code) ALSO RELATED:
//   apps/web/src/components/shop/ReceiptCodeBox.js   the M-Pesa code box on the receipt (code, thin pill, calm line)
//   apps/web/src/hooks/useReceiptCode.js             keeps the code and asks the server again
//   apps/web/src/lib/receiptCode.js                  the pure rules for which look to draw
//   (Stuck payments) After 75 seconds the spinner stops and StuckNote shows; the Check my payment button stays
//   (Stuck payments) apps/web/src/lib/paymentCheckAnswer.js  (the same kind answers used on the orders page)
//
// WHY THIS FILE EXISTS
//   Everything the customer sees AFTER tapping "Pay with M-Pesa":
//     WAITING   "Check your phone. Enter your M-Pesa PIN."   (updates by itself)
//               + after 15 seconds a button: "I've paid, check my payment"
//     PAID      a green tick, the M-Pesa receipt code, the order, and an
//               optional box: "Where should we deliver?"
//     FAILED    a kind reason ("You cancelled the request", "Wrong PIN"...)
//               with a big "Try again" button. Also shown when a check finds
//               that NOTHING was paid ("No payment was found").
//   It asks the shop's till "has the payment come through?" every 2 seconds
//   until the answer is final.
//
// WHY IMPORTANT
//   This is the most nerve-racking minute for a customer: their money is
//   involved and nothing seems to happen. A calm screen that says exactly what
//   to do, updates by itself, and never leaves them stuck is the difference
//   between "I trust this shop" and "I will never buy here again".
//
// DANGER
//   1. Client file ('use client'). Must be used INSIDE <CartProvider>.
//   2. The basket is emptied ONLY when the server says PAID. Never before: a
//      failed payment must keep the basket so "Try again" is one tap.
//   3. "Try again" repeats ONLY the M-Pesa request on the SAME order. It never
//      creates a new order (no ghost orders).
//   4. The polling loop MUST stop when the screen closes, or it keeps calling
//      the server forever on someone's phone data (the `cancelled` flag).
//   5. Show only our kind words for failures. Never the raw text from Safaricom.
//   6. The phone number shown is the one the customer typed on THIS device. The
//      server never sends it back.
//
// WHAT IT SOLVES
//   - The customer always knows what to do next.
//   - A paid order shows a receipt they can screenshot and show the rider.
//   - A failed or abandoned prompt can be retried safely, or they can use a
//     different number.
//   - A refresh, a closed tab or a dropped connection does not lose anything:
//     the order id is remembered by the page (CheckoutFlow) and this screen
//     simply asks the server again.
//
// SYSTEM DESIGN PRINCIPLE
//   The server is the single source of truth about money. This screen never
//   decides "paid"; it only ASKS (polling) and DISPLAYS. Resilience: every
//   network failure just means "ask again in a moment".
//
// RULES
//   1. Poll every 2 seconds for the first 2 minutes, then every 5 seconds
//      (gentle on a customer's data bundle).
//   2. Stop polling the moment the payment is PAID or FAILED.
//   3. After 15 seconds of waiting, offer "I've paid, check my payment". It asks
//      Safaricom (through our till) what really happened. There is NO "send
//      again" button while waiting: a second prompt is offered ONLY after a
//      check (or the polling) finds the first one failed. This is what stops a
//      customer being charged twice.
//   4. A "not found" answer means the remembered order is stale: hand control
//      back to the form (onChangeDetails).
//   5. The delivery note is OPTIONAL, 1 to 300 characters, and only offered
//      once paid (the server refuses it before).
//
// PRACTICAL EXAMPLE
//   <PaymentStatus slug="aminas-boutique" orderId="..." phoneDisplay="0712 345 678"
//                  onChangeDetails={() => backToForm()} />
//
// DECISIONS
//   - Solid colours: white page, navy text, orange buttons, a green tick for
//     success (green means "done" to everyone), red only for the error box.
//   - Failure reasons are short sentences that always say what happened and what
//     to do next.
//   - The receipt shows the M-Pesa code in a box so it is easy to screenshot.
//   - aria-live regions announce changes for screen readers.
//
// WHERE USED
//   CheckoutFlow.js, shown after the form says "payment started".
//
// TRADEOFFS
//   + Resilient and calm, no manual refreshing.
//   - Polling is simple but not instant (up to 2 seconds late). A push channel
//     (websocket) would be instant but is far heavier for a small shop.
//   - If Safaricom's callback never arrives, the screen stays on "waiting" until
//     the customer presses the check button (the till then asks Safaricom
//     directly and records the answer). A scheduled sweeper that does this
//     without a click is planned later.
//   - The old "Send the request again" button on the waiting screen was removed
//     on purpose: it caused a real double charge (KES 640 for a KES 320 order).
//
// HOW TO USE
//   import PaymentStatus from './PaymentStatus';
//
// ═══════════════════════════════════════════════════════════
// PIECE BY PIECE — real life: waiting at the kiosk after "I've sent it"
// ═══════════════════════════════════════════════════════════
//   polling loop      = the vendor looking at her phone every two seconds:
//                       "has the M-Pesa message come in yet?" She stops looking
//                       the moment she has an answer, and goes home when you do.
//   WaitingView       = "Check your phone, enter your PIN, I will wait here."
//   after 15 seconds  = "I paid but nothing happened." You ask her to phone
//                       Safaricom and check. She does NOT ring your phone again
//                       until she knows whether you paid.
//   handleCheck       = her phone call to Safaricom, and what she tells you:
//                       "yes, paid" (receipt), "nothing was paid, try again", or
//                       "they are still looking, please wait".
//   PaidView          = "Received, thank you!" She writes the M-Pesa code on
//                       your slip, then asks "where should the rider bring it?"
//   FailedView        = "That didn't go through, you cancelled it. Want to try
//                       again?" She does not make you queue again; she keeps
//                       your basket on the counter.
//   handleRetry       = pressing the same button on the till again, not writing
//                       a whole new order.
//   clear() on paid   = only after you have paid does she empty your basket.

'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { useCart } from './CartProvider';
// (Week 30 Day 3, paid orders) the next shop to pay / the thank-you link, the shopper's own receipt list, the shop's saved name
import NextToPay from './NextToPay';
import { shopNameFor } from '../../lib/baskets';
import { announcePaidOrdersChanged, markDeliverySaved, recordPaidOrder } from '../../lib/paidOrders';
// (Week 30 Day 4) the item names kept with the paid order, so My orders can say what was bought
import { itemsLabel } from '../../lib/myOrderInfo';
// (Delivery pop-up) remember the last delivery place on this phone
import { saveLastPlace } from '../../lib/deliveryPlace';
// (Shop profile) after paying, how to reach the shop
import ShopContactCard from './ShopContactCard';
// (Delivery tracker) the four-step tracker + "What happens next", and the optional number for delivery
import ReceiptProgress from './ReceiptProgress';
// (Receipt code) the M-Pesa code box: the code, a thin pill when it is missing, then one calm line
import ReceiptCodeBox from './ReceiptCodeBox';
import DeliveryNumberBox from './DeliveryNumberBox';
import { cleanContacts } from '../../lib/shopContacts';
// (Week 30 Day 3, My orders) once paid, the order is no longer "waiting": cross it out of the waiting list.
import { announceWaitingChanged, dropWaitingOrder } from '../../lib/myOrders';
import { formatKes } from '../../lib/format';
import { fetchOrderStatus, startPayment, saveDeliveryNote, checkPayment } from '../../lib/checkoutApi';
// (Week 30 Day 3, payment screen) the way out of "waiting": the other-number form, the number written neatly, and the timing and
// wording rules (when to offer help, when to ask M-Pesa ourselves, how to say a refusal kindly)
import ChangeNumberForm from './ChangeNumberForm';
// (Week 31 Day 5) one shared Cancel and go back button for the waiting and the failed screens.
import CancelPaymentButton from './CancelPaymentButton';
import { prettyPhone } from './CheckoutForm';
// (Payment speed) elapsedSeconds: waiting time from the real clock; quietCheckDue: when to ask M-Pesa quietly
import { waitStage, secondsLeft, formatCountdown, shouldAutoCheck, describePayError, elapsedSeconds, quietCheckDue } from '../../lib/paymentWait';

// How often we ask the till (milliseconds).
const POLL_FAST_MS = 2000;
const POLL_SLOW_MS = 5000;
// After this long, we ask less often.
const SLOW_AFTER_MS = 120000;
// After this many seconds of waiting, we show "I've paid, check my payment".
const CHECK_AFTER_SECONDS = 15;

// What to tell the customer for each failure reason the server can give.
// Every one says what happened AND what to do.
const REASONS = {
  cancelled: {
    title: 'Payment cancelled',
    text: 'You cancelled the M-Pesa request. No money was taken.',
  },
  wrong_pin: {
    title: 'Wrong M-Pesa PIN',
    text: 'The PIN was not correct. No money was taken. Please try again.',
  },
  insufficient_funds: {
    title: 'Not enough M-Pesa balance',
    text: 'Top up your M-Pesa, then try again. No money was taken.',
  },
  timeout: {
    title: 'The request expired',
    text: 'The M-Pesa request ran out of time before a PIN was entered. No money was taken.',
  },
  failed: {
    title: 'The payment did not go through',
    text: 'Something went wrong with the payment. If you were charged, please contact the shop.',
  },
};

// ═════════════════════════════════════════════════════════════════════════════
// THE MAIN PIECE: asks the till, then shows the right screen
// ═════════════════════════════════════════════════════════════════════════════
export default function PaymentStatus({ slug, orderId, phoneDisplay, onChangeDetails }) {
  // The basket's "clear" action (used once, when the payment is confirmed).
  const { clear } = useCart();

  // The latest answer from the till (null until the first answer arrives).
  const [order, setOrder] = useState(null);
  // True when the last question could not reach the till (offline, slow).
  const [trouble, setTrouble] = useState(false);
  // How many seconds the customer has been waiting on this attempt.
  const [waitedSec, setWaitedSec] = useState(0);
  // Bumped to restart the polling loop after "Try again".
  const [attempt, setAttempt] = useState(0);
  // "Try again" in progress, and its error if the till refused.
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState(null);
  // "I've paid, check my payment" in progress, and what it told the customer.
  const [checking, setChecking] = useState(false);
  const [checkNote, setCheckNote] = useState(null);
  // True once a check found that NOTHING was paid (changes the failed wording).
  const [confirmedUnpaid, setConfirmedUnpaid] = useState(false);
  // (Week 30 Day 3, payment screen) The number the LATEST request went to, when the shopper switched number on this screen.
  // null = still the number typed at checkout (phoneDisplay). Real life: the slip says "sent to 0712...".
  const [shownPhone, setShownPhone] = useState(null);
  // (Week 30 Day 3, payment screen) True once the screen has asked M-Pesa BY ITSELF for this prompt (so it does so only once).
  const [autoChecked, setAutoChecked] = useState(false);

  // So the polling loop can call the latest onChangeDetails without restarting.
  const resetRef = useRef(onChangeDetails);
  useEffect(() => {
    resetRef.current = onChangeDetails;
  });

  // The basket must be emptied only ONCE, when the payment is confirmed.
  const clearedRef = useRef(false);

  // (Payment speed) Bookkeeping for the quiet M-Pesa checks. lastQuietSecRef: the waiting second of the last quiet check (null =
  // none yet for this prompt). lastCheckAtRef: the clock time of ANY check, so two never land within the server's 5-second limit.
  // quietBusyRef: a quiet check is on its way, so we never send two at once.
  const lastQuietSecRef = useRef(null);
  const lastCheckAtRef = useRef(0);
  const quietBusyRef = useRef(false);

  // ── What the answer means ──
  const paymentStatus = order?.payment?.status;
  // Paid: the payment says paid, or the order itself is already paid / packed.
  const isPaid =
    paymentStatus === 'paid' || order?.orderStatus === 'paid' || order?.orderStatus === 'packed';
  const isFailed = !isPaid && paymentStatus === 'failed';
  // Everything else (none, pending, no answer yet) means we are still waiting.
  const isWaiting = !isPaid && !isFailed;

  // ── THE POLLING LOOP ──
  // Ask the till "has the payment come through?" again and again, until the
  // answer is final. Restarts when `attempt` changes (after "Try again").
  useEffect(() => {
    // `cancelled` is flipped when the screen closes, so the loop stops at once.
    let cancelled = false;
    let timer;
    const startedAt = Date.now();
    // (Payment speed) inFlight: a question is already on its way. finished: we have the final answer, stop asking.
    let inFlight = false;
    let finished = false;

    async function tick() {
      inFlight = true;
      const r = await fetchOrderStatus(slug, orderId);
      inFlight = false;
      // The screen was closed while we were waiting for the answer: do nothing.
      if (cancelled) return;

      if (r.ok) {
        setTrouble(false);
        setOrder(r.data);
        const ps = r.data.payment.status;
        const done =
          ps === 'paid' || ps === 'failed' ||
          r.data.orderStatus === 'paid' || r.data.orderStatus === 'packed';
        // Final answer: stop asking.
        if (done) {
          finished = true;
          return;
        }
      } else if (r.error.code === 'not_found') {
        // The remembered order does not exist (old or wrong). Start fresh.
        resetRef.current();
        return;
      } else {
        // Could not reach the till (offline, slow). Keep trying quietly.
        setTrouble(true);
      }

      // Ask again later: every 2 seconds at first, then every 5.
      const wait = Date.now() - startedAt > SLOW_AFTER_MS ? POLL_SLOW_MS : POLL_FAST_MS;
      timer = setTimeout(tick, wait);
    }

    tick();

    // (Payment speed) WAKE UP: a hidden tab (you are on your phone typing the PIN) slows its timers, so the next question could
    // be a minute away. When the tab comes back, the window gets focus, or the internet returns, ask straight away instead.
    function wake() {
      if (cancelled || finished || inFlight) return;
      if (document.visibilityState === 'hidden') return;
      clearTimeout(timer);
      tick();
    }
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('focus', wake);
    window.addEventListener('online', wake);

    // Cleanup: stop the loop when the screen closes or the attempt restarts.
    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('focus', wake);
      window.removeEventListener('online', wake);
    };
  }, [slug, orderId, attempt]);

  // ── THE WAITING CLOCK ──
  // Counts seconds while we are waiting, so we can offer the check button after 15 seconds.
  useEffect(() => {
    if (!isWaiting) return undefined;
    setWaitedSec(0);
    // A new prompt (first one, "Try again" or a new number) gets its own single automatic check.
    setAutoChecked(false);
    // (Payment speed) ...and its own quiet checks, starting again from the first moment.
    lastQuietSecRef.current = null;
    // (Payment speed) The seconds come from the REAL clock (time since this prompt began), not from counting timer ticks. A hidden
    // tab slows its ticks, which used to make the clock, the 15-second button and the 75-second check all run late.
    const start = Date.now();
    const update = () => setWaitedSec(elapsedSeconds(start, Date.now()));
    const id = setInterval(update, 1000);
    // Catch the clock up the moment the tab is visible again.
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, [isWaiting, attempt]);

  // ── EMPTY THE BASKET, ONLY WHEN PAID ──
  useEffect(() => {
    if (isPaid && !clearedRef.current) {
      clearedRef.current = true;
      clear();
      // (Week 30 Day 3, paid orders) Write this payment in the shopper's own receipt list on this phone, so the
      // "Everything is paid" page can show every receipt and ask for the delivery details once. Safe to repeat (one line per
      // order). It is a convenience list only; it never decides anything about money.
      try {
        const store = window.localStorage;
        recordPaidOrder(store, {
          orderId,
          slug,
          shopName: shopNameFor(store, slug),
          totalCents: order.totalCents,
          itemCount: (order.items || []).reduce((n, l) => n + (l.quantity || 0), 0),
          itemsText: itemsLabel(order.items),
          receipt: order.payment?.receipt || '',
          // (Shop profile) the shop's contacts, sent by the API only once this order is paid
          contacts: order.shopContacts || undefined,
        }, new Date());
        announcePaidOrdersChanged();
        dropWaitingOrder(store, orderId);
        announceWaitingChanged();
      } catch {
        // Storage blocked: the payment is fine, only the receipt list is skipped.
      }
    }
  }, [isPaid, clear, order, orderId, slug]);

  // ── "TRY AGAIN" / "SEND THE REQUEST AGAIN" ──
  // Repeats ONLY the M-Pesa request on the SAME order. No new order is made.
  async function handleRetry() {
    // A double tap does nothing.
    if (retrying) return;
    setRetrying(true);
    setRetryError(null);
    const r = await startPayment(slug, orderId);
    setRetrying(false);
    if (!r.ok) {
      // Show the till's kind message (for example "too many tries, wait a bit"). (Week 30 Day 3) describePayError makes every
      // refusal readable, e.g. "still active, wait a minute" for payment_in_progress.
      setRetryError({ ...r.error, message: describePayError(r.error).text });
      return;
    }
    // Show "waiting" straight away, then restart the polling loop.
    setOrder((prev) =>
      prev ? { ...prev, payment: { status: 'pending', receipt: null, reason: null } } : prev
    );
    setAttempt((a) => a + 1);
  }

  // ── "SEND TO A DIFFERENT NUMBER" ──
  // (Week 30 Day 3, payment screen) Sends the M-Pesa request for the SAME order to another phone. No new order, no new basket.
  // The till decides whether that is allowed: while the first request may still be paid it answers payment_in_progress and the
  // form shows that sentence. This function only passes the answer back; it never decides anything about money.
  // Returns { ok: true } or { ok: false, error } to ChangeNumberForm.
  async function handleSendToNumber(msisdn) {
    const r = await startPayment(slug, orderId, msisdn);
    if (!r.ok) return { ok: false, error: r.error };
    // Accepted: show "waiting" for the NEW number straight away and restart the polling loop and the clock.
    setShownPhone(prettyPhone(msisdn));
    setConfirmedUnpaid(false);
    setCheckNote(null);
    setRetryError(null);
    setOrder((prev) =>
      prev ? { ...prev, payment: { status: 'pending', receipt: null, reason: null } } : prev
    );
    setAttempt((a) => a + 1);
    return { ok: true };
  }

  // ── "I'VE PAID, CHECK MY PAYMENT" ──
  // Asks the till to phone Safaricom and find out what really happened.
  // Three possible answers: paid (receipt screen), failed (nothing was paid, so
  // "Try again" is now safe), or pending (Safaricom is still deciding: wait).
  async function handleCheck() {
    // A double tap does nothing.
    if (checking) return;
    setChecking(true);
    setCheckNote(null);
    // (Payment speed) remember when we last asked, so a quiet check does not land right after this one
    lastCheckAtRef.current = Date.now();
    const r = await checkPayment(slug, orderId);
    setChecking(false);

    if (!r.ok) {
      if (r.error.code === 'not_found') {
        // The remembered order is stale: start fresh.
        resetRef.current();
        return;
      }
      // Offline, too soon, or any other refusal: show the kind message.
      setCheckNote({ kind: 'error', text: r.error.message });
      return;
    }

    // Show the fresh answer straight away (the polling loop agrees on its next ask).
    setOrder(r.data);
    const ps = r.data.payment.status;
    if (ps === 'failed') {
      // Safaricom confirmed nothing was paid.
      setConfirmedUnpaid(true);
    } else if (ps !== 'paid' && r.data.orderStatus !== 'paid' && r.data.orderStatus !== 'packed') {
      // Still pending: Safaricom has not decided yet.
      setCheckNote({
        kind: 'info',
        text: 'We asked Safaricom and it is still processing your payment. Please wait a minute and check again. Do not pay again.',
      });
    }
  }

  // ── (Payment speed) THE QUIET CHECKS ──
  // From 15 seconds, and then every 10 seconds, ask M-Pesa ourselves without showing anything. If the answer is paid or failed the
  // screen changes by itself; if Safaricom is still deciding, or we are offline, nothing changes and nobody sees an error (the
  // visible "I've paid" button and the 75-second check keep their own messages). This is what removes the long spinner when
  // Safaricom's message to our server is late or lost.
  async function quietCheck() {
    if (checking || quietBusyRef.current) return;
    quietBusyRef.current = true;
    lastCheckAtRef.current = Date.now();
    const r = await checkPayment(slug, orderId);
    quietBusyRef.current = false;
    if (!r.ok) {
      // The remembered order is stale: start fresh, as every other check does. Any other problem: stay quiet.
      if (r.error.code === 'not_found') resetRef.current();
      return;
    }
    setOrder(r.data);
    if (r.data.payment.status === 'failed') setConfirmedUnpaid(true);
  }
  const quietRef = useRef(quietCheck);
  useEffect(() => {
    quietRef.current = quietCheck;
  });
  useEffect(() => {
    if (!isWaiting || !quietCheckDue(waitedSec, lastQuietSecRef.current)) return;
    // Another check (the button, or the last quiet one) was under 6 seconds ago: wait a second and look again.
    if (Date.now() - lastCheckAtRef.current < 6000) return;
    lastQuietSecRef.current = waitedSec;
    quietRef.current();
  }, [isWaiting, waitedSec]);

  // ── THE AUTOMATIC CHECK ──
  // (Week 30 Day 3, payment screen) When the request has surely expired (75 seconds), ask M-Pesa ONCE by ourselves, so the screen
  // never spins for ever: the answer is paid, failed (then "Try again" / "different number" appear) or "still processing".
  // checkRef always holds the latest handleCheck, so this effect does not need to restart on every draw.
  const checkRef = useRef(handleCheck);
  useEffect(() => {
    checkRef.current = handleCheck;
  });
  useEffect(() => {
    if (isWaiting && shouldAutoCheck(waitedSec, autoChecked)) {
      setAutoChecked(true);
      checkRef.current();
    }
  }, [isWaiting, waitedSec, autoChecked]);

  // The first answer has not arrived yet.
  if (!order) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-8 text-center" aria-live="polite">
        <Spinner />
        <p className="mt-4 text-sm text-gray-600">Checking your payment…</p>
        {trouble && <TroubleNote />}
      </div>
    );
  }

  if (isPaid) return <PaidView slug={slug} order={order} />;

  if (isFailed) {
    return (
      <FailedView
        reason={order.payment.reason}
        totalCents={order.totalCents}
        retrying={retrying}
        retryError={retryError}
        confirmedUnpaid={confirmedUnpaid}
        onRetry={handleRetry}
        onChangeDetails={onChangeDetails}
        onSendToNumber={handleSendToNumber}
      />
    );
  }

  return (
    <WaitingView
      phoneDisplay={shownPhone || phoneDisplay}
      totalCents={order.totalCents}
      waitedSec={waitedSec}
      trouble={trouble}
      checking={checking}
      checkNote={checkNote}
      onCheck={handleCheck}
      onSendToNumber={handleSendToNumber}
      onChangeDetails={onChangeDetails}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// SMALL PIECES
// ═════════════════════════════════════════════════════════════════════════════

// A spinning ring (solid navy and light grey, no gradient).
function Spinner() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-brand-navy"
    />
  );
}

// (Stuck payments) StuckNote: shown after 75 seconds instead of the spinner. Calm, safe, and it tells the shopper not to pay again.
// Real life: the shopper paid, got the SMS, but M-Pesa has not told us yet. She reads that her payment is safe.
function StuckNote() {
  return (
    <div role="status">
      <div aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-brand-orange">
        <i className="ti ti-clock-pause text-2xl" />
      </div>
      <h2 className="mt-3 text-lg font-bold text-brand-navy">M-Pesa has not confirmed yet</h2>
      <p className="mt-2 text-sm text-gray-600">
        If you got an M-Pesa SMS, your payment is safe. It can take a minute to show here. Please do not pay again.
      </p>
    </div>
  );
}

// A quiet note when the phone's connection is bad. Polling continues by itself.
function TroubleNote() {
  return (
    <p className="mt-3 text-xs text-gray-500">
      Your connection is weak. We keep trying, there is no need to refresh.
    </p>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// WAITING: "Check your phone"
// ═════════════════════════════════════════════════════════════════════════════
function WaitingView({
  phoneDisplay, totalCents, waitedSec, trouble, checking, checkNote, onCheck, onSendToNumber, onChangeDetails,
}) {
  // After 15 seconds with no answer, show the "check my payment" button.
  const canCheck = waitedSec >= CHECK_AFTER_SECONDS;
  // (Week 30 Day 3, payment screen) Which part of the request's life are we in: 'waiting', 'help' (20s+), 'expired' (75s+).
  const stage = waitStage(waitedSec);
  // (Stuck payments) After 75 seconds the spinner stops: it must never feel endless. The checks above keep working in the background.
  const stuck = stage === 'expired';

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 text-center" aria-live="polite">
      {/* (Stuck payments) After 75 seconds: one calm note instead of the phone drawing, the steps and the spinner. */}
      {stuck ? <StuckNote /> : (<>
      {/* A phone drawing that gently pulses to say "look at your phone". */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="mx-auto h-16 w-16 animate-pulse text-brand-navy"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <line x1="11" y1="18.5" x2="13" y2="18.5" strokeLinecap="round" />
      </svg>

      <h2 className="mt-4 text-xl font-bold text-brand-navy">Check your phone</h2>
      <p className="mt-2 text-sm text-gray-600">
        We sent an M-Pesa request to{' '}
        <span className="font-semibold text-brand-navy">{phoneDisplay || 'your phone'}</span> for{' '}
        <span className="font-semibold text-brand-navy">{formatKes(totalCents)}</span>.
      </p>

      {/* Three simple steps, in the order the customer does them. */}
      <ol className="mx-auto mt-5 max-w-xs space-y-2 text-left text-sm text-gray-700">
        <li className="flex gap-3">
          <span className="font-bold text-brand-orange">1.</span> Look for the M-Pesa message
        </li>
        <li className="flex gap-3">
          <span className="font-bold text-brand-orange">2.</span> Enter your M-Pesa PIN
        </li>
        <li className="flex gap-3">
          <span className="font-bold text-brand-orange">3.</span> Stay on this page. It updates by itself.
        </li>
      </ol>
      </>)}

      {/* (Stuck payments) the spinner and countdown only while the request may still be alive */}
      {!stuck && (
      <div className="mt-6">
        <Spinner />
        <p className="mt-3 text-xs text-gray-500">Waiting for your payment…</p>
        {/* (Week 30 Day 3) A countdown for the life of the request, so the shopper knows it is not stuck for ever. */}
        <p className="mt-1 text-xs text-gray-500" aria-live="off">
          {stage === 'expired'
            ? 'This request has probably expired.'
            : secondsLeft(waitedSec) > 0
              ? `The request expires in ${formatCountdown(waitedSec)}`
              : 'The request is about to expire.'}
        </p>
        {trouble && <TroubleNote />}
      </div>
      )}

      {/* After 15 seconds: let the customer ask what really happened. There is
          deliberately NO "send again" button here: a second prompt is offered only
          after a check finds that nothing was paid. */}
      {canCheck && (
        <div className="mt-6 border-t border-gray-100 pt-5">
          <p className="text-sm text-gray-600">Already entered your PIN, or got an M-Pesa message?</p>
          {checkNote && (
            <p
              role={checkNote.kind === 'error' ? 'alert' : 'status'}
              className={`mt-2 text-sm ${checkNote.kind === 'error' ? 'text-red-600' : 'text-brand-navy'}`}
            >
              {checkNote.text}
            </p>
          )}
          <button
            type="button"
            onClick={onCheck}
            disabled={checking}
            className="mt-3 h-12 w-full rounded-lg bg-brand-orange text-base font-bold text-white transition hover:bg-brand-orange-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {checking ? 'Checking with M-Pesa…' : (stuck ? 'Check my payment' : "I've paid, check my payment")}
          </button>
        </div>
      )}

      {/* (Week 30 Day 3, payment screen) From 20 seconds: the way out. Same order, another number. There is deliberately no
          "send again to the same number" here: the till refuses a second request while the first may still be paid. */}
      {stage !== 'waiting' && (
        <div className="mt-6 border-t border-gray-100 pt-5 text-left">
          <h3 className="text-center text-base font-bold text-brand-navy">
            {stage === 'expired' ? 'No payment came through?' : "Didn't get the M-Pesa request?"}
          </h3>
          <ul className="mx-auto mt-2 max-w-xs list-disc space-y-1 pl-5 text-sm text-gray-600">
            <li>Check the number above is the one on your phone</li>
            <li>Make sure the phone is on and has network</li>
          </ul>
          <div className="mt-4">
            <ChangeNumberForm onSend={onSendToNumber} />
          </div>
        </div>
      )}

      {/* (Week 31 Day 5) The way out, always there from the first second. It asks "are you sure?" first (confirm), because
          the M-Pesa request may still be alive on her phone. Back to the form, nothing is cancelled on the server. */}
      <div className="mt-6 border-t border-gray-100 pt-5">
        <CancelPaymentButton onCancel={onChangeDetails} confirm />
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// FAILED: a kind reason and a big "Try again"
// ═════════════════════════════════════════════════════════════════════════════
function FailedView({
  reason, totalCents, retrying, retryError, confirmedUnpaid, onRetry, onChangeDetails, onSendToNumber,
}) {
  // Our own wording for the reason; an unknown reason uses the generic one.
  // When a check has just confirmed that nothing was paid, say that plainly
  // (the generic wording would wrongly tell the customer to contact the shop).
  const words = confirmedUnpaid && (!reason || reason === 'failed')
    ? {
        title: 'No payment was found',
        text: 'We checked with M-Pesa and no money was taken for this order. You can safely try again.',
      }
    : REASONS[reason] || REASONS.failed;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 text-center" aria-live="polite">
      {/* A red circle with a cross. */}
      <div
        aria-hidden="true"
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-3xl font-bold text-red-600"
      >
        ×
      </div>

      <h2 className="mt-4 text-xl font-bold text-brand-navy">{words.title}</h2>
      <p className="mt-2 text-sm text-gray-600">{words.text}</p>
      <p className="mt-1 text-xs text-gray-500">Your basket is safe: {formatKes(totalCents)}.</p>

      {retryError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {retryError.message}
        </p>
      )}

      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="mt-5 h-14 w-full rounded-lg bg-brand-orange text-base font-bold text-white transition hover:bg-brand-orange-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {retrying ? 'Sending M-Pesa request…' : 'Try again'}
      </button>
      {/* (Week 30 Day 3, payment screen) Another phone for the SAME order: no new order, the basket stays as it is. */}
      <div className="mt-3">
        <ChangeNumberForm onSend={onSendToNumber} />
      </div>
      {/* (Week 31 Day 5) The old small underlined link "Start over with new details" did the same thing (back to the form), but it was
          easy to miss. It is now the shared Cancel and go back button. One tap: on this screen nothing can still be charged. */}
      <div className="mt-3">
        <CancelPaymentButton onCancel={onChangeDetails} />
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// PAID: tick, receipt, the order, and the optional delivery note
// ═════════════════════════════════════════════════════════════════════════════
function PaidView({ slug, order }) {
  // (Receipt code) The shop's name for the top card ("paid to ..." and the thank-you). Read after the first paint like the contact card.
  const receiptShopName = (typeof window !== 'undefined' && shopNameFor(window.localStorage, slug)) || 'the shop';
  // The delivery note box. If a note was already saved (the page was refreshed),
  // start from it.
  const [note, setNote] = useState(order.deliveryNote || '');
  const [saved, setSaved] = useState(Boolean(order.deliveryNote));
  const [saving, setSaving] = useState(false);
  const [noteError, setNoteError] = useState(null);

  // The customer tapped "Save delivery details".
  async function handleSaveNote(event) {
    event.preventDefault();
    if (saving) return;
    const text = note.trim();
    // An empty note is not worth a trip to the server.
    if (!text) {
      setNoteError('Type the delivery details first, or skip this step.');
      return;
    }
    setSaving(true);
    setNoteError(null);
    const r = await saveDeliveryNote(slug, order.orderId, text);
    setSaving(false);
    if (!r.ok) {
      setNoteError(r.error.message);
      return;
    }
    setSaved(true);
    // (Delivery pop-up) tick this order on the phone, so the orders page stops saying "Add delivery details",
    // and remember the place for next time. Both fail soft if storage is blocked.
    try {
      markDeliverySaved(window.localStorage, [order.orderId]);
      saveLastPlace(window.localStorage, text);
      announcePaidOrdersChanged();
    } catch {
      // storage blocked: the receipt itself is already saved on the shop's side
    }
  }

  return (
    <div className="space-y-6" aria-live="polite">
      {/* ── The big "done" message ── */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
        <div
          aria-hidden="true"
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-600 text-3xl font-bold text-white"
        >
          ✓
        </div>
        <h2 className="mt-4 text-xl font-bold text-brand-navy">Payment received</h2>
        {/* (Receipt code) The amount and the shop, then the M-Pesa code, then the thank-you, in that order. */}
        <p className="mt-1 text-sm text-gray-600">{formatKes(order.totalCents)} paid to {receiptShopName}</p>

        {/* The M-Pesa receipt, easy to screenshot. (Receipt code) Now ReceiptCodeBox: the dashed code box when we have the code,
            else a thin "Get my M-Pesa code" pill, then one calm line. It replaces the old inline box that drew nothing when
            the code was missing. */}
        <ReceiptCodeBox slug={slug} orderId={order.orderId} receipt={order.payment.receipt} />

        <p className="mt-4 text-sm text-gray-700">
          <span className="font-semibold text-brand-navy">Thank you for your order.</span> {receiptShopName} has your order.
        </p>
      </div>

      {/* (Delivery tracker) Where the order is (Paid, Packed, Sent, Delivered) and what happens next */}
      <ReceiptProgress slug={slug} order={order} />

      {/* ── What was ordered ── */}
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h3 className="text-base font-semibold text-brand-navy">Your order</h3>
        <ul className="mt-3 divide-y divide-gray-100">
          {order.items.map((line) => (
            <li key={`${line.name}-${line.unitPriceCents}`} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 break-words text-sm text-brand-navy">
                {line.quantity} × {line.name}
              </span>
              <span className="text-sm font-semibold text-brand-navy">
                {formatKes(line.unitPriceCents * line.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex items-center justify-between border-t border-gray-200 pt-3">
          <span className="text-sm text-gray-600">Paid</span>
          <span className="text-lg font-bold text-brand-navy">{formatKes(order.totalCents)}</span>
        </div>
      </section>

      {/* (Week 30 Day 3, paid orders) "Next: pay <shop>" when other baskets wait, or "Everything is paid" with the thank-you link */}
      <NextToPay slug={slug} />

      {/* (Shop profile) HOW TO REACH THE SHOP: WhatsApp, call, delivery note and hours. Draws nothing when the shop
          shared none (the owner can switch it off). */}
      <ShopContactCard
        contacts={cleanContacts(order.shopContacts)}
        shopName={(typeof window !== 'undefined' && shopNameFor(window.localStorage, slug)) || 'the shop'}
      />

      {/* (Delivery tracker) Optional: a number the shop can use for delivery (else your M-Pesa number) */}
      <DeliveryNumberBox slug={slug} order={order} />

      {/* ── The optional delivery note ── */}
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h3 className="text-base font-semibold text-brand-navy">Where should we deliver?</h3>
        <p className="mt-1 text-xs text-gray-500">Optional. Skip this if you will collect it.</p>

        {saved ? (
          // After saving: show what was saved, with a tick.
          <div className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">
            <p className="font-semibold">✓ Delivery details saved</p>
            <p className="mt-1 break-words text-green-900">{note}</p>
          </div>
        ) : (
          <form onSubmit={handleSaveNote} noValidate className="mt-3">
            <label htmlFor="delivery-note" className="sr-only">
              Delivery details
            </label>
            <textarea
              id="delivery-note"
              rows={3}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Kilimani, Argwings Kodhek Road, gate 3. Call me on arrival."
              className="w-full rounded-lg border border-gray-300 p-3 text-base text-brand-navy outline-none focus:border-brand-navy focus:ring-1 focus:ring-brand-navy"
            />
            <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
              <span>{note.length}/300</span>
            </div>
            {noteError && (
              <p role="alert" className="mt-2 text-sm text-red-600">
                {noteError}
              </p>
            )}
            <button
              type="submit"
              disabled={saving}
              className="mt-3 h-12 w-full rounded-lg bg-brand-navy text-base font-bold text-white transition hover:bg-brand-navy-light active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {saving ? 'Saving…' : 'Save delivery details'}
            </button>
          </form>
        )}
      </section>

      {/* ── Back to the shop ── */}
      <div className="text-center">
        <Link
          href={`/shop/${slug}`}
          className="inline-block rounded-lg border border-brand-navy px-6 py-3 text-sm font-semibold text-brand-navy transition hover:bg-gray-100"
        >
          Back to the shop
        </Link>
      </div>
    </div>
  );
}