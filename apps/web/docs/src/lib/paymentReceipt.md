# paymentReceipt.js

**FILE: apps/web/src/lib/paymentReceipt.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/paymentReceipt.js](../../../src/lib/paymentReceipt.js) : the code itself.
- [apps/web/docs/src/lib/paymentReceipt.md](paymentReceipt.md) : its own guide
- [apps/web/tests/paymentReceipt.test.mjs](../../../tests/paymentReceipt.test.mjs) : tests every function here
- [apps/web/src/lib/shopContacts.js](../../../src/lib/shopContacts.js) : whatsappHref (builds the wa.me link) and prettyNumber
- [apps/web/src/lib/format.js](../../../src/lib/format.js) : formatKes and formatNairobiTime (money and time words)
- [apps/web/src/components/owner/payments/PaidOrdersList.js](../../../src/components/owner/payments/PaidOrdersList.js) : draws the Send receipt button on each paid row
- [apps/web/src/components/owner/orders/MarkPaidBox.js](../../../src/components/owner/orders/MarkPaidBox.js) : offers the same button right after Mark as paid
- [apps/api/src/controllers/paymentsList.controller.js](../../../../api/src/controllers/paymentsList.controller.js) : GET /v1/payments returns customerPhone and items for this file

## WHY THIS FILE EXISTS

After an owner confirms a payment, the customer should get a receipt. The owner sends it from their own WhatsApp: this file writes the message and
  builds the link that opens WhatsApp with that message already typed. Nothing is sent automatically.

## WHY IMPORTANT

The receipt is the customer's proof and the owner's tidy record. A wrong amount, a wrong order number or a link to the wrong phone would cause a
  dispute, or send one customer's order details to someone else.

## DANGER

1. The link must go to the order's own customer phone and nobody else. An empty or invalid phone must give NO link (never a link to a blank number).
  2. The message must contain only what the customer already knows: shop name, order number, items, amount, time, M-Pesa code. Never the owner's till, other orders or notes.
  3. The text is URL-encoded by whatsappHref. Never build the link by hand with string joins.

## WHAT IT SOLVES

Real life: Amina confirms Wanjiru's KES 3,500 payment, taps Send receipt on WhatsApp, WhatsApp opens to Wanjiru with
  "Hello Wanjiru, thank you for your order. Receipt from Zawadi Fashions ..." typed and ready. Amina presses send.

## SYSTEM DESIGN PRINCIPLE

Functional core and imperative shell (this file decides words, the browser opens WhatsApp), least privilege (the message holds only what the customer
  already knows), single source of truth (money and time words come from format.js).

## SYSTEM DESIGN

Architecture: functional core, no React, no fetching. Layer: lib.
  Flow: Owner browser -> Paid orders list (server data) -> [receiptMessage / receiptHref] -> <a href="https://wa.me/..."> -> owner's WhatsApp -> customer.
  In: one paid row from GET /v1/payments and the shop name. Out: a string and a link string. Must never: fetch, save, send anything by itself, or throw.
  Scale: pure string work per row, so 10,000 shops make no difference.

## RULES

1. No phone, no link. 2. At most 6 item lines, then "and N more" so the message stays readable on a phone. 3. A missing code or time is simply left out.
  4. The amount is the order total from the API, never recalculated here. 5. Only whole shillings and cents come from formatKes.

## WHY IT IS USED

PaidOrdersList uses it for every paid row, and MarkPaidBox uses it right after a confirmation. Without it each place would write its own message and
  the wording would drift.

## PRACTICAL EXAMPLE

const row = { customerName: 'Wanjiru', customerPhone: '254712345678', orderRef: 'ORD-AB12CD34', amountCents: 350000, code: 'QGH7XK2L', paidAt: '2026-12-09T14:05:00Z',
                items: [{ name: 'Maxi dress', label: 'Blue / M', quantity: 1 }] };
  receiptHref(row, 'Zawadi Fashions')  ->  'https://wa.me/254712345678?text=Hello%20Wanjiru%2C%20thank%20you%20for%20your%20order...'

## DECISIONS

