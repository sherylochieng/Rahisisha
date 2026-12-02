# WaitingPaymentCheck.js: "Check my payment" on a waiting order card

**File:** [`apps/web/src/components/market/WaitingPaymentCheck.js`](../../../../src/components/market/WaitingPaymentCheck.js)

**RELATED FILES**
- [WaitingPaymentCheck.js](../../../../src/components/market/WaitingPaymentCheck.js) the component
- [useMyOrders.js](../../../../src/hooks/useMyOrders.js) | [guide](../../hooks/useMyOrders.md) `askMpesaForOrder`
- [paymentCheckAnswer.js](../../../../src/lib/paymentCheckAnswer.js) | [guide](../../lib/paymentCheckAnswer.md) the six kind answers
- [paymentCheckAnswer.test.mjs](../../../../tests/paymentCheckAnswer.test.mjs) tests the answers
- [MyOrdersView.js](../../../../src/components/market/MyOrdersView.js) | [guide](MyOrdersView.md) the card that holds it
- [PaymentStatus.js](../../../../src/components/shop/PaymentStatus.js) | [guide](../shop/PaymentStatus.md) where "Open payment screen" goes
- [checkout.controller.js](../../../../../api/src/controllers/checkout.controller.js) check-payment, one check per order every 5 seconds

## WHY THIS FILE EXISTS
A card that says "Waiting for M-Pesa" had no way to ask M-Pesa. A shopper who paid, but whose callback was lost, could be stuck for ever. This is the one button and the kind answer under it.

## WHY IMPORTANT
It is the way out of a stuck payment, and it prevents double payment by saying the payment is safe if the SMS came.

## DANGER
1. It only asks. Only the server, after asking Safaricom, decides that money was paid.
2. It must never invite a second payment while the answer is "not confirmed yet".
3. No raw errors are ever shown.

## WHAT IT SOLVES (real life)
Amina paid KES 20, got the SMS, and the card still says Waiting for M-Pesa. She taps Check my payment. The card turns Paid, or she reads that her payment is safe and to try again in a minute or call the shop.

## SYSTEM DESIGN
```
card -> WaitingPaymentCheck -> askMpesaForOrder -> checkPayment -> API -> Safaricom
                                   |-> if the answer is paid: saved lists change -> every order list redraws the card as Paid
```
Layer: component, thin shell. In: the order row. Out: markup. Scale: one button per waiting card; the server allows one check per order every 5 seconds and the button is disabled while a check runs.

## SYSTEM DESIGN PRINCIPLE
Separation of concerns; DRY (the marketplace orders page and a shop's orders tab share the card, so they share the button); defence in depth.

## RULES
`'use client'`; `role="status"` on the answer; brand colours only.

## DECISIONS
A secondary "Open payment screen" link, not a whole-card link: the card also holds other buttons and links, and a whole-card link would make those taps go to the wrong place.

## TRADEOFFS
One button solves the stuck card, at the cost of one more server call per tap (limited by the server).

## HOW TO USE
```jsx
{row.state === 'waiting' && <WaitingPaymentCheck row={row} />}   // row needs orderId, slug
```

## REUSE IN FUTURE PROJECTS
1. **Booking app with deposits:** "Check my deposit" on a waiting booking card; swap `askMpesaForOrder` for your own check.
2. **School fee tracker:** "Check my payment" on an unpaid invoice row.
Copy checklist: this file, `paymentCheckAnswer.js`, the hook function, the test. First test: `paymentCheckAnswer.test.mjs`.

## LINE BY LINE
```jsx
const [busy, setBusy] = useState(false);
const [note, setNote] = useState(null);
```
`busy` is true while M-Pesa is asked, so a second tap does nothing. `note` is the kind answer under the button.

```jsx
async function check() {
  if (busy) return;
  setBusy(true); setNote(null);
  const answer = await askMpesaForOrder(row.orderId);
  setNote(answer); setBusy(false);
}
```
The tap. It asks, then shows `{ kind, text }`. If M-Pesa confirmed, the hook has already recorded the paid order, so the lists redraw and this card becomes a Paid card.

```jsx
<button onClick={check} disabled={busy}>{busy ? 'Checking with M-Pesa…' : 'Check my payment'}</button>
{note && <p role="status" className={NOTE_LOOK[note.kind]}>{note.text}</p>}
<Link href={`${shopHref}/checkout`}>Open payment screen</Link>
```
The orange button, the coloured answer line, and a quiet link to the payment screen for a shopper who wants to see the waiting screen again.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Says it cannot find the order | the order is no longer in the saved waiting list | the phone's saved list | none; open the shop |
| Always "Could not check right now" | no internet or the API is down | the browser network tab | check the API address |
| Button never answers | check-payment is slow | the network tab | wait; the button re-enables |

## IF YOU ONLY READ THIS PART
One orange button on each waiting card asks M-Pesa. The answer is kind, never invites a second payment, and a paid answer turns the card Paid.

---

## ADDED (Week 30 Day 3, part 2): the `again` label

A new optional prop `again` (default false). When true, the button reads "Check my payment again". The card passes it once the order is unconfirmed (5 minutes or more). Nothing else changed. See [unconfirmedPayment.md](../../lib/unconfirmedPayment.md).
