# shopperBuying.js

**FILE: apps/web/src/lib/shopperBuying.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/shopperBuying.js](../../../src/lib/shopperBuying.js) : the code itself.
- [apps/web/docs/src/lib/shopperBuying.md](shopperBuying.md) : its own guide
- [apps/web/src/lib/publicApi.js](../../../src/lib/publicApi.js) : fetchStorefrontBuying: asks GET /v1/storefront/:slug/buying and hands the answer to cleanBuying
- [apps/web/src/components/shop/ContactButtons.js](../../../src/components/shop/ContactButtons.js) : draws the Ask on WhatsApp and Call shop buttons from contactButtons()
- [apps/web/src/components/shop/ProductBuyBox.js](../../../src/components/shop/ProductBuyBox.js) : decides Order now versus contact-only with canOrder()
- [apps/web/src/app/shop/[slug]/checkout/page.js](../../../src/app/shop/[slug]/checkout/page.js) : shows the "this shop takes orders by chat or call" note when canOrder() is false
- [apps/web/src/lib/shopContacts.js](../../../src/lib/shopContacts.js) : whatsappHref, telHref, prettyNumber (reused, not copied)
- [apps/api/src/services/buying.service.js](../../../../api/src/services/buying.service.js) : readPublicBuying: the other end
- [apps/web/tests/shopperBuying.test.mjs](../../../tests/shopperBuying.test.mjs) : tests every function here

## WHY THIS FILE EXISTS

Each shop now chooses its buttons: Order now, Ask on WhatsApp, Call shop. The product page must draw exactly the doors that are open. These decisions are pure logic, so they live here, away from React, and can be tested in milliseconds.

## WHY IMPORTANT

A wrong rule shows a customer a button that goes nowhere, or hides the only way to buy from a Mama Mboga shop that has switched on Call shop only.

## DANGER

1. If the buying answer cannot be read (network, old API), cleanBuying must fall back to the OLD behaviour (Order now only), never to "no buttons", or a hiccup would close every shop. 2. Numbers are cleaned by shopContacts.js before becoming links; a bad number draws no button. 3. Never put the till or paybill here: the public answer does not contain them and must not.

## WHAT IT SOLVES

Real life: a shopper opens a Mama Mboga product. The shop has only Call shop on. canOrder is false, so the basket buttons are hidden and one outline button "Call shop 0722 345 678" is drawn.

## SYSTEM DESIGN PRINCIPLE

Functional core / imperative shell, safe default (fail open to the old behaviour), single source of truth for the button words.

## SYSTEM DESIGN

Architecture: functional core; the page and components are thin shells. Layer: lib.
  Flow: Shopper phone -> product page (server) -> fetchStorefrontBuying -> [cleanBuying] -> ProductBuyBox -> [canOrder, contactButtons] -> ContactButtons.
  In: the public buying answer, shop and product names, the page address. Out: plain objects and strings. Must never: fetch, touch React, throw, reveal pay details.
  Dependants: ProductBuyBox, ContactButtons, checkout page. Scale: pure and tiny; the page asks the API once per product view.

## RULES

1. Order now shows only when buying.checkout is true.
  2. Ask on WhatsApp shows only when buying.inquiry is true AND the WhatsApp number is a valid Kenyan number; the chat starts with the product name and link typed in.
  3. Call shop shows only when buying.call is true AND the call number is valid; it shows the number on the button.
  4. If nothing can be read, the shop behaves as before: Order now only.

## WHY IT IS USED

Without it the product page, the checkout page and the tests would each hold their own copy of these rules.

## PRACTICAL EXAMPLE

const buying = cleanBuying({ checkout: false, inquiry: false, call: true, callNumber: '254722345678' });
  canOrder(buying) -> false
  contactButtons(buying, { shopName: 'Mama Mboga', productName: 'Sukuma', url: 'https://x/p/1' }) -> [{ id: 'call', label: 'Call shop', detail: '0722 345 678', href: 'tel:+254722345678' }]

## DECISIONS

Fail open (Order now only) instead of fail closed: a short API hiccup must not turn every shop into "no way to buy".
  The WhatsApp message carries the product name and link, so the owner knows which product was asked about.

## WHERE USED

publicApi.js, ProductBuyBox.js, ContactButtons.js, checkout/page.js, tests/shopperBuying.test.mjs.

## TRADEOFFS

