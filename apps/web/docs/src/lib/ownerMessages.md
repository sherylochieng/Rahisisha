# **ownerMessages.js**

**FILE:** `apps/web/src/lib/ownerMessages.js`

## RELATED FILES

- [apps/web/src/lib/ownerMessages.js](../../../src/lib/ownerMessages.js) : the code itself
- [apps/web/tests/ownerMessages.test.mjs](../../../tests/ownerMessages.test.mjs) : tests every rule and every message below
- [apps/web/src/lib/deliveryMessage.js](../../../src/lib/deliveryMessage.js) : ownerContactLinks (which number to use), shortOrderRef, firstName, itemsText (reused, never copied)
- [apps/web/src/lib/shopContacts.js](../../../src/lib/shopContacts.js) : whatsappHref and prettyNumber (the wa.me link and the 07xx look)
- [apps/web/src/lib/format.js](../../../src/lib/format.js) : formatKes
- [apps/web/src/lib/ownerOrdersView.js](../../../src/lib/ownerOrdersView.js) : uses cardNote() for the small note on each order card
- [apps/web/src/components/owner/orders/OrderMessageSteps.js](../../../src/components/owner/orders/OrderMessageSteps.js) : draws stepStates() and opens messageLink()
- [apps/api/src/utils/orderOwnerRules.js](../../../../api/src/utils/orderOwnerRules.js) : MESSAGE_STEPS: the six step names must match the API list

## WHY THIS FILE EXISTS

the owner sends the customer six kinds of WhatsApp message (ask where to deliver, the delivery fee, packed, on its way, delivered, cancelled). Their wording, which one comes next and whether each is ready to send are decided here, in one place.

## WHY IMPORTANT

a wrong message tells a customer the wrong thing (a fee that is not set, "on its way" for a parcel still in the shop). A wrong "next message" note makes the owner forget to tell a paying customer the delivery fee.

## DANGER

- The six step names must equal the API's MESSAGE_STEPS or the tick is refused with a 400.
- The fee message must never be built without a saved fee: stepStates() blocks it.
- Messages are plain text; never put anything the owner has not seen on screen into one.
- Never invent a promise (a delivery day, a price) that is not in the order.

## WHAT IT SOLVES

Real life: Amina taps Send beside "Delivery fee and how to pay". WhatsApp opens with: "Hi Wanjiru, delivery for order A41F is KES 200. Please send the delivery fee to us on 0712 345 678 and we will dispatch right away." She reads it, edits if she wants, and presses send.

## SYSTEM DESIGN PRINCIPLE

functional core and imperative shell, single source of truth for the wording, least surprise (the owner always sees and can edit the text before sending; nothing is sent automatically).

## SYSTEM DESIGN

web lib layer, pure functions. Flow: OrderMessageSteps -> stepStates(order) / messageLink(step, order, shop) -> wa.me link -> the owner's WhatsApp. No network here; the tick is saved by the component through api.markMessageSent. Depends on deliveryMessage.js and shopContacts.js.

## RULES

- Six steps: ask_place, fee, packed, sent, delivered, cancelled.
- "Current step" follows the order status (paid -> fee, packed -> packed, sent -> sent, delivered -> delivered, cancelled -> cancelled); a paid-stage fee that was never sent stays current until it is.
- The fee step needs a saved fee.
- Every step needs a valid customer number.
- The shop name and pay-to number are optional; the wording adapts when they are missing.

## HOW TO USE

const steps = stepStates(order); const link = messageLink('fee', order, { name: 'Amina Dresses', payTo: '254712345678' }); link.href is the wa.me address, link.message the text. cardNote(listRow) gives { kind: 'todo' | 'done', text } for the order card.

## REUSE IN FUTURE PROJECTS

a salon booking app (steps = booking confirmed, reminder, thank you), a farm produce marketplace (steps = order received, harvest packed, on the truck, delivered). Copy the file, rename the steps and the wording, keep stepStates / messageLink / cardNote. First test to run: the "fee needs a saved fee" test.

## WHEN SOMETHING GOES WRONG

