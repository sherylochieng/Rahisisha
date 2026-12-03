'use client';
// =============================================================================
// FILE: apps/web/src/hooks/useMyOrders.js   (Week 30 Day 3, My orders: reads, refreshes and settles this phone's orders)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useMyOrders.md  (its guide, line by line)
//   (Stuck payments) apps/web/src/lib/paymentCheckAnswer.js  (answerData opens a server reply; describeCheck gives the kind answer)
//   (Stuck payments) apps/web/src/components/market/WaitingPaymentCheck.js  (the Check my payment button that calls askMpesaForOrder)
//   apps/web/src/lib/myOrders.js  (every rule; this hook only wires them to React and the network)
//   apps/web/src/lib/paidOrders.js  (the paid receipt list; recordPaidOrder is called here when a waiting order turns paid)
//   apps/web/src/lib/checkoutApi.js  (fetchOrderStatus: the shop's public answer for one order)
//   apps/web/src/lib/cart.js  (loadCart and clearCart: the basket is emptied only when it still matches what was paid)
//   apps/web/src/hooks/usePaidOrders.js  (the sibling hook for the paid list; same listening pattern)
//   apps/web/src/components/market/MyOrdersView.js  (the only component that uses this hook)
//   apps/web/tests/myOrders.test.mjs  (tests the rules this hook calls)
//
// WHY THIS FILE EXISTS
//   The My orders page needs three things at once: the saved lists, a check with the shop for each waiting order, and a safe way
//   to settle an order that turned paid while the shopper was away. That is state, listening and network work, so it lives in a
//   hook and the component stays a thin picture.
//
// WHY IMPORTANT
//   This is the moment a late payment is noticed. If it is skipped, the shopper stays "waiting" for money that already arrived
//   and never gives the delivery address.
//
// DANGER
//   1. Only the server's answer may turn an order paid (classifyOrderStatus). A network error must leave the order waiting.
//   2. The basket is emptied only when shouldClearBasket says it still matches. Otherwise a new item would vanish.
//   3. Checks must not pile up: one round at a time, and stop when the component leaves the page.
//
// WHAT IT SOLVES
//   Amina paid, her phone locked, she closed the tab. She taps the bag, then My orders. The hook asks Zawadi about the order,
//   hears "paid", writes the receipt, tidies the basket, and the row now says "Paid, add delivery details".
//
// SYSTEM DESIGN
//   Architecture: custom hook as the imperative shell around the functional core in myOrders.js. Layer: hook.
//   Flow: MyOrdersView -> useMyOrders -> localStorage lists + fetchOrderStatus (GET public order) -> settle -> lists change ->
//         events -> rows re-read. In: nothing. Out: { ready, rows, checking, refresh }. Must never decide money by itself.
//   Scaling: at most 10 waiting orders; checks run one after another, about every 20 seconds, only while something is waiting.
//   Safety: every storage and network call is wrapped; failures leave the order as it was.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core and imperative shell; single source of truth (rules in myOrders.js); idempotency (settling twice is safe:
//   recordPaidOrder keeps one line per order); fail safe (unknown means still waiting).
//
// RULES
//   1. On opening, and every 20 seconds while something is waiting, ask the shop about each active waiting order.
//   2. paid -> record the receipt, drop the waiting line, clear the basket only if it still matches.
//      closed -> drop the line. failed -> mark it failed. waiting or error -> change nothing.
//   3. Old waiting lines (over 120 minutes) are not shown and are dropped.
//
// DECISIONS
//   Poll every 20 s (not faster): the payment screen already polls faster for the shopper who is looking at it; this page is
//   for the shopper who came back later. Alternative: server push (rejected: no accounts, no channel).
//
// WHERE USED
//   components/market/MyOrdersView.js.
//
// TRADEOFFS
//   Gain: nothing lost, no server change. Cost: a few small requests while the page is open. Change when: shopper accounts exist.
//
// HOW TO USE
//   const { ready, rows, checking, refresh } = useMyOrders();
//   rows.map((r) => <Row key={r.orderId} row={r} />)   // r.state is 'waiting' | 'failed' | 'paid'
//
// REUSE IN FUTURE PROJECTS
//   Example 1, salon bookings: swap fetchOrderStatus for "fetch booking", rows become bookings; the settle step records a
//   confirmed deposit. Example 2, school fees: same, a parent returns later to see if the fee arrived.
//   Rahisisha specific: shop slug, M-Pesa words. General: read lists, ask the server, settle, listen for changes.
//   Copy checklist: this hook, myOrders.js, a status call. First test: myOrders.test.mjs "an order in both lists shows once".
//
// WHEN SOMETHING GOES WRONG
//   Symptom: stuck on waiting though paid. Look at Network for GET .../orders/<id>; a 404 or offline keeps it waiting (safe).
//   Symptom: the basket was not emptied. It changed since the payment, which is the correct reason. Symptom: rows flicker:
//   check that only one listener is added (the effect cleans up).
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   read() loads both notebooks. settleOne() asks the shop about one order and writes the result. checkAll() does that for every
//   waiting order, one by one. The effect reads once, checks, listens for changes, and re-checks every 20 seconds while needed.
// =============================================================================

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  WAITING_CHANGED_EVENT, activeWaiting, announceWaitingChanged, basketKeyOf, buildOrderRows, classifyOrderStatus,
  dropWaitingOrder, loadWaitingOrders, markWaitingFailed, shouldClearBasket,
} from '../lib/myOrders';
import { PAID_ORDERS_CHANGED_EVENT, announcePaidOrdersChanged, loadPaidOrders, recordPaidOrder } from '../lib/paidOrders';
// (Week 30 Day 4) item names for the card: the shop's own answer first, the name saved at checkout as the fallback
import { itemsLabel } from '../lib/myOrderInfo';
import { clearCart, loadCart } from '../lib/cart';
import { checkPayment, fetchOrderStatus } from '../lib/checkoutApi';
// (Stuck payments) answerData opens a server reply safely; describeCheck turns "check my payment" into one kind answer
import { answerData, describeCheck } from '../lib/paymentCheckAnswer';

