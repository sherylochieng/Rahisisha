# **myOrderInfo.js**

**FILE:** `apps/web/src/lib/myOrderInfo.js`

## RELATED FILES

- [apps/web/src/lib/myOrderInfo.js](../../../src/lib/myOrderInfo.js) : the code itself
- [apps/web/tests/myOrderInfo.test.mjs](../../../tests/myOrderInfo.test.mjs) : tests every rule in this file
- [apps/web/src/lib/deliveryMessage.js](../../../src/lib/deliveryMessage.js) : shortOrderRef: the ONE short order number, reused here (never copied)
- [apps/web/src/lib/marketplaceView.js](../../../src/lib/marketplaceView.js) : kesWords: "KES 1,500", the way the My orders card writes money
- [apps/web/src/lib/myOrders.js](../../../src/lib/myOrders.js) : keeps itemsText on the waiting line and passes it to the card row
- [apps/web/src/lib/paidOrders.js](../../../src/lib/paidOrders.js) : keeps itemsText on the paid line
- [apps/web/src/components/shop/CheckoutFlow.js](../../../src/components/shop/CheckoutFlow.js) : writes itemsLabel(basket) when the payment starts
- [apps/web/src/components/shop/PaymentStatus.js](../../../src/components/shop/PaymentStatus.js) : writes itemsLabel(order.items) when the payment is confirmed
- [apps/web/src/hooks/useMyOrders.js](../../../src/hooks/useMyOrders.js) : writes itemsLabel(answer.items) when a late payment is settled
- [apps/web/src/components/market/MyOrdersView.js](../../../src/components/market/MyOrdersView.js) : draws the item names, the order number strip, the search box and uses shopperMessage
- [apps/web/src/components/market/MyOrdersSearch.js](../../../src/components/market/MyOrdersSearch.js) : the search box that calls searchRows
- [apps/web/src/components/market/OrderNumberStrip.js](../../../src/components/market/OrderNumberStrip.js) : draws the order number with a Copy button
- [apps/web/src/components/shop/ShopContactCard.js](../../../src/components/shop/ShopContactCard.js) : the WhatsApp button that opens the prefilled message
- [apps/api/src/utils/orderOwnerRules.js](../../../../api/src/utils/orderOwnerRules.js) : receiptFor: the owner side of the same idea (the owner can search by the order number or the M-Pesa code)

## WHY THIS FILE EXISTS

a shopper who needs to confirm one order with the shop must be able to say WHICH order: the item, the short order number and the M-Pesa code. This file holds the plain rules for that: how to write the item names, how to write the order number, the message the WhatsApp button opens with, and how the My orders search box finds an order.

## WHY IMPORTANT

"1 item, KES 20" is not enough when a shopper has several orders from the same shop. A clear order number and a prefilled message save both sides a long chat, and the owner can type the same number or code into her Orders search and land on the right order.

## DANGER

- Everything here is for SHOWING and for a message the shopper sends herself; the server still decides what was paid.
- The message may include the M-Pesa code, but ONLY inside a link to that shop's own WhatsApp; never log it or send it anywhere else.
- The names are cut to short lengths because they are saved on the phone and put in a link.
- The search runs only over orders already on this phone: it never calls the network.

## WHAT IT SOLVES

Real life: Wanjiru has three orders from Amina's Boutique. She taps WhatsApp on the delivered one. WhatsApp opens with "Hi Amina's Boutique, this is Wanjiru. About my order A41F2C: ankara top × 1, KES 1,500. M-Pesa code: UL36I4MJ5P." Amina types A41F2C (or the code) in her Orders search and sees exactly that order.

## SYSTEM DESIGN PRINCIPLE

functional core and imperative shell, single source of truth (one order number rule shared with the owner screen, one message builder), DRY (shortOrderRef and kesWords are reused), least surprise (a short, readable message the shopper can still edit before sending).

## SYSTEM DESIGN

web lib layer, pure functions (no React, no network, no storage). Flow: checkout and payment screens -> itemsLabel -> saved on the phone's order lines -> buildOrderRows -> MyOrdersView -> orderNumber / shopperMessage / searchRows. Depends on deliveryMessage.js and marketplaceView.js only.

## RULES

