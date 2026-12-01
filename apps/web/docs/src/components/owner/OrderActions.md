# **OrderActions.js**

**FILE:** `apps/web/src/components/owner/OrderActions.js`

## RELATED FILES

- [src/components/owner/OrderActions.js](../../../../src/components/owner/OrderActions.js) : the code itself
- [src/app/(authed)/orders/[id]/page.js](../../../../src/app/%28authed%29/orders/[id]/page.js) : the page that renders it
- [src/lib/api.js](../../../../src/lib/api.js) : saveDeliveryFee, updateOrderStatus
- [src/lib/orderSteps.js](../../../../src/lib/orderSteps.js) : nextStepsFor
- [src/lib/deliveryMessage.js](../../../../src/lib/deliveryMessage.js) : contact links

## IF YOU ONLY READ THIS PART

The owner's controls for one order: contact buttons, delivery fee (shillings typed, cents sent), and the status buttons the API accepts. After every success the page re-reads.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/components/owner/OrderActions.js   (Delivery tracker: the owner's order screen controls)


### RELATED FILES

  apps/web/docs/src/components/owner/OrderActions.md  (its guide, line by line)
  apps/web/src/app/(authed)/orders/[id]/page.js  (the server page that reads the order and renders this island)
  apps/web/src/lib/api.js  (api.saveDeliveryFee and api.updateOrderStatus)
  apps/web/src/lib/orderSteps.js  (nextStepsFor: which buttons to show; isAwaitingDelivery: when the fee box is open)
  apps/web/src/lib/deliveryMessage.js  (ownerContactLinks: the Call and WhatsApp buttons with the typed greeting)
  apps/web/src/lib/kesToCents.js and apps/web/src/lib/centsToKes.js  (shillings text <-> cents)
  apps/web/src/components/shop/OrderTracker.js  (the four-step picture)
  apps/web/src/components/owner/DeleteProductButton.js  (the same "call api, then router.refresh()" pattern)
  apps/api/src/controllers/orderDelivery.controller.js  (fee endpoint) and orders.controller.js (status endpoint)


### WHY THIS FILE EXISTS

  The owner needs four things on one order: reach the customer, set the delivery fee, and move the order along
  (packed, sent, delivered). They all react to taps and call the API, so they live in one client island and the page stays a
  server page.


### WHY IMPORTANT

  This is where the shopper's tracker actually moves. If a button here is wrong, shoppers see the wrong step.


### DANGER

  1. The fee is money. It is typed in shillings, turned to cents by kesToCents, and the API checks it again. Never send
     shillings as cents (KES 200 must travel as 20000).
  2. Buttons come only from nextStepsFor, which mirrors the API; the API still refuses illegal jumps (409).
  3. After each success the page is re-read (router.refresh()) so the screen never shows a stale status.


### WHAT IT SOLVES

  Amina opens order 3F9A2B, taps WhatsApp (message typed already), agrees KES 200, types 200, Save fee, then "Mark as packed".


### SYSTEM DESIGN

  Architecture: client island over a server page; the API is the judge. Layer: component.
  Flow: owner tap -> api.* -> API route -> controller -> Postgres (row security per shop) -> router.refresh() -> server page.
  In: order (the detail JSON). Out: markup. Must never: guess a status; it always re-reads after a change.


### SYSTEM DESIGN PRINCIPLE

  Server is the source of truth, defence in depth (cents check here, in the API and in the database), DRY (reuses helpers).


### RULES

  1. Fee box only for paid, packed or sent orders. Empty text clears the fee.
  2. One action at a time: all buttons switch off while one is running.
  3. Errors show under the button in the API's own words.


### DECISIONS

  Cancel and refunds are not here on purpose (postponed until reconciliation work).


### WHERE USED

  app/(authed)/orders/[id]/page.js.


### TRADEOFFS

  Gain: simple, always correct after refresh. Cost: a short page reload per tap.


### HOW TO USE

  <OrderActions order={order} />   // order = data from GET /v1/orders/:id/detail


### REUSE IN FUTURE PROJECTS

  1. Salon app: "Mark as confirmed / arrived / done" and a "call-out fee" box.
  2. Farm marketplace: "Mark as picked / on the lorry / received" and a transport fee box.
  Checklist: copy file, rename the two api helpers, keep cents conversion and refresh.


### WHEN SOMETHING GOES WRONG

  - Symptom: "Enter a fee like 200 or 200.50". Cause: text not a price. Fix: digits and optional dot only.
  - Symptom: 409 on a button. Cause: the order changed elsewhere. Fix: reload; the buttons update.
  - Symptom: Call/WhatsApp missing. Cause: no valid number on the order. Fix: ask the customer.


### EXPLAINED PIECE BY PIECE

  fee/feeMsg/busy/error: typed fee, its message, "something is running", last error.
  saveFee: text -> cents -> API -> refresh.
  move: status -> API -> refresh.
  Markup: tracker, contact buttons, fee box, status buttons.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { useState } from 'react';
