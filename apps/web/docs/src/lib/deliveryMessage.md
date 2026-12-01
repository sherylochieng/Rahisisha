# **deliveryMessage.js**

**FILE:** `apps/web/src/lib/deliveryMessage.js`

## RELATED FILES

- [src/lib/deliveryMessage.js](../../../src/lib/deliveryMessage.js) : the code itself
- [tests/deliveryMessage.test.mjs](../../../tests/deliveryMessage.test.mjs) : tests
- [src/lib/shopContacts.js](../../../src/lib/shopContacts.js) : link helpers reused
- [src/components/owner/OrderActions.js](../../../src/components/owner/OrderActions.js) : shows the buttons
- [src/app/(authed)/orders/[id]/page.js](../../../src/app/%28authed%29/orders/[id]/page.js) : passes the order in

## IF YOU ONLY READ THIS PART

Builds the owner's typed WhatsApp greeting and picks the number: delivery number first, M-Pesa number second. No phone or amount appears inside the message.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/lib/deliveryMessage.js

### RELATED FILES

- apps/web/docs/src/lib/deliveryMessage.md : the guide for this file
- apps/web/tests/deliveryMessage.test.mjs : tests for every rule
- apps/web/src/lib/shopContacts.js : whatsappHref, telHref, prettyNumber reused here
- apps/web/src/components/owner/OrderActions.js : shows the Call / WhatsApp buttons built here
- apps/web/src/app/(authed)/orders/[id]/page.js : the owner order screen that passes the order in
- apps/api/src/controllers/orderDelivery.controller.js : the detail endpoint that gives customer, items, deliveryPhone


### WHY THIS FILE EXISTS

When the owner opens a paid order they should be able to tap one button and land in a
WhatsApp chat with the customer, with the question already typed: "Hi Wanjiru, we got your
order 3F9A2B (Red dress x1). Where should we deliver it? ...". This file builds that message
and the call/WhatsApp links, choosing the best phone number.


### WHY IMPORTANT

It is the owner's shortcut for the delivery step. Without it the owner copies numbers by hand.


### DANGER

- Using the wrong number sends delivery questions to a stranger. Rule: the number the shopper
  gave for delivery wins; else the M-Pesa number (customer phone).
- A number that is not 254XXXXXXXXX builds no link (empty string), never a broken one.


### WHAT IT SOLVES

Real life: Amina taps "WhatsApp" on order 3F9A2B. WhatsApp opens on Wanjiru's delivery number
with the greeting typed. Amina only presses send.


### SYSTEM DESIGN

Architecture: functional core. Layer: lib.
Flow: order detail JSON -> [deliveryMessage.js] -> OrderActions buttons -> wa.me / tel: links
In: the owner order detail. Out: strings. Never: fetches, reads the page, or draws.
Scaling: tiny string work. Bad input: missing names/items still give a sensible message.
Neighbour: shopContacts.js owns the link building so there is one copy of it.


### SYSTEM DESIGN PRINCIPLE

DRY (reuses shopContacts helpers), single source of truth for the message wording,
least data (the message holds first name, short ref and item names only: no phone, no amount).


### RULES

- Order reference = first 6 characters of the order id, uppercase (readable on the phone).
- Number used = deliveryPhone if valid, else customer phone, else none.
- At most 3 item names are listed, then "and 2 more".


### DECISIONS

Alternative: a full 36-character id in the message. Rejected: nobody types that.


### WHERE USED

owner order screen.


### TRADEOFFS

+ Owner saves typing. - The short ref is not guaranteed unique; it is for people, not for lookups.


### HOW TO USE

  const links = ownerContactLinks(order); // { number, pretty, whatsapp, call, ref, message }
  <a href={links.whatsapp}>WhatsApp</a>


### REUSE IN FUTURE PROJECTS

1. Salon app: "Hi Njeri, your booking 3F9A2B for Friday 10am. Please confirm."
2. Farm marketplace: "Hi Otieno, we got your order 3F9A2B (2 sacks). Where should the lorry deliver?"
Checklist: copy file + test, change the wording in ownerMessage, keep the number choice rule.
Rahisisha-specific: Kenyan 254 numbers. General: prefilled message + number choice.


### WHEN SOMETHING GOES WRONG

- Symptom: WhatsApp button missing. Cause: no valid number (phone not 254 + 9 digits). Fix: look at the order detail JSON.
- Symptom: the message has "there" as the name. Cause: customer name empty. Fix: expected fallback.

EXPLAINED PIECE BY PIECE (simple words)
- shortOrderRef: the short code both sides can read out.
- firstName: the customer's first name for a friendly hello.
- itemsText: "Red dress x1, Scarf x2".
- ownerMessage: the whole typed greeting.
- ownerContactLinks: picks the number and builds the buttons' links.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { prettyNumber, telHref, whatsappHref } from './shopContacts.js';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
const MSISDN = /^254\d{9}$/;
```

In plain words: A Kenyan number as the API stores it: 254 then 9 digits.

```js
export function shortOrderRef(orderId) {
  return typeof orderId === 'string' ? orderId.replace(/-/g, '').slice(0, 6).toUpperCase() : '';
}
```

In plain words: shortOrderRef(orderId) -> 'A1B2C3' (first six letters, uppercase). Bad input gives ''.

```js
export function firstName(name) {
  const word = typeof name === 'string' ? name.trim().split(/\s+/)[0] : '';
  return word || 'there';
}
```

In plain words: firstName(name) -> first word of the name, or 'there' when empty. Example: 'Wanjiru Kamau' -> 'Wanjiru'.

```js
export function itemsText(items) {
  if (!Array.isArray(items) || items.length === 0) return '';
  const shown = items.slice(0, 3).map((i) => `${i.name || 'Item'} x${Number(i.quantity) || 1}`);
  const extra = items.length - shown.length;
  return extra > 0 ? `${shown.join(', ')} and ${extra} more` : shown.join(', ');
}
```

In plain words: itemsText(items) -> 'Red dress x1, Scarf x2 and 2 more'. Shows at most three names.

```js
export function ownerMessage(order) {
  const o = order || {};
  const ref = shortOrderRef(o.orderId);
  const items = itemsText(o.items);
  const about = [ref, items && `(${items})`].filter(Boolean).join(' ');
  return (
    `Hi ${firstName(o.customer && o.customer.name)}, we got your order ${about}. ` +
    'Where should we deliver it? Please share your location or a landmark, and we will confirm the delivery fee.'
  );
}
```

In plain words: ownerMessage(order) -> the greeting the owner sends. Contains no phone numbers or amounts.

```js
export function ownerContactLinks(order) {
  const o = order || {};
  const delivery = typeof o.deliveryPhone === 'string' && MSISDN.test(o.deliveryPhone) ? o.deliveryPhone : '';
  const customer = o.customer && typeof o.customer.phone === 'string' && MSISDN.test(o.customer.phone) ? o.customer.phone : '';
  const number = delivery || customer;
  const message = ownerMessage(o);
  return {
    number,
    pretty: prettyNumber(number),
    whatsapp: number ? whatsappHref(number, message) : '',
    call: number ? telHref(number) : '',
    ref: shortOrderRef(o.orderId),
    message,
  };
}
```

In plain words: ownerContactLinks(order) -> { number, pretty, whatsapp, call, ref, message }. number: deliveryPhone if valid, else customer phone, else ''. Links are '' when there is no number.

## WHEN SOMETHING GOES WRONG

- Symptom: WhatsApp button missing. Cause: no valid 254 number on the order. Fix: check order.deliveryPhone and customer.phone in the detail JSON.
- Symptom: greeting says "there". Cause: empty customer name. Expected.