- itemsLabel shows at most 3 lines of "name × quantity" and then "+N more"; each name is cut at 40 characters and the whole text at 160.
- orderNumber is the same 6 characters the owner sees.
- The message says "Payment not confirmed yet." for an order that is not paid, and shows the M-Pesa code only when there is one.
- searchRows matches shop name, item names, order number (with or without #) and M-Pesa code, ignoring letter case; an empty search returns every row.
- The search box appears only from 5 orders (SEARCH_MIN_ROWS).

## HOW TO USE

const text = itemsLabel(basketLines); const no = orderNumber(row.orderId); const msg = shopperMessage({ row, name }); const shown = searchRows(rows, 'a41f2c'); if (showSearch(rows)) { /* draw the box */ }

## REUSE IN FUTURE PROJECTS

a salon booking app (booking number, service names, a "my booking" message to the salon), a school fee tracker (receipt number, a message to the bursar), a farm produce marketplace (order number, produce, a message to the farmer). Copy the file, change the wording in shopperMessage, keep itemsLabel and searchRows. First test to run: the shopperMessage tests.

## WHEN SOMETHING GOES WRONG

the card still says "1 item" -> the order was saved before item names were kept (old orders keep the count; new ones get names). The message has no name -> the shopper never gave one at checkout (it is left out on purpose). The search box is missing -> fewer than 5 orders. A code search finds nothing -> the order row has no receipt yet (not paid, or saved before the code was kept).

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  itemsLabel      turns the basket lines into the short words on the card: "ankara top × 1, polo × 2".
- PIECE 2  orderNumber     the short number both sides can read out: A41F2C.
- PIECE 3  shopperMessage  the ready-typed WhatsApp message to the shop.
- PIECE 4  searchRows      the clerk who flips through the shopper's orders for a word.
- PIECE 5  showSearch      the rule for when the search box is worth showing.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
import { shortOrderRef } from './deliveryMessage.js';
import { kesWords } from './marketplaceView.js';
```

```js
export const SEARCH_MIN_ROWS = 5;
```
**What it does, in plain words:** The search box appears only from this many orders. Real life: with one or two orders there is nothing to search.

```js
const MAX_LINES_SHOWN = 3;
const MAX_NAME = 40;
const MAX_TEXT = 160;
```
**What it does, in plain words:** How many item lines are spelled out before "+N more", and the length limits (the text is saved on the phone and put in a link).

```js
function cutText(value, max) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}
```
**What it does, in plain words:** cutText(value, max) -> trimmed text with single spaces, cut at max. Anything that is not text gives ''.

```js
export function itemsLabel(lines) {
  if (!Array.isArray(lines)) return '';
  const named = lines.filter((l) => l && cutText(l.name, MAX_NAME));
  if (named.length === 0) return '';
  const shown = named.slice(0, MAX_LINES_SHOWN).map((l) => {
    const name = cutText(l.name, MAX_NAME);
    const size = cutText(l.variantLabel, 12);
    const qty = Number.isInteger(l.quantity) && l.quantity > 0 ? l.quantity : 1;
    return `${name}${size ? ` (${size})` : ''} × ${qty}`;
  });
  const more = named.length - shown.length;
  if (more > 0) shown.push(`+${more} more`);
  return shown.join(', ').slice(0, MAX_TEXT);
}
```
**What it does, in plain words:** PIECE 1: itemsLabel(lines) -> 'ankara top × 1, polo (M) x 2, +1 more' or ''. lines = basket lines or the order's items: { name, quantity, variantLabel? }. Lines without a name are skipped. Example: [{ name: 'ankara top', quantity: 1 }] -> 'ankara top × 1'. Not a list -> ''.

```js
export function orderNumber(orderId) {
  return shortOrderRef(orderId);
}
```
**What it does, in plain words:** PIECE 2: orderNumber(orderId) -> 'A41F2C'. The very same rule the owner screen uses, so both sides read the same number.

```js
export function shopperMessage({ row, name = '' } = {}) {
  const r = row || {};
  const shop = cutText(r.shopName, 80) || cutText(r.slug, 80) || 'there';
  const who = cutText(name, 80);
  const number = orderNumber(r.orderId);
  const items = cutText(r.itemsText, MAX_TEXT);
  const amount = kesWords(r.totalCents);
  const about = [items, amount].filter(Boolean).join(', ');
```
**What it does, in plain words:** PIECE 3: shopperMessage({ row, name }) -> the message the WhatsApp button opens with. row = a My orders row (shopName, slug, orderId, itemsText, totalCents, receipt, state). name = the name the shopper gave at checkout, or ''. Without a name it starts "Hi Amina's Boutique, about my order ...". Example: Hi Amina's Boutique, this is Wanjiru. About my order A41F2C: ankara top × 1, KES 1,500. M-Pesa code: UL36I4MJ5P.

```js
  let text = `Hi ${shop}, ${who ? `this is ${who}. About` : 'about'} my order${number ? ` ${number}` : ''}${about ? `: ${about}` : ''}.`;
  const receipt = cutText(r.receipt, 40);
  if (r.state === 'paid') {
    if (receipt) text += ` M-Pesa code: ${receipt}.`;
  } else {
    text += ' Payment not confirmed yet.';
  }
  return text;
}
```

```js
export function searchRows(rows, query) {
  const list = Array.isArray(rows) ? rows : [];
  const q = String(query || '').trim().replace(/^#/, '').toLowerCase();
  if (!q) return list;
  return list.filter((row) => {
    const haystack = [row.shopName, row.slug, row.itemsText, orderNumber(row.orderId), row.receipt]
      .filter((v) => typeof v === 'string')
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}
```
**What it does, in plain words:** PIECE 4: searchRows(rows, query) -> the rows that match. Empty or blank query -> all rows. Matches the shop name, the item names, the order number (typed with or without #) and the M-Pesa code, ignoring letter case.

```js
export function showSearch(rows) {
  return Array.isArray(rows) && rows.length >= SEARCH_MIN_ROWS;
}
```
**What it does, in plain words:** PIECE 5: showSearch(rows) -> true when the list is long enough for a search box to help.

## If you only read this part

- **What it is:** a shopper who needs to confirm one order with the shop must be able to say WHICH order: the item, the short order number and the M-Pesa code. This file holds the plain rules for that: how to write the item names, how to write the order number, the message the WhatsApp button opens with, and how the My orders search box finds an order.
- **Real life:** Real life: Wanjiru has three orders from Amina's Boutique. She taps WhatsApp on the delivered one. WhatsApp opens with "Hi Amina's Boutique, this is Wanjiru. About my order A41F2C: ankara top × 1, KES 1,500. M-Pesa code: UL36I4MJ5P." Amina types A41F2C (or the code) in her Orders search and sees exactly that order.
- **Use it like this:** const text = itemsLabel(basketLines); const no = orderNumber(row.orderId); const msg = shopperMessage({ row, name }); const shown = searchRows(rows, 'a41f2c'); if (showSearch(rows)) { /* draw the box */ }
- **If it breaks:** the card still says "1 item" -> the order was saved before item names were kept (old orders keep the count; new ones get names). The message has no name -> the shopper never gave one at checkout (it is left out on purpose). The search box is missing -> fewer than 5 orders. A code search finds nothing -> the order row has no receipt yet (not paid, or saved before the code was kept).

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