Gain: testable, one source of truth. Cost: the numbers are in the public answer only while the owner has the switch on (the owner's yes).

## HOW TO USE

const buying = cleanBuying(answerOrNull);
  if (canOrder(buying)) { /* draw basket buttons */ }
  const buttons = contactButtons(buying, { shopName, productName, url });

## REUSE IN FUTURE PROJECTS

1. Salon booking app: "Book online / Message us / Call us"; rename the keys, keep the fail-open default.
  2. Farm produce marketplace: "Order / Chat / Call the farm". Same four functions.
  Specific to Rahisisha: Kenyan numbers and the wa.me link (inside shopContacts.js). General: switches, fail-open default, message with the product link.
  Copy checklist: this file, shopContacts.js (or your own link builders), the test. First test to run: tests/shopperBuying.test.mjs.

## WHEN SOMETHING GOES WRONG

Symptom: no buttons on a shop that has Call shop on. Cause: the call number in the shop profile is not a valid Kenyan number. Fix: re-save it in Shop profile.
  Symptom: Order now shows although the owner turned it off. Cause: the API answer failed and the default applied, or the page is cached. Fix: check GET /v1/storefront/:slug/buying.

## EXPLAINED PIECE BY PIECE

PIECE 1 DEFAULT_BUYING and cleanBuying   PIECE 2 canOrder   PIECE 3 inquiryMessage   PIECE 4 contactButtons

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { whatsappHref, telHref, prettyNumber } from './shopContacts.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const DEFAULT_BUYING = Object.freeze({ checkout: true, inquiry: false, call: false, whatsappNumber: null, callNumber: null });
```

PIECE 1: the safe default (the old behaviour) and cleanBuying(answer) -> a trusted object. Real life: if the shop window sign cannot be read, treat the shop as the normal shop it was yesterday.

```js
export function cleanBuying(answer) {
  if (!answer || typeof answer !== 'object' || typeof answer.checkout !== 'boolean') return { ...DEFAULT_BUYING };
  return {
    checkout: answer.checkout,
    inquiry: answer.inquiry === true,
    call: answer.call === true,
    whatsappNumber: typeof answer.whatsappNumber === 'string' ? answer.whatsappNumber : null,
    callNumber: typeof answer.callNumber === 'string' ? answer.callNumber : null,
  };
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function canOrder(buying) {
  return Boolean(buying && buying.checkout);
}
```

PIECE 2: canOrder(buying) -> true when the basket and Order now buttons should show.

```js
export function inquiryMessage({ shopName, productName, url } = {}) {
  const shop = String(shopName || '').trim() || 'there';
  const product = String(productName || '').trim();
  const link = String(url || '').trim();
  if (!product) return `Hello ${shop}, I found your shop on Rahisisha Biashara.`;
  return `Hello ${shop}, I am interested in ${product}.${link ? ` ${link}` : ''}`;
}
```

PIECE 3: inquiryMessage({ shopName, productName, url }) -> the text typed into WhatsApp for the customer. Real life: "Hello Zawadi Fashions, I am interested in Red dress. https://rahisisha.../p/1". The owner sees which product.

```js
export function contactButtons(buying, context = {}) {
  const b = buying && typeof buying === 'object' ? buying : DEFAULT_BUYING;
  const out = [];
  if (b.inquiry) {
    const href = whatsappHref(b.whatsappNumber, inquiryMessage(context));
    if (href) out.push({ id: 'inquiry', label: 'Ask on WhatsApp', detail: '', href, external: true });
  }
  if (b.call) {
    const href = telHref(b.callNumber);
    if (href) out.push({ id: 'call', label: 'Call shop', detail: prettyNumber(b.callNumber), href, external: false });
  }
  return out;
}
```

PIECE 4: contactButtons(buying, context) -> the outline buttons, WhatsApp first, then Call. A button with a bad number is left out.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: no buttons on a shop that has Call shop on. Cause: the call number in the shop profile is not a valid Kenyan number. Fix: re-save it in Shop profile.
  Symptom: Order now shows although the owner turned it off. Cause: the API answer failed and the default applied, or the page is cached. Fix: check GET /v1/storefront/:slug/buying.

## If you only read this part

- **Why This File Exists:**   Each shop now chooses its buttons: Order now, Ask on WhatsApp, Call shop. The product page must draw exactly the doors that are open. These decisions are pure logic, so they live here, away from React, and can be tested in milliseconds.
- **What It Solves:**   Real life: a shopper opens a Mama Mboga product. The shop has only Call shop on. canOrder is false, so the basket buttons are hidden and one outline button "Call shop 0722 345 678" is drawn.
- **How To Use:**   const buying = cleanBuying(answerOrNull);   if (canOrder(buying)) { /* draw basket buttons */ }   const buttons = contactButtons(buying, { shopName, productName, url });

## Week 31 Day 4 update (added, nothing above was removed)

**What changed:** `DEFAULT_BUYING` and `cleanBuying` carry a new field `handPay` (true only when the API says exactly `true`), and a new PIECE 5 `checkoutWords(handPay, totalText)` returns the checkout form's heading, phone label, button and busy text.

Real life: a shop with a saved till gets "Place order, KES 1,220.00"; a shop with automatic M-Pesa keys and no saved till keeps "Pay KES 1,220.00 with M-Pesa". Anything unclear (old API, failed fetch) keeps the old words, so nothing can switch to hand-pay wording by accident.

**When something goes wrong:** hand-pay shop still says "Pay with M-Pesa" -> the API answer lacks `handPay` (old API still deployed) or the checkout page does not pass `buying.handPay`.