// How often to ask again while something is still waiting (milliseconds).
const RECHECK_MS = 20000;

// store(): the phone's storage, or null when blocked (private mode).
function store() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// read(): the merged rows right now. Old waiting lines are hidden and dropped here.
function read() {
  const s = store();
  const all = loadWaitingOrders(s);
  const fresh = activeWaiting(all, new Date());
  // Drop stale lines so the notebook stays tidy (a held parcel put back on the shelf is forgotten).
  all.filter((e) => !fresh.includes(e)).forEach((e) => dropWaitingOrder(s, e.orderId));
  return { rows: buildOrderRows(fresh, loadPaidOrders(s)), waitingCount: fresh.filter((e) => e.state === 'waiting').length };
}

// settleOne(line): ask the shop about one waiting order and write what is true. Never throws; an error leaves the order alone.
async function settleOne(line) {
  let answer;
  try {
    // (Stuck payments) fetchOrderStatus returns an envelope { ok, data }. Before, the whole envelope was read as if it were the
    // order, so it ALWAYS looked like "waiting" and a card could never turn to Paid by itself. answerData opens the envelope.
    answer = answerData(await fetchOrderStatus(line.slug, line.orderId));
  } catch {
    return; // offline or the shop is slow: still waiting, we try again later
  }
  // (Stuck payments) A refusal or an empty reply has no order inside: leave the order alone, try again later.
  if (!answer) return;
  settleFromAnswer(line, answer);
}

// (Stuck payments) settleFromAnswer(line, answer): write what the shop's answer says (paid, closed or failed). Shared by the
// quiet read (settleOne) and the "Check my payment" button (askMpesaOne), so there is ONE place that records a paid order here.
function settleFromAnswer(line, answer) {
  const s = store();
  const verdict = classifyOrderStatus(answer);
  if (verdict === 'paid') {
    // Receipt first (so the order is never lost), then cross out the waiting line.
    recordPaidOrder(s, {
      orderId: line.orderId,
      slug: line.slug,
      shopName: line.shopName,
      totalCents: Number.isInteger(answer?.totalCents) ? answer.totalCents : line.totalCents,
      itemCount: line.itemCount,
      itemsText: itemsLabel(answer?.items) || line.itemsText || '',
      receipt: answer?.payment?.receipt || '',
      // (Shop profile) the shop's contacts, which the API sends only for a paid order
      contacts: answer?.shopContacts || undefined,
    }, new Date());
    dropWaitingOrder(s, line.orderId);
    // Empty the basket ONLY if it is still exactly what was paid for.
    if (shouldClearBasket(line.basketKey, basketKeyOf(loadCart(line.slug)))) clearCart(line.slug);
    announcePaidOrdersChanged();
  } else if (verdict === 'closed') {
    dropWaitingOrder(s, line.orderId);
  } else if (verdict === 'failed') {
    markWaitingFailed(s, line.orderId);
  }
}

