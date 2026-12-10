# paymentReminder.js

**FILE: apps/web/src/lib/paymentReminder.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/paymentReminder.js](../../../src/lib/paymentReminder.js) : the code itself.
- [apps/web/docs/src/lib/paymentReminder.md](paymentReminder.md) : its own guide
- [apps/web/tests/reportsView.test.mjs](../../../tests/reportsView.test.mjs) : tested by
- [apps/web/src/lib/shopContacts.js](../../../src/lib/shopContacts.js) : whatsappHref (the wa.me link and the phone check)
- [apps/web/src/components/owner/reports/UnpaidRows.js](../../../src/components/owner/reports/UnpaidRows.js) : shows the Remind button on each row
- [apps/web/src/lib/paymentReceipt.js](../../../src/lib/paymentReceipt.js) : the receipt twin of this file (same idea, other message)

## WHY THIS FILE EXISTS

An order that has waited for payment needs a polite nudge. The owner sends it from her own WhatsApp; this builds the text and the link.

## WHY IMPORTANT

A message to the wrong number is a privacy slip, and a rude message loses a customer who just forgot.

## DANGER

1. A link to a blank or invalid number would open WhatsApp to nobody. 2. A message that sounds like a demand can lose the sale. 3. Nothing here sends a message by itself: the owner always presses send.

## WHAT IT SOLVES

Real life: Wanjiru ordered KES 3,500 five days ago. Amina taps Remind on WhatsApp; WhatsApp opens to Wanjiru with a friendly note and the amount, ready to send.

## SYSTEM DESIGN PRINCIPLE

Functional core; DRY (the wa.me link and the phone check are shared); human in the loop (the owner presses send).

## SYSTEM DESIGN

Layer: lib (pure functions). Flow: UnpaidRows -> [reminderHref] -> whatsappHref -> wa.me link. In: a report row and the shop name. Out: text or a link or an empty string. Must never: send anything or call the network.

## RULES

1. Friendly tone, names the order and the amount. 2. No valid phone means no link. 3. The text says the shop name, or "our shop" when unknown. 4. The owner sends it herself.

## WHY IT IS USED

The Unpaid orders report shows one Remind button per row.

## PRACTICAL EXAMPLE

reminderHref({ customerName: "Wanjiru", customerPhone: "254712345678", orderRef: "ORD-AB12CD34", amountCents: 350000, days: 5 }, "Zawadi Fashions") -> https://wa.me/254712345678?text=Hello%20Wanjiru...

## DECISIONS

A wa.me link the owner sends, not an automatic message: no WhatsApp Business account is needed, the owner stays in control, and the customer gets a message from a number they know.

## WHERE USED

apps/web/src/components/owner/reports/UnpaidRows.js.

## TRADEOFFS

Gain: free, simple, personal. Cost: the owner must press send for each one. Change this if you later add a reminder system with limits (planned in a later batch).

## HOW TO USE

const href = reminderHref(row, shopName); if (href) draw <a href={href}>Remind on WhatsApp</a>.

## REUSE IN FUTURE PROJECTS

1. A salon app: remind about a deposit for a booking. 2. A school fee tracker: remind a parent about fees. Copy this file and change the sentence; the wa.me link logic is general.

## WHEN SOMETHING GOES WRONG

No button on a row -> the customer has no valid phone on the order. Wrong shop name in the text -> the page passed the wrong name; check ownerShop().

## EXPLAINED PIECE BY PIECE

reminderMessage builds the text; reminderHref turns it into a link or an empty string.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { formatKes } from './format.js';
import { whatsappHref } from './shopContacts.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function reminderMessage(row, shopName) {
  const r = row && typeof row === 'object' ? row : {};
  const shop = String(shopName || '').trim() || 'our shop';
  const name = String(r.customerName || '').trim();
  const order = r.orderRef ? `your order ${r.orderRef}` : 'your order';
  const amount = Number.isInteger(r.amountCents) ? ` (${formatKes(r.amountCents)})` : '';
  return `Hello${name ? ` ${name}` : ''}, a friendly reminder from ${shop}: ${order}${amount} is still waiting for payment. Please send it when you can, or reply if you need help. Thank you!`;
}
```

reminderMessage(row, shopName) -> the polite text. row = an Unpaid orders row from the API (customerName, orderRef, amountCents, days). Real life: "Hello Wanjiru, a friendly reminder from Zawadi Fashions: your order ORD-AB12CD34 (KES 3,500) is still waiting for payment. Please send it when you can, or reply if you need help. Thank you!"

```js
export function reminderHref(row, shopName) {
  const phone = row && typeof row === 'object' ? row.customerPhone : '';
  return whatsappHref(typeof phone === 'string' ? phone : '', reminderMessage(row, shopName));
}
```

reminderHref(row, shopName) -> the WhatsApp link, or '' when the order has no valid phone (so no button is drawn).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

No button on a row -> the customer has no valid phone on the order. Wrong shop name in the text -> the page passed the wrong name; check ownerShop().

## If you only read this part

- **Why This File Exists:**   An order that has waited for payment needs a polite nudge. The owner sends it from her own WhatsApp; this builds the text and the link.
- **What It Solves:**   Real life: Wanjiru ordered KES 3,500 five days ago. Amina taps Remind on WhatsApp; WhatsApp opens to Wanjiru with a friendly note and the amount, ready to send.
- **How To Use:**   const href = reminderHref(row, shopName); if (href) draw <a href={href}>Remind on WhatsApp</a>.
