# **CheckoutDeliveryNote.js**

**FILE:** `apps/web/src/components/shop/CheckoutDeliveryNote.js`

## RELATED FILES

- [src/components/shop/CheckoutDeliveryNote.js](../../../../src/components/shop/CheckoutDeliveryNote.js) : the code itself
- [src/components/shop/CheckoutForm.js](../../../../src/components/shop/CheckoutForm.js) : shows it under the total
- [src/lib/baskets.js](../../../../src/lib/baskets.js) : shopNameFor

## IF YOU ONLY READ THIS PART

One sentence under the basket total: delivery is arranged after you pay and the shop will contact you. The shop name is read after the first paint to avoid a hydration mismatch.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/components/shop/CheckoutDeliveryNote.js   (Delivery tracker: the "delivery is arranged after you pay" note)


### RELATED FILES

  apps/web/docs/src/components/shop/CheckoutDeliveryNote.md  (its guide, line by line)
  apps/web/src/components/shop/CheckoutForm.js  (shows this under the basket total)
  apps/web/src/lib/baskets.js  (shopNameFor: the shop's saved name from the phone's notebook)


### WHY THIS FILE EXISTS

  Before paying, the shopper should know how delivery works: it is arranged after payment, by the shop. This small note says
  so and names the shop. It replaces the older one-line sentence.


### WHY IMPORTANT

  Nobody is surprised after paying. It also tells the shopper where to find the shop's contacts (the receipt).


### DANGER

  1. The shop name comes from localStorage, which the server cannot see. Reading it during the first render would make the
     server page and the phone disagree (hydration error). So the name is read AFTER the first paint (useEffect).
  2. It must not change the checkout's payment steps in any way. It is only a sentence.


### WHAT IT SOLVES

  Wanjiru reads "Delivery is arranged after you pay. Amina's Boutique will contact you, or you can contact them from your
  receipt." and does not wonder how the dress will reach her.


### SYSTEM DESIGN

  Architecture: tiny client component. Layer: component. Flow: CheckoutForm -> CheckoutDeliveryNote -> localStorage name.
  In: slug. Out: markup. Must never: fetch, or block the checkout.


### SYSTEM DESIGN PRINCIPLE

  Separation of concerns (the checkout form stays about paying), fail soft (no name -> "the shop").


### RULES

  1. First paint says "the shop"; after mount it says the saved name when there is one.
  2. Wording is fixed and promises no delivery time.


### DECISIONS

  Own file instead of editing the sentence inline, so the wording can change in one place.


### WHERE USED

  CheckoutForm.js.


### TRADEOFFS

  Gain: no hydration mismatch. Cost: the name appears a moment after the page.


### HOW TO USE

  <CheckoutDeliveryNote slug={slug} />


### REUSE IN FUTURE PROJECTS

  1. Salon app: "Your stylist will confirm the time after you pay."
  2. Farm marketplace: "The farmer will arrange the pickup after you pay."
  Checklist: copy file, change the sentence, keep the useEffect name read.


### WHEN SOMETHING GOES WRONG

  - Symptom: React hydration warning in the console. Cause: reading localStorage in the first render. Fix: keep it in useEffect.
  - Symptom: always "the shop". Cause: the phone has never saved the shop's name. Expected for a first visit.


### EXPLAINED PIECE BY PIECE

  name: what we call the shop, starts as "the shop".
  useEffect: after the first paint, reads the saved name.
  The markup: a small truck sign and the sentence.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { useEffect, useState } from 'react';
import { shopNameFor } from '../../lib/baskets';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
export default function CheckoutDeliveryNote({ slug }) {
  const [name, setName] = useState('the shop');
```

In plain words: CheckoutDeliveryNote({ slug }): see HOW TO USE above. Starts as "the shop" so the server page and the first phone paint are identical.

```js
  useEffect(() => {
    try {
      setName(shopNameFor(window.localStorage, slug) || 'the shop');
    } catch {
    }
  }, [slug]);
```

In plain words: After the first paint, use the shop's real name when this phone knows it. storage blocked: keep "the shop"

```js
  return (
    <p className="mt-2 flex items-start gap-2 text-xs text-gray-500">
      <span aria-hidden="true">🚚</span>
      <span>Delivery is arranged after you pay. {name} will contact you, or you can contact them from your receipt.</span>
    </p>
  );
}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

## WHEN SOMETHING GOES WRONG

- Symptom: hydration warning. Cause: reading localStorage in the first render. Fix: keep it in useEffect.
- Symptom: always "the shop". Cause: this phone never saved the shop name. Expected on a first visit.

## CHANGED (icon and wording)

The truck emoji is replaced by the delivery icon (`ti ti-truck-delivery`, orange) inside a soft grey box, and the sentence is now: "**Delivery is arranged after you pay.** <Shop name> will contact you after payment to arrange delivery." The fallback while the name is unknown is "The shop" (capital T, because it now starts the sentence). Nothing else about the checkout changed, and the shop name is still read after the first paint to avoid a hydration mismatch.
