# PaymentStatus.js

**FILE:** `apps/web/src/components/shop/PaymentStatus.js` (Week 30 Day 3, Cleanup C2)

> This guide is generated from the explanation at the top of the file itself, so the two always say the same thing.

## WHY THIS FILE EXISTS

Everything the customer sees AFTER tapping "Pay with M-Pesa":
  WAITING   "Check your phone. Enter your M-Pesa PIN."   (updates by itself)
            + after 15 seconds a button: "I've paid, check my payment"
  PAID      a green tick, the M-Pesa receipt code, the order, and an
            optional box: "Where should we deliver?"
  FAILED    a kind reason ("You cancelled the request", "Wrong PIN"...)
            with a big "Try again" button. Also shown when a check finds
            that NOTHING was paid ("No payment was found").
It asks the shop's till "has the payment come through?" every 2 seconds
until the answer is final.

## WHY IMPORTANT

This is the most nerve-racking minute for a customer: their money is
involved and nothing seems to happen. A calm screen that says exactly what
to do, updates by itself, and never leaves them stuck is the difference
between "I trust this shop" and "I will never buy here again".

## DANGER

1. Client file ('use client'). Must be used INSIDE <CartProvider>.
2. The basket is emptied ONLY when the server says PAID. Never before: a
   failed payment must keep the basket so "Try again" is one tap.
3. "Try again" repeats ONLY the M-Pesa request on the SAME order. It never
   creates a new order (no ghost orders).
4. The polling loop MUST stop when the screen closes, or it keeps calling
   the server forever on someone's phone data (the `cancelled` flag).
5. Show only our kind words for failures. Never the raw text from Safaricom.
6. The phone number shown is the one the customer typed on THIS device. The
   server never sends it back.

## WHAT IT SOLVES

- The customer always knows what to do next.
- A paid order shows a receipt they can screenshot and show the rider.
- A failed or abandoned prompt can be retried safely, or they can use a
  different number.
- A refresh, a closed tab or a dropped connection does not lose anything:
  the order id is remembered by the page (CheckoutFlow) and this screen
  simply asks the server again.

## SYSTEM DESIGN PRINCIPLE

The server is the single source of truth about money. This screen never
decides "paid"; it only ASKS (polling) and DISPLAYS. Resilience: every
network failure just means "ask again in a moment".

## RULES

