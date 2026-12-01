# **DeliveryNumberBox.js**

**FILE:** `apps/web/src/components/shop/DeliveryNumberBox.js`

## RELATED FILES

- [src/components/shop/DeliveryNumberBox.js](../../../../src/components/shop/DeliveryNumberBox.js) : the code itself
- [src/lib/checkoutApi.js](../../../../src/lib/checkoutApi.js) : saveDeliveryPhone
- [src/lib/shopContacts.js](../../../../src/lib/shopContacts.js) : prettyNumber
- [src/components/shop/PaymentStatus.js](../../../../src/components/shop/PaymentStatus.js) : PaidView places it

## IF YOU ONLY READ THIS PART

An optional box on the receipt. The shopper types a number for delivery, the API cleans and stores it, the owner's WhatsApp button uses it. Empty means "use my M-Pesa number".

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/components/shop/DeliveryNumberBox.js   (Delivery tracker: the optional "Number for delivery" box)


### RELATED FILES

  apps/web/docs/src/components/shop/DeliveryNumberBox.md  (its guide, line by line)
  apps/web/src/lib/checkoutApi.js  (saveDeliveryPhone: PATCH the number onto the paid order)
  apps/web/src/lib/shopContacts.js  (prettyNumber: shows 0711 000 001 instead of 254711000001)
  apps/web/src/components/shop/PaymentStatus.js  (PaidView places this after the shop's contact card)
  apps/api/src/controllers/orderTracking.controller.js  (saveDeliveryPhone: cleans and stores the number)
  apps/api/src/utils/deliveryRules.js  (cleanDeliveryPhone: the rule that decides what is a good number)


### WHY THIS FILE EXISTS

  After paying, the shopper may want the shop to call or WhatsApp a different number than the one that paid on M-Pesa
  (a spouse, a rider, an office). This box saves that number on the order.


### WHY IMPORTANT

  The owner's "WhatsApp" button uses this number first. Without it the owner would contact the M-Pesa number, which may be
  a phone nobody is watching.


### DANGER

  1. Optional: nothing may force the shopper to fill it. Empty means "use my M-Pesa number".
  2. The API decides what a valid number is. This file only shows the API's words when it refuses.
  3. The number is personal: it is never shown on the shop's public pages, only to the owner of this order.


### WHAT IT SOLVES

  Wanjiru pays from her work line but wants delivery calls on 0712 345 678. She types it, presses Save, sees a tick.


### SYSTEM DESIGN

  Architecture: client island with local form state; the rules live in the API (defence in depth). Layer: component.
  Flow: input -> saveDeliveryPhone -> PATCH /v1/storefront/:slug/orders/:orderId/delivery-phone -> orders.delivery_phone.
  In: slug, order. Out: markup. Must never: show another order's number or store anything in the browser.


### SYSTEM DESIGN PRINCIPLE

  Server is the judge (validation lives in the API), fail soft, least data (one number, nothing else).


### RULES

  1. Empty text clears the number (the API treats empty as null).
  2. Saving shows a tick with the number as the shop will see it.
  3. A refusal shows the API's own sentence under the box.


### DECISIONS

  Not a required field and not on the checkout page: the shopper may not know yet whom to give, and checkout stays short.


### WHERE USED

  PaymentStatus.js PaidView.


### TRADEOFFS

  Gain: more reachable customer. Cost: one more small box on the receipt.


### HOW TO USE

  <DeliveryNumberBox slug={slug} order={order} />   // order.deliveryPhone is the saved number or null


### REUSE IN FUTURE PROJECTS

  1. Salon app: "Number to reach you on the day".
  2. Farm marketplace: "Number for the driver to call".
  Checklist: copy file, rename the API helper, keep the empty-clears rule and tick state.


### WHEN SOMETHING GOES WRONG

  - Symptom: "Enter a valid phone number". Cause: not a Kenyan mobile number. Fix: 07.., 01.. or +254..
  - Symptom: "This order is not open for delivery". Cause: order already delivered. Expected.
  - Symptom: Save does nothing. Cause: offline; the message under the box says so.


### EXPLAINED PIECE BY PIECE

  value/saved/saving/error: what is typed, what the shop will use, if we are talking to the server, what went wrong.
  handleSave: sends the number and shows the result.
  The markup: a label, an input, an error line, a Save button, a tick line when saved.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { useState } from 'react';
import { saveDeliveryPhone } from '../../lib/checkoutApi';
import { prettyNumber } from '../../lib/shopContacts';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
export default function DeliveryNumberBox({ slug, order }) {
  const [saved, setSaved] = useState(order.deliveryPhone || '');
  const [value, setValue] = useState(prettyNumber(order.deliveryPhone || ''));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [justSaved, setJustSaved] = useState(false);
```

In plain words: DeliveryNumberBox({ slug, order }): see HOW TO USE above. What the shop will use now (digits as stored) and what is typed in the box. True right after a successful save, so the tick shows once.

```js
  async function handleSave(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    setJustSaved(false);
    const r = await saveDeliveryPhone(slug, order.orderId, value.trim());
    setSaving(false);
    if (!r.ok) {
      setError((r.error.details && r.error.details.phone) || r.error.message);
      return;
    }
    const phone = (r.data && r.data.deliveryPhone) || '';
    setSaved(phone);
    setValue(prettyNumber(phone));
    setJustSaved(true);
  }
```

In plain words: The shopper pressed Save. Prefer the API's field sentence, else its general message.

```js
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4">
      <h3 className="text-base font-semibold text-brand-navy">Number for delivery</h3>
      <p className="mt-1 text-xs text-gray-500">Optional. The shop will use this number to reach you. If you leave it empty, we use your M-Pesa number.</p>
      <form onSubmit={handleSave} noValidate className="mt-3">
        <label htmlFor="delivery-phone" className="sr-only">Number for delivery</label>
        <input
          id="delivery-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={20}
          value={value}
          onChange={(e) => { setValue(e.target.value); setJustSaved(false); }}
          placeholder="e.g. 0712 345 678"
          className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base text-brand-navy outline-none focus:border-brand-navy focus:ring-1 focus:ring-brand-navy"
        />
        {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
        {justSaved && (
          <p className="mt-2 rounded-lg bg-green-50 p-2 text-sm font-semibold text-green-800">
            {saved ? `✓ Saved. The shop will use ${prettyNumber(saved)}.` : '✓ Cleared. The shop will use your M-Pesa number.'}
          </p>
        )}
        <button
          type="submit"
          disabled={saving}
          className="mt-3 h-12 w-full rounded-lg bg-brand-navy text-base font-bold text-white transition hover:bg-brand-navy-light active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save number'}
        </button>
      </form>
    </section>
  );
}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

## WHEN SOMETHING GOES WRONG

- Symptom: "Enter a valid phone number". Cause: not a Kenyan mobile. Fix: 07.., 01.. or +254...
- Symptom: "not open for delivery". Cause: order already delivered. Expected.
- Symptom: Save does nothing. Cause: offline; the message says so.