the Send button is greyed on the fee step -> the delivery fee is not saved yet. WhatsApp opens with an empty chat -> the order has no valid number (see ownerContactLinks). The tick is refused with 400 -> a step name here differs from the API's MESSAGE_STEPS. The wording looks wrong for a collected parcel -> the packed message already mentions collection; edit it in WhatsApp before sending.

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  the six steps and their names   the menu of messages.
- PIECE 2  currentStep / cardNote           "which message should the owner send next?" and the small note on the order card.
- PIECE 3  stepStates                       the list in the detail panel: done, send now, missed, later, and whether Send is allowed.
- PIECE 4  buildOwnerMessage / messageLink  the wording, and the wa.me address that opens WhatsApp with it typed.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
import { ownerContactLinks, shortOrderRef, firstName, itemsText } from './deliveryMessage.js';
import { whatsappHref, prettyNumber } from './shopContacts.js';
import { formatKes } from './format.js';
```

```js
export const MESSAGE_STEPS = ['ask_place', 'fee', 'packed', 'sent', 'delivered', 'cancelled'];
```
**What it does, in plain words:** PIECE 1 --------------------------------------------------------------------- The six steps, in the order the owner meets them. Must equal MESSAGE_STEPS in apps/api/src/utils/orderOwnerRules.js.

```js
export const STEP_LABELS = {
  ask_place: 'Ask delivery place',
  fee: 'Delivery fee and how to pay',
  packed: 'Packed',
  sent: 'On its way',
  delivered: 'Delivered, thank you',
  cancelled: 'Cancelled',
};
```
**What it does, in plain words:** The words on the Send rows in the detail panel.

```js
const NOTE_LABELS = {
  ask_place: 'Place',
  fee: 'Fee',
  packed: 'Packed',
  sent: 'On its way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
```
**What it does, in plain words:** The short words used in the note on an order card ("Fee message not sent").

```js
const STAGE = { paid: 0, packed: 1, sent: 2, delivered: 3 };
const REQUIRED_STAGE = { ask_place: 0, fee: 0, packed: 1, sent: 2, delivered: 3 };
```
**What it does, in plain words:** The step a status is "about": the stage index at which the owner should send it. paid = 0 ... delivered = 3.

```js
function sentList(order) {
  const raw = order && (order.messagesSent || order.messages_sent);
  return Array.isArray(raw) ? raw.filter((s) => MESSAGE_STEPS.includes(s)) : [];
}
```
**What it does, in plain words:** sentList(order) -> the list of steps already opened. Reads the detail answer (messagesSent) or a list row (messages_sent); anything else is "none".

```js
export function currentStep(order) {
  const status = order && order.status;
  const sent = sentList(order);
  if (status === 'paid') return 'fee';
  if (status === 'packed') return sent.includes('fee') ? 'packed' : 'fee';
  if (status === 'sent') return 'sent';
  if (status === 'delivered') return 'delivered';
  if (status === 'cancelled') return 'cancelled';
  return null;
}
```
**What it does, in plain words:** PIECE 2 --------------------------------------------------------------------- currentStep(order) -> the step key the owner should send next for this order, or null (unpaid orders have none). paid      -> fee packed    -> fee when it was never sent, otherwise packed sent      -> sent          delivered -> delivered          cancelled -> cancelled

```js
export function cardNote(order) {
  const step = currentStep(order);
  if (!step) return null;
  const sent = sentList(order);
  if (!sent.includes(step)) return { kind: 'todo', text: `${NOTE_LABELS[step]} message not sent` };
  const last = step === 'delivered' || step === 'cancelled';
  return { kind: 'done', text: last ? 'All messages sent' : `${NOTE_LABELS[step]} message sent` };
}
```
**What it does, in plain words:** cardNote(order) -> { kind: 'todo' | 'done', text } or null. Shown under each order card. todo = orange dot "Fee message not sent". done = green tick "Fee message sent" / "All messages sent".

```js
export function stepStates(order) {
  const status = order && order.status;
  if (status === 'created' || !status) return [];
  const sent = sentList(order);
  const hasFee = Number.isInteger(order.deliveryFeeCents);
  const hasNumber = Boolean(ownerContactLinks(order).number);
```
**What it does, in plain words:** PIECE 3 --------------------------------------------------------------------- stepStates(order) -> the rows for the detail panel. Each row: { key, label, state, enabled, why }. state: 'done'   already opened (a tick) 'now'    the owner should send this one now 'missed' its time has passed and it was never opened (still allowed to send) 'later'  its time has not come enabled: whether the Send button works. why: a few words when it does not. created (unpaid) orders get no rows; cancelled orders get only the cancelled row.

```js
  const keys = status === 'cancelled' ? ['cancelled'] : ['ask_place', 'fee', 'packed', 'sent', 'delivered'];
  const stage = STAGE[status] ?? 0;
```

```js
  return keys.map((key) => {
    let state;
    if (sent.includes(key)) state = 'done';
    else if (key === 'cancelled') state = 'now';
    else if (REQUIRED_STAGE[key] > stage) state = 'later';
    else if (REQUIRED_STAGE[key] === stage) state = 'now';
    else state = 'missed';
```

```js
    let enabled = state !== 'later';
    let why = state === 'later' ? 'later' : '';
    if (enabled && !hasNumber) {
      enabled = false;
      why = 'no valid number';
    } else if (enabled && key === 'fee' && !hasFee) {
      enabled = false;
      why = 'save the fee first';
    }
    return { key, label: STEP_LABELS[key], state, enabled, why };
  });
}
```

```js
function kesText(cents) {
  return Number.isInteger(cents) && cents % 100 === 0 ? `KES ${(cents / 100).toLocaleString('en-KE')}` : formatKes(cents);
}
```
**What it does, in plain words:** PIECE 4 --------------------------------------------------------------------- kesText(cents) -> "KES 200" for whole shillings, "KES 200.50" otherwise. Messages read better without ".00".

```js
function dayText(iso) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  return new Date(t).toLocaleDateString('en-KE', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short' });
}
```
**What it does, in plain words:** dayText(iso) -> "2 Dec" in Nairobi time, or '' when the date is not valid.

```js
export function buildOwnerMessage(step, order, shop = {}) {
  const o = order || {};
  const hello = `Hi ${firstName(o.customer && o.customer.name)}`;
  const ref = shortOrderRef(o.orderId);
  const shopName = shop && typeof shop.name === 'string' && shop.name.trim() ? shop.name.trim() : 'us';
```
**What it does, in plain words:** buildOwnerMessage(step, order, shop) -> the message text, or '' for an unknown step. order = the detail answer from GET /v1/orders/:id/detail. shop = { name, payTo } where payTo is a 2547XXXXXXXX number or empty.

```js
  if (step === 'ask_place') {
    const items = itemsText(o.items);
    const what = items ? `${ref} (${items})` : ref;
    const day = dayText(o.createdAt);
    const paid = o.mpesaReceipt
      ? `paid with M-Pesa code ${o.mpesaReceipt}${day ? ` on ${day}` : ''}`
      : `paid${day ? ` on ${day}` : ''}`;
    return `${hello}, we received your order ${what}, ${paid}. Where should we deliver it? Please share your location or a landmark so we can confirm the delivery fee.`;
  }
```

```js
  if (step === 'fee') {
    const place = typeof o.deliveryNote === 'string' && o.deliveryNote.trim() ? ` to ${o.deliveryNote.trim().slice(0, 80)}` : '';
    const pay = shop && shop.payTo ? ` on ${prettyNumber(shop.payTo) || shop.payTo}` : ' on M-Pesa';
    return `${hello}, delivery${place} for order ${ref} is ${kesText(o.deliveryFeeCents)}. Please send the delivery fee to us${pay} and we will dispatch right away.`;
  }
```

```js
  if (step === 'packed') {
    return `${hello}, your order ${ref} is packed and ready. We will send it shortly, or you can collect it from us if that is easier. Please keep your phone on.`;
  }
```

```js
  if (step === 'sent') {
    const who = o.courierName ? `via ${o.courierName}${o.courierRef ? ` (ref ${o.courierRef})` : ''}` : 'with our rider';
    return `${hello}, your order ${ref} is on its way ${who}. They will call you on delivery. Please keep your phone on.`;
  }
```

```js
  if (step === 'delivered') {
    return `${hello}, thank you for shopping with ${shopName}! We hope you love it. Let us know if anything is wrong with your order ${ref}.`;
  }
```

```js
  if (step === 'cancelled') {
    return `${hello}, we are sorry, we could not complete order ${ref}. Please contact us so we can sort it out.`;
  }
```

```js
  return '';
}
```

```js
export function messageLink(step, order, shop = {}) {
  const message = buildOwnerMessage(step, order, shop);
  const number = ownerContactLinks(order).number;
  return { href: message && number ? whatsappHref(number, message) : '', message, number };
}
```
**What it does, in plain words:** messageLink(step, order, shop) -> { href, message, number }. href is '' when the order has no valid number or the step is unknown. The number is the delivery number when the customer left one, otherwise the M-Pesa number (same rule as the Call button).

## If you only read this part

- **What it is:** the owner sends the customer six kinds of WhatsApp message (ask where to deliver, the delivery fee, packed, on its way, delivered, cancelled). Their wording, which one comes next and whether each is ready to send are decided here, in one place.
- **Real life:** Real life: Amina taps Send beside "Delivery fee and how to pay". WhatsApp opens with: "Hi Wanjiru, delivery for order A41F is KES 200. Please send the delivery fee to us on 0712 345 678 and we will dispatch right away." She reads it, edits if she wants, and presses send.
- **Use it like this:** const steps = stepStates(order); const link = messageLink('fee', order, { name: 'Amina Dresses', payTo: '254712345678' }); link.href is the wa.me address, link.message the text. cardNote(listRow) gives { kind: 'todo' | 'done', text } for the order card.
- **If it breaks:** the Send button is greyed on the fee step -> the delivery fee is not saved yet. WhatsApp opens with an empty chat -> the order has no valid number (see ownerContactLinks). The tick is refused with 400 -> a step name here differs from the API's MESSAGE_STEPS. The wording looks wrong for a collected parcel -> the packed message already mentions collection; edit it in WhatsApp before sending.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
