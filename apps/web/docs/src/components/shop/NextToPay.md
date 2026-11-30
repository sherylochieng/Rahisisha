**FILE: apps/web/src/components/shop/NextToPay.js**

## RELATED FILES

- apps/web/docs/src/components/shop/NextToPay.md (its guide, line by line)
- [apps/web/src/hooks/useAllBaskets.js](../../../../src/hooks/useAllBaskets.js) (the baskets still waiting)
- [apps/web/src/hooks/usePaidOrders.js](../../../../src/hooks/usePaidOrders.js) (the orders already paid)
- [apps/web/src/lib/baskets.js](../../../../src/lib/baskets.js) (what a basket looks like)
- [apps/web/src/lib/marketplaceView.js](../../../../src/lib/marketplaceView.js) (kesWords)
- [apps/web/src/components/shop/PaymentStatus.js](../../../../src/components/shop/PaymentStatus.js) (shows it on the "Payment received" screen)
- [apps/web/src/components/market/ThanksView.js](../../../../src/components/market/ThanksView.js) (where "Everything is paid" leads)

## WHY THIS FILE EXISTS

After a shopper pays one shop, the payment-received screen should say what comes next: either "Next: pay <shop>" (other
baskets are still waiting) or "Everything is paid" with a way to give delivery details once. This card is that message.

## WHY IMPORTANT

Without it the shopper pays one shop, sees "Thank you", and forgets the baskets at the other shops: lost sales and
half-finished trips.

## DANGER

It must never count the shop just paid as "waiting" (its basket was cleared, but the order of effects on screen can lag by
a moment, so it is filtered by slug), and it must not appear on a failed or waiting payment (PaymentStatus only draws it
inside the paid view).

## WHAT IT SOLVES

Real life: Amina has paid Zawadi Fashions. The screen shows "Next: pay Mama Njeri Shoes, KES 600" with a button to that
shop's checkout, and "View all baskets". After the last shop she sees "Everything is paid, add your delivery details once".

## SYSTEM DESIGN

Architecture: small client component over two hooks. Layer: component (client).
Flow: useAllBaskets (waiting) + usePaidOrders (paid) -> decide -> one card -> link to the next shop's checkout or /thanks.
In: slug (the shop just paid). Out: a card or nothing. Must never: change any basket or order.
Scaling: per shopper only. Where it sits: shop components, inside PaymentStatus's paid view.

## SYSTEM DESIGN PRINCIPLE

Thin component, logic in the hooks and lib; show a next step only when there is one.

## RULES

1. If other shops have baskets: offer the first one (by name) and say how many more wait.
2. Else, if two or more recent paid orders still lack delivery details: offer the thank-you page.
3. Else draw nothing (one paid order already shows its own delivery form on the same screen).

## DECISIONS

Alternative: auto-redirect to the next shop. Rejected: the shopper may want to stop; a button respects that.

## WHERE USED

PaymentStatus.js (PaidView).

## TRADEOFFS

Gain: finishes the trip. Cost: one more card on the success screen, only when useful.

## HOW TO USE (worked example)

```js
<NextToPay slug={slug} />   // inside the paid view
```

## REUSE IN FUTURE PROJECTS

Salon app: "Next: pay the deposit at <salon>". Farm market: "Next: pay <farm>". Change the words and links.

## WHEN SOMETHING GOES WRONG

Symptom: it offers the shop that was just paid. Cause: the basket was not cleared (see PaymentStatus clear()).
Symptom: nothing shows with two paid shops. Cause: the ledger was not written; check PaymentStatus and storage access.

## LINE BY LINE

```js
const baskets = useAllBaskets();
const paid = usePaidOrders();
if (!baskets.ready || !paid.ready) return null;
```
Both hooks must have read the phone before anything is drawn.

```js
const waiting = baskets.baskets.filter((b) => b.slug !== slug);
```
The other shops that still have a basket. The shop just paid is filtered out by its address word.

```jsx
if (waiting.length > 0) { ... "Next: pay {next.shopName}" ... <Link href={`/shop/${next.slug}/checkout`}> ... }
```
The orange card: the first waiting shop by name, how many items and how much, a button to that shop's existing checkout, and "N more shops are waiting" with a link to all baskets.

```jsx
if (paid.pending.length >= 2) { ... "Everything is paid" ... <Link href="/thanks"> }
```
Nothing waiting, but two or more recent paid orders still lack delivery details: the green card with a button to `/thanks`.

```js
return null;
```
Otherwise draw nothing: a single paid order already shows its own delivery form on the same screen.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

After a payment, `NextToPay` offers the next shop to pay, or the thank-you page when everything is paid. It changes nothing; it only reads the two hooks and links to the existing checkout or `/thanks`.
