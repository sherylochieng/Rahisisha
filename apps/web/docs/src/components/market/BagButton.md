**FILE: apps/web/src/components/market/BagButton.js**

## RELATED FILES

- [apps/web/docs/src/components/market/BagButton.md](BagButton.md) (its guide, line by line)
- [apps/web/src/hooks/useAllBaskets.js](../../../../src/hooks/useAllBaskets.js) (where the number comes from)
- [apps/web/src/lib/baskets.js](../../../../src/lib/baskets.js) (the rules behind the number)
- [apps/web/src/components/market/MarketHeader.js](../../../../src/components/market/MarketHeader.js) (places it in the sticky header)
- [apps/web/src/app/(market)/baskets/page.js](../../../../src/app/%28market%29/baskets/page.js) (where it leads)

## WHY THIS FILE EXISTS

The shopping bag in the sticky header. It shows how many items the shopper has waiting across ALL shops, so they are
reminded of what they have not paid for, and one tap opens "Your baskets".

## WHY IMPORTANT

Shoppers browse many shops. Without a bag that follows them, a basket at the first shop is forgotten by the time
they reach the fifth, and the sale is lost.

## DANGER

It must draw the same thing on the server and on the first paint on the phone (the icon, no number), and only then show
the number. If it showed a number during the first render it would disagree with the server and React would complain.
If the icon disappeared when the bag is empty, shoppers would not know where their baskets are once they add something.

## WHAT IT SOLVES

Real life: Amina has 2 dresses at one shop and 1 pair of shoes at another. The header bag shows an orange 3. She taps
it and lands on "Your baskets".

## SYSTEM DESIGN

Architecture: small client component, a thin shell over useAllBaskets. Layer: component (client).
Flow: phone storage -> useAllBaskets -> BagButton -> link to /baskets.
In: nothing. Out: a link with an icon and an optional badge. Must never: read storage itself or change a basket.
Scaling: per shopper only; cost does not depend on the number of shops on the platform.
Where it sits: market components, in the header row beside Login.

## SYSTEM DESIGN PRINCIPLE

Thin component, logic in the hook and lib (functional core). Progressive enhancement: the link works with no number.

## RULES

1. Always show the bag icon; show the number only when there is something in a basket and the phone has been read.
2. The number is ITEMS (all quantities added up), not shops.
3. 99 or more shows as 99+, so the badge never grows too wide.
4. The link's spoken label tells a screen reader how many items and from how many shops.

## DECISIONS

Alternative: show the total money in the badge. Rejected: too wide for a phone header; the total is on the page.
Alternative: hide the icon when empty. Rejected, see DANGER.

## WHERE USED

MarketHeader.js, in the top row.

## TRADEOFFS

Gain: a constant reminder. Cost: one more icon in a busy header (kept small).

## HOW TO USE (worked example)

```js
<BagButton />   // no props
```

## REUSE IN FUTURE PROJECTS

Example 1, a salon booking app: a "My bookings" icon with the number of unpaid bookings. Example 2, a school fees
tracker: a "Pay fees" icon with the number of children with a balance. Change the link and the label words.
Rahisisha specific: the /baskets link and the words. General: the badge pattern. Copy checklist: this file, the hook,
lib/baskets.js. First test to run: the basket tests in baskets.test.mjs.

## WHEN SOMETHING GOES WRONG

Symptom: the number does not change after Add. Look at useAllBaskets and the BASKETS_CHANGED_EVENT in cart.js.
Symptom: the badge shows on the home page but the shop pages have no bag. Correct: shop pages have their own basket
button for THAT shop; this bag is for the marketplace pages.

## LINE BY LINE

```js
const { ready, count, shops } = useAllBaskets();
const showNumber = ready && count > 0;
```
Ask the hook for the numbers. The number shows only after the phone has been read and when something is waiting, so the server and the first paint match (the icon alone).

```js
const label = showNumber ? `Your baskets, ${count} items from ${shops} shops` : 'Your baskets';
```
The words a screen reader says, with the right singular and plural.

```jsx
<Link href="/baskets" aria-label={label} className="relative flex h-8 w-8 ...">
  <i className="ti ti-shopping-bag ..." />
  {showNumber && <span className="absolute -right-1 -top-1 ...">{count > 99 ? '99+' : count}</span>}
</Link>
```
A round link with the Tabler bag icon. The orange badge sits on the top right corner (`absolute`) and shows the number of ITEMS (not shops). From 100 up it says `99+`, so the badge never grows too wide for a phone header.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

A bag icon in the header with an orange number: items waiting across all shops. It always shows the icon, shows the number only when there is something, and opens `/baskets`. All the counting is in `useAllBaskets` and `lib/baskets.js`.

## UPDATE (Week 31 Day 5, bigger tap area on a phone)

- On a phone the bag now sits on the second row of the header, beside Login. It looks the same size (`h-8 w-8`), but two classes were added to the link: `after:absolute after:-inset-1 after:content-['']` draws an invisible ring around it, so the part you can tap grows from about 32px to about 40px, a comfortable thumb size, without making the row taller.
- `md:after:hidden` switches the ring off from the medium breakpoint up, where a mouse is precise and a bigger ring would only overlap Login.
- **Real life:** a shopper taps the bag with a thumb on a 360px wide phone and opens Your baskets the first time, not the second.
- **When something goes wrong:** if the bag is hard to hit, check that both `after:` classes are still on the link. The check is in [marketHeaderPhone.test](../../../tests/marketHeaderPhone.test.md).

Nothing was removed from this guide by this update.
