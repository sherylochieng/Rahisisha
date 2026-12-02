# **OrderFeeForm.js**

**FILE:** `apps/web/src/components/owner/orders/OrderFeeForm.js`

## RELATED FILES

- [apps/web/src/components/owner/orders/OrderFeeForm.js](../../../../../src/components/owner/orders/OrderFeeForm.js) : the code itself
- [apps/web/src/lib/api.js](../../../../../src/lib/api.js) : api.saveDeliveryFee (PATCH /orders/:id/delivery-fee)
- [apps/web/src/lib/kesToCents.js](../../../../../src/lib/kesToCents.js) : kesToCents: "200" or "200.50" to cents
- [apps/web/src/lib/centsToKes.js](../../../../../src/lib/centsToKes.js) : centsToKes: cents back to the text in the box
- [apps/web/src/components/owner/orders/OrderDetailPanel.js](../../../../../src/components/owner/orders/OrderDetailPanel.js) : the parent: shows it on paid, packed and sent orders
- [apps/web/src/components/owner/OrderActions.js](../../../../../src/components/owner/OrderActions.js) : the older page's version of this box (kept for the /orders/[id] page)
- [apps/api/src/controllers/orderDelivery.controller.js](../../../../../../api/src/controllers/orderDelivery.controller.js) : saveDeliveryFee: the API door and its rules

## WHY THIS FILE EXISTS

the owner agrees a delivery fee with the customer and types it here. Saving it unlocks the "Delivery fee and how to pay" WhatsApp message.

## WHY IMPORTANT

the fee is money the customer pays you directly. A wrong amount here is a wrong amount in the message.

## DANGER

- The API stores CENTS; the box takes shillings. Always convert with kesToCents.
- null clears the fee.
- After a save the PARENT must update its copy (onSaved), otherwise the fee message stays disabled.
- The API only accepts a fee on paid, packed or sent orders (409 otherwise).

## WHAT IT SOLVES

Real life: Amina agrees KES 200 with Wanjiru, types 200, taps Save fee; the Send button next to "Delivery fee and how to pay" turns on.

## SYSTEM DESIGN PRINCIPLE

separation of concerns (conversion in lib, saving in api.js, this file only the form), defence in depth (the API repeats the limits).

## SYSTEM DESIGN

web component layer with small local state (the typed text, busy, message). Panel -> OrderFeeForm({ order, onSaved }) -> api.saveDeliveryFee -> API. Depends on two number helpers.

## RULES

- Empty box clears the fee.
- A bad amount shows "Enter a fee like 200 or 200.50."
- API errors show the API's own message for the box.
- One save at a time (busy).

## HOW TO USE

<OrderFeeForm order={order} onSaved={(cents) => ...} />

## REUSE IN FUTURE PROJECTS

a salon booking app (a travel fee for a home visit), a farm produce marketplace (a transport fee). Copy the component, change the api call and the label.

## WHEN SOMETHING GOES WRONG

"Could not save" with a 409 -> the order is unpaid, delivered or cancelled. Saved but the Send button stays grey -> onSaved did not update the panel's order.

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  the text box   the amount in shillings, filled from the saved fee.
- PIECE 2  save()         turn shillings into cents, send it, tell the parent.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
'use client';
```

```js
import { useState } from 'react';
import { api } from '../../../lib/api';
import { kesToCents } from '../../../lib/kesToCents';
import { centsToKes } from '../../../lib/centsToKes';
import { formatKes } from '../../../lib/format';
```

```js
export default function OrderFeeForm({ order, onSaved }) {
  // PIECE 1: what is typed, a status line, "something is running", the last error.
  const [fee, setFee] = useState(centsToKes(order.deliveryFeeCents));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
```
- PIECE 1: what is typed, a status line, "something is running", the last error.

```js
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setMsg('');
    const text = fee.trim();
    const cents = text === '' ? null : kesToCents(text);
    if (text !== '' && cents === null) {
      setError('Enter a fee like 200 or 200.50.');
      return;
    }
    setBusy(true);
    try {
      await api.saveDeliveryFee(order.orderId, cents);
      setMsg(cents === null ? 'Fee cleared.' : `Saved: ${formatKes(cents)}`);
      onSaved(cents);
    } catch (err) {
      setError((err.details && err.details.deliveryFeeCents) || err.message || 'Could not save the fee. Try again.');
    } finally {
      setBusy(false);
    }
  }
```
**What it does, in plain words:** PIECE 2: validate, convert, save, tell the parent.

```js
  return (
    <form onSubmit={save} noValidate>
      <label htmlFor={`fee-${order.orderId}`} className="text-sm font-semibold text-brand-navy">Delivery fee (KES)</label>
      <div className="mt-1 flex gap-2">
        <input
          id={`fee-${order.orderId}`}
          inputMode="decimal"
          value={fee}
          onChange={(e) => { setFee(e.target.value); setMsg(''); }}
          placeholder="e.g. 200"
          className="h-10 min-w-0 flex-1 rounded-xl border border-gray-300 px-3 text-base text-brand-navy outline-none focus:border-brand-navy"
        />
        <button type="submit" disabled={busy} className="h-10 rounded-xl bg-brand-orange px-4 text-sm font-bold text-white disabled:opacity-60">
          Save fee
        </button>
      </div>
      {msg && <p className="mt-1 text-sm font-semibold text-green-700">{msg}</p>}
      {error && <p role="alert" className="mt-1 text-sm text-red-600">{error}</p>}
    </form>
  );
}
```

## If you only read this part

- **What it is:** the owner agrees a delivery fee with the customer and types it here. Saving it unlocks the "Delivery fee and how to pay" WhatsApp message.
- **Real life:** Real life: Amina agrees KES 200 with Wanjiru, types 200, taps Save fee; the Send button next to "Delivery fee and how to pay" turns on.
- **Use it like this:** <OrderFeeForm order={order} onSaved={(cents) => ...} />
- **If it breaks:** "Could not save" with a 409 -> the order is unpaid, delivered or cancelled. Saved but the Send button stays grey -> onSaved did not update the panel's order.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