// (Stuck payments) askMpesaOne(line): the shopper pressed "Check my payment". Unlike settleOne (which only READS our server), this
// asks M-Pesa through our server (checkPayment), writes what is true, and returns { kind, text } for the card.
// Never throws. Real life: Amina taps the button on a card that says Waiting for M-Pesa, and the card turns Paid or says why not.
async function askMpesaOne(line) {
  let reply;
  try {
    reply = await checkPayment(line.slug, line.orderId);
  } catch {
    return describeCheck(null);
  }
  const answer = answerData(reply);
  if (answer) {
    settleFromAnswer(line, answer);
    announceWaitingChanged();
  }
  return describeCheck(reply);
}

// (Stuck payments) askMpesaForOrder(orderId): the card knows only the order id. Find its saved line, then ask M-Pesa.
export async function askMpesaForOrder(orderId) {
  const line = loadWaitingOrders(store()).find((e) => e.orderId === orderId);
  if (!line) return describeCheck({ ok: false, error: { code: 'not_found' } });
  return askMpesaOne(line);
}

// useMyOrders(): see HOW TO USE above.
export function useMyOrders() {
  // Starts empty and not ready, so the server page and the first paint on the phone match.
  const [state, setState] = useState({ ready: false, rows: [], waitingCount: 0 });
  const [checking, setChecking] = useState(false);
  // True while a round of checks is running (so rounds never pile up).
  const busy = useRef(false);

  // refresh(): read the notebooks again.
  const refresh = useCallback(() => {
    setState({ ready: true, ...read() });
  }, []);

  // checkAll(): ask the shop about every active waiting order, one after another, then read again.
  const checkAll = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setChecking(true);
    try {
      const lines = activeWaiting(loadWaitingOrders(store()), new Date()).filter((e) => e.state === 'waiting');
      for (const line of lines) {
        // eslint-disable-next-line no-await-in-loop
        await settleOne(line);
      }
    } finally {
      busy.current = false;
      setChecking(false);
      announceWaitingChanged();
    }
  }, []);

  // (Stuck payments) askMpesaAll(): the "Check now" button. Same as checkAll, but each waiting order is checked WITH M-Pesa, not just read.
  // The quiet 20-second rounds below stay read-only, so we never pester Safaricom on our own.
  const askMpesaAll = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setChecking(true);
    try {
      const lines = activeWaiting(loadWaitingOrders(store()), new Date()).filter((e) => e.state === 'waiting');
      for (const line of lines) {
        // eslint-disable-next-line no-await-in-loop
        await askMpesaOne(line);
      }
    } finally {
      busy.current = false;
      setChecking(false);
      announceWaitingChanged();
    }
  }, []);

  useEffect(() => {
    let alive = true;
    refresh();
    checkAll();
    // Listen: another tab (storage) or this tab (our own events) changed a list.
    const onChange = () => { if (alive) refresh(); };
    window.addEventListener('storage', onChange);
    window.addEventListener(WAITING_CHANGED_EVENT, onChange);
    window.addEventListener(PAID_ORDERS_CHANGED_EVENT, onChange);
    // Ask again every 20 seconds, only while the page is visible and something is waiting.
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && read().waitingCount > 0) checkAll();
    }, RECHECK_MS);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener('storage', onChange);
      window.removeEventListener(WAITING_CHANGED_EVENT, onChange);
      window.removeEventListener(PAID_ORDERS_CHANGED_EVENT, onChange);
    };
  }, [refresh, checkAll]);

  return { ready: state.ready, rows: state.rows, waitingCount: state.waitingCount, checking, refresh: askMpesaAll };
}