import { useRouter } from 'next/navigation';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
import { api } from '../../lib/api';
import { kesToCents } from '../../lib/kesToCents';
import { centsToKes } from '../../lib/centsToKes';
import { formatKes } from '../../lib/format';
import { isAwaitingDelivery, nextStepsFor } from '../../lib/orderSteps';
import { ownerContactLinks } from '../../lib/deliveryMessage';
import { OrderTracker } from '../shop/OrderTracker';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
export default function OrderActions({ order }) {
  const router = useRouter();
  const [fee, setFee] = useState(centsToKes(order.deliveryFeeCents));
  const [feeMsg, setFeeMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
```

In plain words: OrderActions({ order }): see HOW TO USE above. What is typed in the fee box (shillings text) and the message under it. True while any call is running; error is the last refusal.

```js
  const open = isAwaitingDelivery(order.status);
  const links = ownerContactLinks(order);
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
  async function saveFee(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setFeeMsg('');
    const text = fee.trim();
    const cents = text === '' ? null : kesToCents(text);
    if (text !== '' && cents === null) {
      setError('Enter a fee like 200 or 200.50.');
      return;
    }
    setBusy(true);
    try {
      await api.saveDeliveryFee(order.orderId, cents);
      setFeeMsg(cents === null ? 'Fee cleared.' : `Saved: ${formatKes(cents)}`);
      router.refresh();
    } catch (err) {
      setError((err.details && err.details.deliveryFeeCents) || err.message || 'Could not save the fee. Try again.');
    } finally {
      setBusy(false);
    }
  }
```

In plain words: saveFee(): turn the typed shillings into cents and save (empty clears).

```js
  async function move(status) {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await api.updateOrderStatus(order.orderId, status);
      router.refresh();
    } catch (err) {
      setError(err.message || 'Could not update the order. Try again.');
    } finally {
      setBusy(false);
    }
  }
```

In plain words: move(status): ask the API to move the order along, then re-read the page.

```js
  return (
    <div className="space-y-4">
      {/* Where the order is, same picture the shopper sees. Only for the four delivery steps. */}
      {['paid', 'packed', 'sent', 'delivered'].includes(order.status) && (
        <section className="rounded-2xl border border-gray-100 bg-white p-4">
          <OrderTracker status={order.status} />
        </section>
      )}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
      {/* Reach the customer: uses their delivery number first. */}
      {open && (
        <section className="rounded-2xl border border-gray-100 bg-white p-4">
          <h2 className="text-base font-semibold text-brand-navy">Contact the customer</h2>
          {links.number ? (
            <>
              <p className="mt-1 text-sm text-gray-600">
                {order.deliveryPhone ? 'Delivery number' : 'M-Pesa number'}: <span className="font-semibold text-brand-navy">{links.pretty}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className="flex h-11 flex-1 items-center justify-center rounded-lg bg-brand-orange px-4 text-sm font-bold text-white hover:opacity-90 active:scale-95">
                  WhatsApp
                </a>
                <a href={links.call} className="flex h-11 flex-1 items-center justify-center rounded-lg border-2 border-brand-navy px-4 text-sm font-bold text-brand-navy hover:bg-gray-50 active:scale-95">
                  Call
                </a>
              </div>
            </>
          ) : (
            <p className="mt-1 text-sm text-gray-600">There is no valid phone number on this order.</p>
          )}
        </section>
      )}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
      {/* Delivery fee: agreed with the customer, paid to the shop. */}
      {open && (
        <section className="rounded-2xl border border-gray-100 bg-white p-4">
          <h2 className="text-base font-semibold text-brand-navy">Delivery fee</h2>
          <p className="mt-1 text-xs text-gray-500">In shillings. The customer sees it on their receipt and pays it to you directly.</p>
          <form onSubmit={saveFee} noValidate className="mt-3 flex gap-2">
            <label htmlFor="delivery-fee" className="sr-only">Delivery fee in shillings</label>
            <input
              id="delivery-fee"
              inputMode="decimal"
              value={fee}
              onChange={(e) => { setFee(e.target.value); setFeeMsg(''); }}
              placeholder="e.g. 200"
              className="h-11 min-w-0 flex-1 rounded-lg border border-gray-300 px-3 text-base text-brand-navy outline-none focus:border-brand-navy"
            />
            <button type="submit" disabled={busy} className="h-11 rounded-lg bg-brand-navy px-4 text-sm font-bold text-white disabled:opacity-60">
              Save fee
            </button>
          </form>
          {feeMsg && <p className="mt-2 text-sm font-semibold text-green-700">{feeMsg}</p>}
        </section>
      )}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
      {/* Move the order along. Only the buttons the API accepts from this step. */}
      {nextStepsFor(order.status).length > 0 && (
        <section className="rounded-2xl border border-gray-100 bg-white p-4">
          <h2 className="text-base font-semibold text-brand-navy">Update the order</h2>
          <div className="mt-3 flex flex-col gap-2">
            {nextStepsFor(order.status).map((step) => (
              <button
                key={step.status}
                type="button"
                onClick={() => move(step.status)}
                disabled={busy}
                className="h-11 rounded-lg bg-brand-orange px-4 text-sm font-bold text-white hover:opacity-90 active:scale-95 disabled:opacity-60"
              >
                {step.label}
              </button>
            ))}
          </div>
        </section>
      )}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

## WHEN SOMETHING GOES WRONG

- Symptom: "Enter a fee like 200". Cause: text is not a price. Fix: digits and an optional dot.
- Symptom: 409 on a button. Cause: order changed elsewhere. Fix: reload.
- Symptom: no Call/WhatsApp. Cause: no valid number on the order.
