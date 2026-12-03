**FILE: apps/web/src/components/shop/ShopContactCard.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopContactCard.js](../../../../src/components/shop/ShopContactCard.js) the file itself
- [apps/web/docs/src/components/shop/ShopContactCard.md](ShopContactCard.md) its guide
- [apps/web/src/lib/shopContacts.js](../../../../src/lib/shopContacts.js) cleanContacts, whatsappHref, telHref, prettyNumber
- [apps/web/src/components/shop/PaymentStatus.js](../../../../src/components/shop/PaymentStatus.js) shows it on the paid receipt
- [apps/web/src/components/market/MyOrdersView.js](../../../../src/components/market/MyOrdersView.js) shows it under a paid order
- [apps/api/src/controllers/checkout.controller.js](../../../../../api/src/controllers/checkout.controller.js) the order status answer that carries shopContacts (paid only)

## WHY THIS FILE EXISTS

the "Contact the shop" card a customer sees after paying: WhatsApp, call, delivery note and hours.

## WHY IMPORTANT

after paying, the customer should be able to reach the shop in one tap.

## DANGER

it must draw nothing when there are no contacts (owner switched them off, or nothing filled in).

## WHAT IT SOLVES

Real life: the card the shopkeeper hands you after you pay.

## SYSTEM DESIGN

component layer, no state. Receipt / Orders -> cleanContacts(...) -> THIS. The data only exists for paid orders (the API decides).

## SYSTEM DESIGN PRINCIPLE

separation of concerns, validate at the edge (links only from checked numbers).

## RULES

links are built only from checked numbers; the card draws nothing without contacts.

## HOW TO USE (worked example)

```js
<ShopContactCard contacts={contacts} shopName={name} />
```

## REUSE IN FUTURE PROJECTS

a salon app: "Call the salon" after booking. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
import { prettyNumber, telHref, whatsappHref } from '../../lib/shopContacts';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export default function ShopContactCard({ contacts, shopName = 'the shop' }) {
  if (!contacts) return null;
  const wa = whatsappHref(contacts.whatsappNumber, `Hello ${shopName}, I have just paid for my order.`);
  const tel = telHref(contacts.callNumber);
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
  return (
    <section aria-label={`Contact ${shopName}`} className="mt-3 rounded-lg border border-gray-200 bg-white p-4 text-left">
      <h3 className="text-sm font-bold text-brand-navy">Contact {shopName}</h3>
      {contacts.deliveryNote && <p className="mt-1 whitespace-pre-line break-words text-sm text-gray-800">{contacts.deliveryNote}</p>}
      {(wa || tel) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="flex h-11 flex-1 items-center justify-center rounded-lg bg-brand-orange px-4 text-sm font-bold text-white hover:bg-brand-orange-dark active:scale-95">
              WhatsApp {prettyNumber(contacts.whatsappNumber)}
            </a>
          )}
          {tel && (
            <a href={tel} className="flex h-11 flex-1 items-center justify-center rounded-lg border-2 border-brand-navy px-4 text-sm font-bold text-brand-navy hover:bg-gray-50 active:scale-95">
              Call {prettyNumber(contacts.callNumber)}
            </a>
          )}
        </div>
      )}
      {contacts.hours && <p className="mt-3 text-xs text-gray-600">Open: {contacts.hours}</p>}
      {contacts.area && <p className="mt-1 text-xs text-gray-600">Delivery areas: {contacts.area}</p>}
    </section>
  );
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

card missing on a paid order -> the owner switched contacts off, or the order was paid before this feature (no contacts saved).

## IF YOU ONLY READ THIS PART

after paying, the customer should be able to reach the shop in one tap.

Use it like this: `<ShopContactCard contacts={contacts} shopName={name} />`

## ADDED (Delivery tracker)

New optional prop `heading`. Without it the title is "Contact <shop>" exactly as before. The orders page passes "Contact <shop> to arrange delivery" while an order is still only Paid.
Example: `<ShopContactCard contacts={c} shopName="Amina" heading="Contact Amina to arrange delivery" />`.

## ADDED (Orders page)

New optional prop `note`: a sentence under the heading. Example: `<ShopContactCard contacts={c} shopName="Amina" heading="Questions about this order?" note="To follow up on your order, contact Amina using the buttons below." />`. Without it nothing changes.

## ADDED (Week 30 Day 4, ready-typed message)

New optional prop `message`. When given, the WhatsApp button opens with that text; when not, it opens with the old line "Hello {shop}, I have just paid for my order." The My orders card passes `shopperMessage(...)` so the message carries the order number, items, amount and M-Pesa code. See [myOrderInfo.md](../../lib/myOrderInfo.md).
