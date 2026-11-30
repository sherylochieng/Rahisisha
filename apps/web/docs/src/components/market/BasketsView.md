**FILE: apps/web/src/components/market/BasketsView.js**

## RELATED FILES

- [apps/web/docs/src/components/market/BasketsView.md](BasketsView.md) (its guide, line by line)
- [apps/web/src/hooks/useAllBaskets.js](../../../../src/hooks/useAllBaskets.js) (the baskets and the sums)
- [apps/web/src/lib/baskets.js](../../../../src/lib/baskets.js) (the rules behind them)
- [apps/web/src/lib/cart.js](../../../../src/lib/cart.js) (clearCart removes one shop's basket)
- [apps/web/src/lib/marketplaceView.js](../../../../src/lib/marketplaceView.js) (kesWords writes the money)
- [apps/web/src/lib/photoUrl.js](../../../../src/lib/photoUrl.js) (small product photos)
- [apps/web/src/app/(market)/baskets/page.js](../../../../src/app/%28market%29/baskets/page.js) (the page that places it)
- [apps/web/src/app/shop/[slug]/checkout/page.js](../../../../src/app/shop/%5Bslug%5D/checkout/page.js) (where "Pay" leads: the shop's existing checkout, unchanged)

## WHY THIS FILE EXISTS

The body of the "Your baskets" page: one card per shop the shopper has added things to, each with its items, its own
total and its own "Pay <shop> with M-Pesa" button. It reuses the checkout that already exists for each shop.

## WHY IMPORTANT

This is where a shopper who browsed many shops turns their baskets into payments. Each shop is paid separately because
each M-Pesa payment goes to one seller.

## DANGER

The prices shown here come from the phone's storage, so they are for SHOWING only. The checkout asks the server to price
the order again, so a changed number in storage can never lower what is charged. Never send these totals to the server as
the truth. Removing a basket must ask first, because it throws away what the shopper picked.

## WHAT IT SOLVES

Real life: Amina opens the bag and sees "2 shops, 3 items, KES 5,600 in total", then a card for Zawadi Fashions (2 dresses,
KES 5,000) with "Pay Zawadi Fashions with M-Pesa", and a card for Mama Njeri Shoes (1 pair, KES 600).

## SYSTEM DESIGN

Architecture: client component (state in the browser) inside a server page. Layer: component (client).
Flow: phone storage -> useAllBaskets -> cards -> Pay link -> /shop/<slug>/checkout (existing page, existing payment).
In: nothing (reads through the hook). Out: markup. Must never: call the payment API, or send totals anywhere.
Scaling: at most 20 baskets of at most 30 lines, all from the shopper's own phone; no server work at all.
Where it sits: market components, used only by /baskets.

## SYSTEM DESIGN PRINCIPLE

Thin shell over a hook and pure rules; reuse the existing checkout instead of a second payment flow (DRY, one place that
takes money). Optimistic, local-first state with the server as the only authority on prices.

## RULES

1. One card per shop, never merged, each with its own Pay button.
2. Show money in whole shillings (kesWords).
3. Remove needs a second tap ("Yes, remove") so a slip does not lose a basket.
4. Until the phone has been read, show a calm placeholder, not "no baskets".
5. An empty state links to Explore products and Explore shops.

## DECISIONS

Alternative: edit quantities here. Rejected for now: the shop's checkout page already has the full basket editor
(BasketPanel); this page links there ("Change items") instead of copying it.
Alternative: pay all shops with one button. Rejected: separate sellers, separate payments.

## WHERE USED

(market)/baskets/page.js.

## TRADEOFFS

Gain: one calm place for everything waiting, no duplicate checkout code. Cost: changing a quantity takes one extra tap
(to the shop's checkout).

## HOW TO USE (worked example)

```js
<BasketsView />   // no props, inside the (market) layout
```

## REUSE IN FUTURE PROJECTS

Example 1, a salon booking app: "Your bookings" with a Pay button per salon. Example 2, a farm produce market: "Your
baskets" with a Pay button per farm. Change the words and the Pay link. Rahisisha specific: M-Pesa wording and the
/shop/<slug>/checkout link. General: one card per seller with its own total.
Copy checklist: this file, useAllBaskets, lib/baskets.js, cart.js (clearCart). First test: baskets.test.mjs.

## WHEN SOMETHING GOES WRONG

Symptom: "No baskets yet" although you added things. Cause: you added them in a private window or another browser; baskets
live per browser. Symptom: a shop name looks like its address word. Cause: that shop page was never opened after this
update, so its name was not saved; open the shop once. Symptom: Pay opens an empty checkout. Cause: the basket was
emptied in another tab; the cards update by themselves, refresh once.

## LINE BY LINE

```js
const { ready, baskets, shops, count, totalCents } = useAllBaskets();
const [confirming, setConfirming] = useState('');
```
All the baskets and sums from the hook. `confirming` holds the address word of the shop whose "Remove basket" was tapped once ('' = none), which gives the two-tap remove.

```jsx
if (!ready) return <p>Looking for your baskets…</p>;
```
Before the phone has been read we must not say "No baskets yet", because that would be wrong for a moment on every visit.

```jsx
if (baskets.length === 0) { return (...No baskets yet... Explore products / Explore shops) }
```
The empty state: a bag icon, a sentence and two ways to start shopping.

```jsx
<p>{shops} shops · {count} items · {kesWords(totalCents)} in total</p>
{shops > 1 && <p>Each shop is paid separately with M-Pesa, so you will pay {shops} times.</p>}
```
The sums at the top, in whole shillings (`kesWords`). With more than one shop, a plain reminder that each is paid on its own.

```jsx
function BasketCard({ basket, confirming, onAsk, onCancel }) { ... }
```
One shop's card:
- the shop name (a link to the shop) and its item count;
- one row per line: a small photo (`photoUrl(..., 'thumb')`, or a grey placeholder), the name, the size if any, `quantity × price`, and the line total;
- "Total for this shop" and the orange button `Pay <shop> with M-Pesa`, which goes to `/shop/<slug>/checkout`, the checkout that already exists. That page takes the payment and prices the order again on the server;
- "Change items" (the same checkout page, where the basket editor lives), "Keep shopping" (the shop), and "Remove basket". Tapping Remove once shows "Yes, remove" and "Keep it"; "Yes, remove" calls `clearCart(slug)`, which empties that shop's basket and sends the signal so the card disappears at once.

```jsx
<BasketCard key={b.slug} basket={b} confirming={confirming === b.slug} onAsk={() => setConfirming(b.slug)} onCancel={() => setConfirming('')} />
```
One card per shop in a one-column list on phones and two columns from `md` up.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

The page body of "Your baskets": a card per shop with its items, its own total and its own Pay button (the shop's existing checkout). Removing a basket takes two taps. The prices are only for showing; the server prices the order at checkout. Baskets are per browser.
