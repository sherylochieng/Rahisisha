# UnconfirmedPaymentNote.js: the calm "could not confirm" message

**File:** [`apps/web/src/components/market/UnconfirmedPaymentNote.js`](../../../../src/components/market/UnconfirmedPaymentNote.js)

**RELATED FILES**
- [UnconfirmedPaymentNote.js](../../../../src/components/market/UnconfirmedPaymentNote.js) the component
- [unconfirmedPayment.js](../../../../src/lib/unconfirmedPayment.js) | [guide](../../lib/unconfirmedPayment.md) the rule that decides when it shows
- [useShopContacts.js](../../../../src/hooks/useShopContacts.js) | [guide](../../hooks/useShopContacts.md) loads the shop's contacts
- [ShopContactButtons.js](../../../../src/components/shop/ShopContactButtons.js) the Show contact and WhatsApp buttons, reused
- [WaitingPaymentCheck.js](../../../../src/components/market/WaitingPaymentCheck.js) | [guide](WaitingPaymentCheck.md) the "Check my payment again" button under it
- [MyOrdersView.js](../../../../src/components/market/MyOrdersView.js) | [guide](MyOrdersView.md) the card that draws it

## WHY THIS FILE EXISTS
After 5 minutes of waiting, the shopper must be told clearly what is happening and what to do, with the shop one tap away.

## WHY IMPORTANT
A stuck shopper who has paid and is told nothing loses trust. This note says the payment is safe if the SMS came, says not to pay again, and gives the shop's Call and WhatsApp so the shop can confirm the order.

## DANGER
1. It never says the payment succeeded or failed. 2. It never invites a second payment. 3. Contacts come from the shop's public data only.

## WHAT IT SOLVES (real life)
After 6 minutes Amina reads "We could not confirm this payment with M-Pesa. If you got an M-Pesa SMS, your payment is safe. Show that SMS to the shop..." and taps WhatsApp.

## SYSTEM DESIGN
```
Row -> UnconfirmedPaymentNote -> useShopContacts -> public shop route; buttons -> ShopContactButtons
```
Layer: component, thin shell. In: the order row. Out: markup.

## SYSTEM DESIGN PRINCIPLE
Separation of concerns; DRY (the existing contact buttons are reused, not copied).

## RULES
`'use client'`; `role="status"`; brand colours; the wording never changes the meaning above.

## DECISIONS
The note and the contact buttons are one component so the card has one clear block to read.

## TRADEOFFS
One calm place for the message. The wording is fixed here, so change it here only.

## HOW TO USE
```jsx
{unconfirmed && <UnconfirmedPaymentNote row={row} />}
```

## REUSE IN FUTURE PROJECTS
1. **Booking app:** "We could not confirm your deposit" with the salon's buttons. 2. **School fee tracker:** the same with the school office's buttons. Change the words and the contact source.

## LINE BY LINE
```jsx
const contacts = useShopContacts(row.slug, true);
```
Loads the shop's public contacts, because this note is on screen.

```jsx
<div role="status" className="rounded-lg bg-slate-50 p-3">
  <p ...>We could not confirm this payment with M-Pesa</p>
  <p ...>If you got an M-Pesa SMS, your payment is safe. Show that SMS to the shop and they will confirm your order. Please do not pay again.</p>
</div>
```
The grey calm box. `role="status"` lets screen readers read it out.

```jsx
{contacts && <ShopContactButtons contacts={contacts} shopName={row.shopName || row.slug} />}
```
Shows the shop's Show contact and WhatsApp buttons only when the shop shared contacts.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Message but no buttons | no shared contacts, or the public read failed | the shop's Contact tab | the shop adds its numbers |

## IF YOU ONLY READ THIS PART
A calm grey note that says the payment is safe, not to pay again, and shows the shop's contacts.
