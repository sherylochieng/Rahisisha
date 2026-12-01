# **ReceiptProgress.js**

**FILE:** `apps/web/src/components/shop/ReceiptProgress.js`

## RELATED FILES

- [src/components/shop/ReceiptProgress.js](../../../../src/components/shop/ReceiptProgress.js) : the code itself
- [src/components/shop/OrderTracker.js](../../../../src/components/shop/OrderTracker.js) : drawing
- [src/hooks/useOrderProgress.js](../../../../src/hooks/useOrderProgress.js) : fresh status
- [src/components/shop/PaymentStatus.js](../../../../src/components/shop/PaymentStatus.js) : PaidView places it
- [src/components/shop/DeliveryNumberBox.js](../../../../src/components/shop/DeliveryNumberBox.js) : the number box it points to

## IF YOU ONLY READ THIS PART

Under the green tick: the four-step tracker, the delivery fee when set, and the three lines of "What happens next".

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/components/shop/ReceiptProgress.js   (Delivery tracker: tracker + "What happens next" on the receipt)


### RELATED FILES

  apps/web/docs/src/components/shop/ReceiptProgress.md  (its guide, line by line)
  apps/web/src/components/shop/OrderTracker.js  (the drawing of the four steps)
  apps/web/src/hooks/useOrderProgress.js  (keeps the status fresh)
  apps/web/src/lib/orderSteps.js  (the step rules)
  apps/web/src/components/shop/PaymentStatus.js  (PaidView places this under the "Payment received" card)
  apps/web/src/components/shop/DeliveryNumberBox.js  (the optional number the "What happens next" card talks about)


### WHY THIS FILE EXISTS

  Under the green tick the shopper should see where the order is and what to expect: a tracker, the delivery fee once the
  shop has set it, and three plain steps for what happens next.


### WHY IMPORTANT

  Delivery is arranged between the shop and the shopper. This card removes the "now what?" feeling after paying.


### DANGER

  1. Must only be shown for a PAID order (PaidView does that). It does not touch the waiting or failed screens.
  2. A failed refresh must keep showing the status we already had (never an error box on a receipt).


### WHAT IT SOLVES

  Wanjiru has paid. She sees "Step 1 of 4: Paid" and "1. Give a number for delivery, or contact the shop. 2. The shop
  confirms where to deliver and the delivery fee. 3. Pay the delivery fee to the shop." Later the tracker moves by itself.


### SYSTEM DESIGN

  Architecture: thin client component over a hook and a presentational component. Layer: component.
  Flow: PaidView -> ReceiptProgress -> useOrderProgress -> lookup API -> OrderTracker.
  In: slug, order (the receipt answer). Out: markup. Must never: save anything or touch the payment.


### SYSTEM DESIGN PRINCIPLE

  Separation of concerns, DRY (reuses the hook and tracker), fail soft, additive change to the receipt.


### RULES

  1. Starts from order.orderStatus (or 'paid') and updates when the lookup answers.
  2. Shows "Delivery fee: KES x" only when the shop set one.
  3. The three "What happens next" lines are fixed wording; they never promise a time.


### DECISIONS

  Delivery fee is paid to the shop directly (not through the app), so the wording says "pay the delivery fee to the shop".


### WHERE USED

  PaymentStatus.js PaidView.


### TRADEOFFS

  Gain: calm receipt. Cost: one small request per minute while the receipt is open.


### HOW TO USE

  <ReceiptProgress slug={slug} order={order} />


### REUSE IN FUTURE PROJECTS

  1. Salon app: "What happens next" after booking (arrive, pay the rest at the salon).
  2. School fee tracker: after paying, "the school will confirm and issue the receipt".
  Checklist: copy file, change the three lines, keep the hook and tracker.


### WHEN SOMETHING GOES WRONG

  - Symptom: tracker never moves. Cause: lookup call failing. Fix: see useOrderProgress guide.
  - Symptom: fee not shown. Cause: the shop has not saved one. Expected.


### EXPLAINED PIECE BY PIECE

  rows: a one-order list so the shared hook can be reused.
  fresh: that row with the latest status and fee.
  The markup: tracker card, then the "What happens next" card.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { useMemo } from 'react';
import { OrderTracker } from './OrderTracker';
import { useOrderProgress } from '../../hooks/useOrderProgress';
import { formatKes } from '../../lib/format';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
export default function ReceiptProgress({ slug, order }) {
  const rows = useMemo(
    () => [{ orderId: order.orderId, slug, state: 'paid', orderStatus: order.orderStatus, deliveryFeeCents: order.deliveryFeeCents }],
    [order.orderId, order.orderStatus, order.deliveryFeeCents, slug]
  );
  const fresh = useOrderProgress(rows)[0];
  const status = fresh.orderStatus || order.orderStatus || 'paid';
  const fee = Number.isInteger(fresh.deliveryFeeCents) ? fresh.deliveryFeeCents : Number.isInteger(order.deliveryFeeCents) ? order.deliveryFeeCents : null;
```

In plain words: ReceiptProgress({ slug, order }): see HOW TO USE above. One row in the same shape the orders page uses, so the same hook serves both screens. Before the first answer, use what the receipt itself already knew.

```js
  return (
    <>
      {/* ── Where the order is ── */}
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <OrderTracker status={status} />
        {fee !== null && (
          <p className="mt-3 rounded-lg bg-gray-50 p-2 text-center text-sm text-brand-navy">
            Delivery fee: <span className="font-bold">{formatKes(fee)}</span>. Pay it to the shop.
          </p>
        )}
      </section>
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
      {/* ── What to expect ── */}
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h3 className="text-base font-semibold text-brand-navy">What happens next</h3>
        <ol className="mt-3 space-y-2 text-sm text-gray-700">
          <li className="flex gap-3"><span className="font-bold text-brand-orange">1.</span><span>Give a number for delivery below, or contact the shop.</span></li>
          <li className="flex gap-3"><span className="font-bold text-brand-orange">2.</span><span>The shop confirms where to deliver and the delivery fee.</span></li>
          <li className="flex gap-3"><span className="font-bold text-brand-orange">3.</span><span>You pay the delivery fee to the shop.</span></li>
        </ol>
      </section>
    </>
  );
}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

## WHEN SOMETHING GOES WRONG

- Symptom: tracker never moves. Cause: lookup call failing. Fix: see the useOrderProgress guide.
- Symptom: no fee line. Cause: the shop has not set a fee. Expected.
