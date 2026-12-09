# CheckoutForm.js

**FILE:** `apps/web/src/components/shop/CheckoutForm.js` (Week 30 Day 3, Cleanup C2)

> This guide is generated from the explanation at the top of the file itself, so the two always say the same thing.

## WHY THIS FILE EXISTS

The first checkout screen. The customer sees:
  1. YOUR ORDER   what is in the basket, and the total
  2. YOUR DETAILS their name and M-Pesa phone number (nothing else)
  3. one big button:  "Pay KES 480.00 with M-Pesa"
Tapping the button creates the order on the server and sends the M-Pesa
request to the customer's phone. Then it tells the page "payment started"
so the next screen (waiting for the PIN) can take over.

## WHY IMPORTANT

This is where money is won or lost. Every extra box, every confusing word,
every unclear error costs a sale. Kenyan customers are impatient and on a
phone: name + number + one button, nothing more.

## DANGER

1. Client file ('use client'). Must be used INSIDE <CartProvider>.
2. The prices on this screen are for SHOWING only. The server reads the real
   prices from its database and the M-Pesa request asks for the server's
   total. Never send prices from here.
3. A double tap must NOT make two orders or two M-Pesa prompts. While the
   button is working it is disabled (the `busy` flag).
4. If the order was created but the M-Pesa request FAILED (no internet, too
   many tries), "Try again" must repeat ONLY the payment. Making a second
   order would leave a ghost order behind. We remember the first order in
   `order` and reuse it as long as nothing the customer typed has changed.
5. The phone number must never be written to the console or the address bar.

## WHAT IT SOLVES

- Fewest possible boxes: name and M-Pesa number, both remembered on this
  phone for next time.
- Clear, kind errors, shown right next to the box that needs fixing.
- Safe retries (no duplicate orders, no double prompts).

## SYSTEM DESIGN PRINCIPLE

Fail early, fail kindly, retry safely. Checks run in the browser first (fast,
free), and the server checks AGAIN (never trust the browser). The same
phone rule is used on both sides.

## RULES

1. The phone rule here MIRRORS the server's normalizePhone (Daraja service):
   it ignores spaces, dashes, brackets and a leading +, and accepts
   07xxxxxxxx, 01xxxxxxxx, 7xxxxxxxx, 1xxxxxxxx, 2547xxxxxxxx, 2541xxxxxxxx.
2. Name: 1 to 80 characters (the same as the server).
3. The basket is read-only here. To change it, the customer goes back to
   the shop (a link is provided).
4. Money is always shown with formatKes.

## PRACTICAL EXAMPLE

<CheckoutForm slug="aminas-boutique" onStarted={(orderId, phone) => ...} />

## DECISIONS

- Name and phone are saved to the phone's memory (lib/cart.js) when the
  customer taps Pay, so next time the form is already filled.
- The button says the amount: "Pay KES 480.00 with M-Pesa". No surprises.
- Errors from the server are shown in a red box above the button, in the
  server's own kind words. A refused product (sold out, hidden) also shows a
  link back to the shop.
- Solid colours only: white page, navy headings, orange Pay button.

## WHERE USED

CheckoutFlow.js (the page's brain) shows this first.

## TRADEOFFS

+ Very short, hard to get wrong.
- No delivery address box here on purpose: it is asked AFTER payment, so
  nothing stands between the customer and paying.
- The phone rule is copied from the server. If the server's rule changes,
  change it here too (a comment on both sides says so).

## HOW TO USE

import CheckoutForm from './CheckoutForm';

## PIECE BY PIECE — real life: paying at the kiosk

checkPhone        = the vendor squinting at your number: "that is not a
                    Safaricom/Airtel number, is it?" Cleans it and checks it.
prettyPhone       = writing your number neatly: 0712 345 678.
YOUR ORDER card   = the vendor reading your basket back to you with the total.
name / phone boxes= "Your name? Your M-Pesa number?" Nothing else.
order (remembered)= the paper slip. If the M-Pesa message fails to reach you,
                    she does NOT write a second slip. She just asks again.
busy              = the vendor is busy with you; a second tap does nothing.
Pay button        = "That will be KES 480. I am sending the request to your
                    phone now."

---

## ADDED IN BATCH 4c-5b (Week 30 Day 3): "SOLD OUT / ONLY 2 LEFT"

When the API refuses Pay with `409 out_of_stock` (Batch 4c-5a), the red box now shows the API's message, then one line per problem product ("Kitenge dress: only 2 left"), then the "Back to the shop" link (the same link `items_unavailable` already had).

- The lines come from `outOfStockLines(formError)` and the link rule from `needsShopLink(formError)`, both in `lib/checkoutErrors.js` (pure, tested).
- The text is the API's own wording, drawn as plain text (React escapes it). The screen never invents a number.
- The refusal happens at the **order-creation** call, so no payment prompt is sent and no order exists. The shopper changes the basket on the shop page and tries again.
- Verified in a fake browser: with a basket of 3 dresses and the API answering out_of_stock, the line, the message and the shop link appear and only the checkout call was made (no payment call).
- Nothing removed: validation, remembering the customer's details, creating the order, reusing the order on a retry, starting the payment and all other messages are unchanged.
## ADDED IN FEATURE 3b: ONE ROW PER SIZE

In the "Your order" list: the row key is now `lineKey(line.productId, line.variantId)` (so "dress M" and "dress L" are two rows, not a clash), and the chosen size is shown under the product name when there is one. The import line gained `lineKey`. Checkout still sends only product and quantity (sizes of one product added together) until the safe-stock feature. Nothing else changed.

## CHANGED IN THE SINGLE-SHOP FLOW (Batch 1)

The order lines are editable here via [BasketLines](BasketLines.md), folded after 3 ("Show N more items"). The old "Change" link is gone. Section renamed "Pay with M-Pesa" with the new helper text, the line "Delivery is arranged with the shop after you pay.", a sticky Pay bar, and "Keep shopping" on the empty basket.

## ADDED (Delivery tracker)

The one sentence "Delivery is arranged with the shop after you pay." is now `<CheckoutDeliveryNote slug />`, which names the shop and points to the receipt. Nothing else in the checkout changed. See [CheckoutDeliveryNote.md](CheckoutDeliveryNote.md).

## Week 31 Day 3 additions (shopper side of How customers buy)

After the pay request, `isManualAnswer(started.data)` tells the page whether this shop wants a hand payment; the third argument of `onStarted` is `{ manual }`. The M-Pesa prompt path is unchanged.

## Week 31 Day 4 update (added, nothing above was removed)

New prop `handPay` (default false). Every changeable word on the pay step (heading, phone label, button, busy text) now comes from `checkoutWords(handPay, formatKes(totalCents))` in `shopperBuying.js`. The M-Pesa wording is unchanged when `handPay` is false. The form's behaviour (validation, create order, start payment, Pay to card) is untouched.