Owner-sent through wa.me (free, no WhatsApp Business account, the customer already knows the owner's number) instead of an automatic WhatsApp Business API
  message (needs approval and costs money; a later feature). Plain text, not a PDF, because it works on every phone.

## WHERE USED

apps/web/src/components/owner/payments/PaidOrdersList.js and apps/web/src/components/owner/orders/MarkPaidBox.js.

## TRADEOFFS

Gain: free, instant, no new account. Cost: the owner must tap send, so it is not automatic. Change when automatic WhatsApp messages are added.

## HOW TO USE

1. import { receiptHref } from '../../../lib/paymentReceipt';
  2. const href = receiptHref(row, shopName);   // '' when the order has no phone
  3. {href && <a href={href} target="_blank" rel="noopener noreferrer">Send receipt on WhatsApp</a>}

## REUSE IN FUTURE PROJECTS

1. Salon booking app: receiptMessage becomes a booking confirmation (service, time, deposit paid). Change the word list; keep receiptHref.
  2. School fee tracker: a fee receipt for a parent (child, term, amount, code). Copy the file, rename the fields, keep the no-phone-no-link rule.
  Specific to Rahisisha: M-Pesa code wording and Kenyan numbers (254...). General: build a message, then a wa.me link. Checklist: copy this file and
  shopContacts.js whatsappHref, rename fields, run the test file first.

## WHEN SOMETHING GOES WRONG

Symptom: no Send receipt button. Cause: the order has no customer phone (the API row has customerPhone null) or it is not a valid 254 number. Fix: add the phone on the customer.
  Symptom: WhatsApp opens with an empty message. Cause: the text was not encoded; check receiptMessage output and whatsappHref.
  Symptom: wrong total. Cause: the row came from an old API without amountCents; the message then omits the amount line.

## EXPLAINED PIECE BY PIECE

PIECE 1 itemsLine: turns the items list into one short line ("1 x Maxi dress (Blue / M)").
  PIECE 2 receiptMessage: assembles the full text.
  PIECE 3 receiptHref: wraps the text in a wa.me link, or gives '' when there is no usable phone.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { formatKes, formatNairobiTime } from './format.js';
import { whatsappHref } from './shopContacts.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const MAX_ITEMS = 6;
```

The most item lines shown before "and N more". Real life: an order of 14 items must not make a message longer than a phone screen.

```js
function itemsLine(items) {
  const list = Array.isArray(items) ? items.filter((i) => i && typeof i.name === 'string' && i.name) : [];
  if (list.length === 0) return '';
  const shown = list.slice(0, MAX_ITEMS).map((i) => {
    const qty = Number.isInteger(i.quantity) && i.quantity > 0 ? i.quantity : 1;
    return `${qty} x ${i.name}${i.label ? ` (${i.label})` : ''}`;
  });
  const more = list.length - shown.length;
  return more > 0 ? `${shown.join(', ')} and ${more} more` : shown.join(', ');
}
```

PIECE 1: itemsLine(items) -> "1 x Maxi dress (Blue / M), 2 x Scarf" or '' when there are no items. Real life: items come from the paid list; an old order without items gives '' and the Items line is simply left out.

```js
export function receiptMessage(row, shopName) {
  const r = row && typeof row === 'object' ? row : {};
  const shop = String(shopName || '').trim() || 'our shop';
  const name = String(r.customerName || '').trim();
  const lines = [`Hello${name ? ` ${name}` : ''}, thank you for your order.`, `Receipt from ${shop}`];
  if (r.orderRef) lines.push(`Order: ${r.orderRef}`);
  const items = itemsLine(r.items);
  if (items) lines.push(`Items: ${items}`);
  if (Number.isInteger(r.amountCents)) {
    lines.push(`Paid: ${formatKes(r.amountCents)}${r.paidAt ? ` on ${formatNairobiTime(r.paidAt)}` : ''}`);
  }
  if (r.code) lines.push(`M-Pesa code: ${r.code}`);
  return lines.join('\n');
}
```

PIECE 2: receiptMessage(row, shopName) -> the receipt text. Real life: "Hello Wanjiru, thank you for your order.\nReceipt from Zawadi Fashions\nOrder: ORD-AB12CD34\nItems: 1 x Maxi dress (Blue / M)\nPaid: KES 3,500.00 on 9 Dec, 17:05\nM-Pesa code: QGH7XK2L". Lines whose facts are missing are left out, so the message never says "undefined" or an empty code.

```js
export function receiptHref(row, shopName) {
  const phone = row && typeof row === 'object' ? row.customerPhone : '';
  return whatsappHref(typeof phone === 'string' ? phone : '', receiptMessage(row, shopName));
}
```

PIECE 3: receiptHref(row, shopName) -> a wa.me link to the customer with the receipt typed, or '' when the order has no valid phone. Real life: customerPhone '254712345678' gives the link; null or 'abc' gives '' and the button is not drawn.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: no Send receipt button. Cause: the order has no customer phone (the API row has customerPhone null) or it is not a valid 254 number. Fix: add the phone on the customer.
  Symptom: WhatsApp opens with an empty message. Cause: the text was not encoded; check receiptMessage output and whatsappHref.
  Symptom: wrong total. Cause: the row came from an old API without amountCents; the message then omits the amount line.

## If you only read this part

- **Why This File Exists:**   After an owner confirms a payment, the customer should get a receipt. The owner sends it from their own WhatsApp: this file writes the message and   builds the link that opens WhatsApp with that message already typed. Nothing is sent automatically.
- **What It Solves:**   Real life: Amina confirms Wanjiru's KES 3,500 payment, taps Send receipt on WhatsApp, WhatsApp opens to Wanjiru with   "Hello Wanjiru, thank you for your order. Receipt from Zawadi Fashions ..." typed and ready. Amina presses send.
- **How To Use:**   1. import { receiptHref } from '../../../lib/paymentReceipt';   2. const href = receiptHref(row, shopName);   // '' when the order has no phone   3. {href && <a href={href} target="_blank" rel="noopener noreferrer">Send receipt on WhatsApp</a>}