1. Poll every 2 seconds for the first 2 minutes, then every 5 seconds
   (gentle on a customer's data bundle).
2. Stop polling the moment the payment is PAID or FAILED.
3. After 15 seconds of waiting, offer "I've paid, check my payment". It asks
   Safaricom (through our till) what really happened. There is NO "send
   again" button while waiting: a second prompt is offered ONLY after a
   check (or the polling) finds the first one failed. This is what stops a
   customer being charged twice.
4. A "not found" answer means the remembered order is stale: hand control
   back to the form (onChangeDetails).
5. The delivery note is OPTIONAL, 1 to 300 characters, and only offered
   once paid (the server refuses it before).

## PRACTICAL EXAMPLE

<PaymentStatus slug="aminas-boutique" orderId="..." phoneDisplay="0712 345 678"
               onChangeDetails={() => backToForm()} />

## DECISIONS

- Solid colours: white page, navy text, orange buttons, a green tick for
  success (green means "done" to everyone), red only for the error box.
- Failure reasons are short sentences that always say what happened and what
  to do next.
- The receipt shows the M-Pesa code in a box so it is easy to screenshot.
- aria-live regions announce changes for screen readers.

## WHERE USED

CheckoutFlow.js, shown after the form says "payment started".

## TRADEOFFS

+ Resilient and calm, no manual refreshing.
- Polling is simple but not instant (up to 2 seconds late). A push channel
  (websocket) would be instant but is far heavier for a small shop.
- If Safaricom's callback never arrives, the screen stays on "waiting" until
  the customer presses the check button (the till then asks Safaricom
  directly and records the answer). A scheduled sweeper that does this
  without a click is planned later.
- The old "Send the request again" button on the waiting screen was removed
  on purpose: it caused a real double charge (KES 640 for a KES 320 order).

## HOW TO USE

import PaymentStatus from './PaymentStatus';

## PIECE BY PIECE — real life: waiting at the kiosk after "I've sent it"

polling loop      = the vendor looking at her phone every two seconds:
                    "has the M-Pesa message come in yet?" She stops looking
                    the moment she has an answer, and goes home when you do.
WaitingView       = "Check your phone, enter your PIN, I will wait here."
after 15 seconds  = "I paid but nothing happened." You ask her to phone
                    Safaricom and check. She does NOT ring your phone again
                    until she knows whether you paid.
handleCheck       = her phone call to Safaricom, and what she tells you:
                    "yes, paid" (receipt), "nothing was paid, try again", or
                    "they are still looking, please wait".
PaidView          = "Received, thank you!" She writes the M-Pesa code on
                    your slip, then asks "where should the rider bring it?"
FailedView        = "That didn't go through, you cancelled it. Want to try
                    again?" She does not make you queue again; she keeps
                    your basket on the counter.
handleRetry       = pressing the same button on the till again, not writing
                    a whole new order.
clear() on paid   = only after you have paid does she empty your basket.

## UPDATED (Week 30 Day 3, paid orders): Next to pay, and the receipt list

Two additions to `PaymentStatus.js`; nothing was removed:

1. **The receipt list.** In the same one-time step where the basket is cleared after a payment is confirmed, the screen now also writes the order into the shopper's own receipt list on the phone (`recordPaidOrder`, then `announcePaidOrdersChanged`). It records the order id, shop address word and name, total, number of items and the M-Pesa receipt. It is safe to repeat, it never decides anything about money, and a blocked storage is ignored (the payment is unaffected). See [paidOrders.md](../../lib/paidOrders.md).
2. **`<NextToPay slug={slug} />`** in the paid view, between "Your order" and the delivery note. If other shops have baskets, it shows "Next: pay <shop>" with a button to that shop's checkout; if everything is paid and two or more orders lack delivery details, it shows "Everything is paid" with a link to `/thanks`. Otherwise it draws nothing. See [NextToPay.md](NextToPay.md).

The waiting, failed and paid views, the polling, "Try again", "I've paid, check my payment" and the delivery note form are exactly as before.

## UPDATED (Week 30 Day 3, payment screen): a way out of "waiting"

Additions to `PaymentStatus.js`; nothing was removed.

**What went wrong before.** If the M-Pesa request never arrived (a wrong number, a phone with no network), the waiting screen had no way out: no button for another number, no sign that the request had expired, and no end to the spinner.

**What it does now.**
1. **A countdown.** Under the spinner: "The request expires in 0:42", then "This request has probably expired." (rules in [paymentWait.md](../../lib/paymentWait.md)).
2. **From 20 seconds: a help box** ("Didn't get the M-Pesa request?") with two quick checks and [ChangeNumberForm](ChangeNumberForm.md): "Send to a different number". It sends the SAME order to the new number (`handleSendToNumber` -> `startPayment(slug, orderId, msisdn)`), shows the new number on the screen (`shownPhone`) and restarts the polling and the clock.
3. **At 75 seconds: one automatic check.** `shouldAutoCheck` is true once per prompt; the screen then runs the same `handleCheck` as the "I've paid, check my payment" button. The answer is paid, failed (then "Try again" and the different-number form appear) or "still processing". So the screen can no longer spin for ever.
4. **The failed screen** has the same different-number form. The old "Use a different number" link built a NEW order, so it now says "Start over with new details" (same behaviour, honest name).
5. **"Try again" errors** go through `describePayError`, so "still active, wait a minute" reads kindly.

**Why there is no "Cancel" button.** Safaricom cannot cancel a request that is already on a phone. A Cancel button would only hide the screen while the request could still be paid. Instead the shopper switches number, and the till (not the screen) refuses a second request while the first may still be paid (`payment_in_progress`), so nobody is charged twice.

**New state:** `shownPhone` (the latest number the request went to) and `autoChecked` (the automatic check ran for this prompt). **New refs/effects:** `checkRef` (the latest `handleCheck`) and the automatic-check effect.

**When something goes wrong.** Help box never appears: the waiting clock is not counting; check the clock effect. Screen still spins after 2 minutes: the automatic check answered "still processing"; tap "I've paid, check my payment" or wait, and look in the API window for the Safaricom answer. "Still active" when sending to another number: correct and safe; wait for the first request to end.

## Added (Week 30 Day 3, My orders): cross the order out of the waiting list when paid

**Related:** [myOrders.js](../../lib/myOrders.md), [useMyOrders.js](../../hooks/useMyOrders.md)

**What changed (additive only):** in the existing "paid" effect, after the receipt is recorded, `dropWaitingOrder(store, orderId)` removes the order from the waiting list and `announceWaitingChanged()` tells the My orders page. Both sit inside the same try/catch as the receipt, so blocked storage never affects the payment.

**Why:** a paid order must not also show as "waiting". (The merge on the My orders page would hide it anyway because the paid line wins; this keeps the stored list tidy.)

**Nothing removed:** the basket clearing, the receipt line and every comment are unchanged.

**If something goes wrong:** an order shown both as waiting and paid means this drop did not run; the page still shows it once, as paid.

## ADDED (shop profile)

The paid receipt shows the shop's contacts (WhatsApp, call, delivery note, hours) from the order status answer, and saves them with the receipt line.

## ADDED (Delivery tracker)

Only the PAID screen (PaidView) changed, and only by additions. The waiting, failed and check-payment views are untouched.

- Under the "Payment received" card: `<ReceiptProgress slug order />` (four-step tracker, delivery fee when set, "What happens next"). See [ReceiptProgress.md](ReceiptProgress.md).
- After the shop's contact card: `<DeliveryNumberBox slug order />` (optional number for delivery). See [DeliveryNumberBox.md](DeliveryNumberBox.md).
- Everything that was already there (items, M-Pesa receipt, next to pay, contact card, "Where should we deliver?", back to the shop) stays.
- When something goes wrong: if the tracker or number box is missing, check the imports at the top of PaymentStatus.js and that `order.orderStatus` comes from the API.

## ADDED (Delivery pop-up bug fix)

When the delivery note is saved from the receipt, the order is now also ticked on the phone (`markDeliverySaved`) and the place is remembered for "Use my last place" ([deliveryPlace.md](../../lib/deliveryPlace.md)). Before this, only the Thanks page ticked the order, so the orders page kept saying "Add delivery details". Wrapped in try/catch so blocked storage cannot break the receipt.

## ADDED (Payment speed)

The waiting screen looks exactly the same. Four timing changes, all on the waiting screen only:
1. Wake up: when the tab becomes visible, the window gets focus or the internet returns, the polling loop asks our server at once (`wake`), instead of waiting for a timer a hidden tab had slowed. It never runs two questions at once and stops after a final answer.
2. Real clock: `waitedSec` is now `elapsedSeconds(start, Date.now())` each second (and when the tab becomes visible), not a count of timer ticks. The 15-second button, the help moment and the 75-second check now stay on time even after a pause.
3. Quiet checks: from 15 seconds and every 10 seconds (`quietCheckDue`) the screen asks M-Pesa through the same check endpoint with no message. Paid or failed changes the screen by itself; "still processing", offline or "too soon" show nothing. They never run together with another check (`quietBusyRef`, and `lastCheckAtRef` keeps 6 seconds between checks).
4. The button "I've paid, check my payment", the 75-second automatic check and every message are unchanged.

When something goes wrong: spinner still long with the tab in front means Safaricom itself is slow (check the Render logs for the callback time). A refusal message after pressing the button right after a quiet check: the server's 5-second limit; wait a moment.

---

## ADDED (Week 30 Day 3): the top card of the receipt page shows the M-Pesa code, then the thank-you

**Related files:** [ReceiptCodeBox.js](../../../../src/components/shop/ReceiptCodeBox.js) | [guide](ReceiptCodeBox.md) | [useReceiptCode.md](../../hooks/useReceiptCode.md) | [receiptCode.md](../../lib/receiptCode.md)

What changed in `PaidView`:
1. The top card now reads: tick, "Payment received", "KES X paid to <shop>", then the code, then "Thank you for your order. <Shop> has your order."
2. The inline receipt box (which drew nothing when the code was missing) is replaced by `<ReceiptCodeBox slug orderId receipt />`: the dashed orange box when we have the code, a thin "Get my M-Pesa code" pill when not, a quiet "Getting your code…" while asking, and one calm SMS line if the shopper's tap finds nothing. No button after that.
3. `receiptShopName` is read from the saved shop name (fallback "the shop"), like the contact card.

Why: quiet checks can settle the payment before Safaricom's callback, which carries the code. The API now saves the late code ([receiptBackfill.service.md](../../../../../api/docs/src/services/receiptBackfill.service.md)); this card shows it.

When something goes wrong: the pill never turns into the code means the callback never arrived (check the Render logs); the shopper has the code in the M-Pesa SMS.

Nothing important removed: only the old inline receipt box (replaced by the component with the same dashed box when a code exists) and the line "Thank you! The shop has your order." (reworded into the new card). Every other section of `PaidView` is unchanged.

---

## ADDED (Week 30 Day 3): the spinner stops after 75 seconds

**Related files:** [paymentCheckAnswer.md](../../lib/paymentCheckAnswer.md) | [WaitingPaymentCheck.md](../market/WaitingPaymentCheck.md)

In `WaitingView`, when `waitStage(waitedSec)` is `expired` (75 seconds), `stuck` is true: the phone drawing, the three steps, the spinner and the countdown are replaced by `StuckNote`: "M-Pesa has not confirmed yet. If you got an M-Pesa SMS, your payment is safe. It can take a minute to show here. Please do not pay again." The check button stays, and reads "Check my payment". The other-number help below it is unchanged. The background polling and quiet checks keep running, so a payment that confirms later still takes the shopper to the receipt.

**Why:** the spinner never stopped by itself, so a shopper whose callback was lost watched it turn for ever.

**When something goes wrong:** the screen still shows the spinner past 75 seconds means `waitedSec` is not advancing (a stuck clock): see the waiting-clock effect.

**Nothing important removed:** the earlier blocks were wrapped in conditions, not deleted.


## ADDED (Week 30 Day 4, item names on the card)

When the payment is confirmed, the paid receipt line now also gets `itemsText: itemsLabel(order.items)` from the shop's own answer (name and quantity of every line). See [myOrderInfo.md](../../lib/myOrderInfo.md).

---

## UPDATE (Week 31 Day 5): a Cancel button on the waiting and the failed screens

RELATED FILES

- [apps/web/src/components/shop/CancelPaymentButton.js](../../../../src/components/shop/CancelPaymentButton.js): the shared button
- [apps/web/docs/src/components/shop/CancelPaymentButton.md](CancelPaymentButton.md): its guide
- [apps/web/tests/cancelPaymentWiring.test.mjs](../../../../tests/cancelPaymentWiring.test.mjs): proves both screens use it

---

WHY THIS CHANGED

The waiting screen had "I've paid, check my payment" and "use a different number" but no clear way out. The failed screen had only a small underlined link, easy to miss. A customer who tapped Pay by mistake could not simply cancel.

---

WHAT CHANGED

- WAITING screen: a Cancel and go back button at the bottom, from the first second. The first tap asks "Go back to the form?" and says the money may still be taken if the PIN was already entered. Keep waiting closes the question. Yes, go back returns to the form.
- FAILED screen: the same button, one tap (nothing can be charged any more). It sits under Try again and the different-number box.
- Nothing is cancelled on the server. "Go back" is the same action "use a different number" already used (onChangeDetails: the checkout forgets the slip and shows the form). If the customer had already paid, the order still appears under My orders.

---

LINES ADDED (each with a Week 31 Day 5 comment)

- the import of CancelPaymentButton
- onChangeDetails given to WaitingView at its call and in its parameters
- the Cancel block at the bottom of WaitingView
- the Cancel block in FailedView

---

LINES REMOVED OR CHANGED, AND WHY

- WaitingView's parameter line gained onChangeDetails (the line was rewritten with one more name).
- The small underlined link "Start over with new details" in FailedView was replaced by the shared button. It did exactly the same thing (called onChangeDetails). Keeping both would show two buttons for one action.
Nothing else was removed.

---

SAFETY

The waiting screen asks first, because the M-Pesa request may still be on the customer's phone. The failed screen does not ask. No new server call.

---

TESTS

tests/cancelPaymentWiring.test.mjs (9 tests). The click behaviour was also checked once in a real browser: one tap on the failed screen, ask then Keep waiting or Yes on the waiting screen.

---

WHEN SOMETHING GOES WRONG

Symptom: the Cancel button does nothing on the waiting screen. Cause: onChangeDetails was not passed to WaitingView. Fix: check the WaitingView call. Symptom: a Cancel shows on the paid screen. Cause: it was added to PaidView by mistake; test 4 fails.
