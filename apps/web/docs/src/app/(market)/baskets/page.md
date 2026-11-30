**FILE: apps/web/src/app/(market)/baskets/page.js**

## RELATED FILES

- [apps/web/docs/src/app/(market)/baskets/page.md](page.md) (its guide, line by line)
- [apps/web/src/components/market/BasketsView.js](../../../../../src/components/market/BasketsView.js) (the whole body; this page only frames it)
- [apps/web/src/components/market/BagButton.js](../../../../../src/components/market/BagButton.js) (the header bag that leads here)
- [apps/web/src/components/shop/OtherBasketsNote.js](../../../../../src/components/shop/OtherBasketsNote.js) (the "View baskets" link on shop pages that leads here)
- [apps/web/src/app/(market)/layout.js](../../../../../src/app/%28market%29/layout.js) (supplies the sticky header and bottom bar)

## WHY THIS FILE EXISTS

The address /baskets: "Your baskets". One place that lists what the shopper has waiting at every shop.

## WHY IMPORTANT

It turns a marketplace of many shops into one shopping trip: add at three shops, then pay each one from here.

## DANGER

Baskets exist only on the shopper's phone, so this page cannot be built on the server with data. It stays a thin server
page that frames a client component. If someone tried to read baskets here, the page would always look empty.

## WHAT IT SOLVES

Real life: Amina taps the bag in the header and sees every basket, with a Pay button per shop.

## SYSTEM DESIGN

Architecture: server page (frame, title) + client island (BasketsView). Layer: page.
Flow: /baskets -> this page -> BasketsView -> useAllBaskets -> phone storage. No API call.
Must never: call the API for baskets or take payment (checkout does). Scaling: static page, free to serve at any traffic.

## SYSTEM DESIGN PRINCIPLE

Local-first for drafts, server only for money. Thin page, logic in components, hooks and lib.

## RULES

Not indexed by search engines (it is personal and empty for a crawler). The page title is "Your baskets".

## DECISIONS

Alternative: a login-based basket in the database. Rejected for now: it blocks first-time shoppers; see lib/baskets.js.

## WHERE USED

Linked from BagButton (header) and OtherBasketsNote (shop pages).

## TRADEOFFS

Gain: free, instant, no account. Cost: per browser. Change when shoppers ask to continue on another device.

## HOW TO USE (worked example)

```js
Open /baskets (localhost:3001/baskets while developing).
```

## REUSE IN FUTURE PROJECTS

Salon booking app: /bookings. Farm produce market: /baskets with farms. Copy this page, BasketsView and the hook.

## WHEN SOMETHING GOES WRONG

Symptom: "No baskets yet" with items added. Cause: other browser or private window; baskets are per browser.

## LINE BY LINE

```js
export const metadata = { title: 'Your baskets', robots: { index: false } };
```
The tab title, and a note to search engines not to list this page (it is personal and empty for a crawler).

```jsx
export default function BasketsPage() {
  return (<main ...><h1>Your baskets</h1><p>Saved on this phone. Each shop is paid on its own.</p><BasketsView /></main>);
}
```
A thin server page: a heading, a one-line explanation and the client component that reads the phone. The header, the orange bottom bar and "Back to top" come from the `(market)` layout.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

`/baskets` is a thin page that frames `BasketsView`. Baskets live on the phone, so the page never fetches them.

## Added (Week 30 Day 3, My orders): the Baskets | My orders tabs

**Related:** [BagTabs.js](../../../components/market/BagTabs.md), [my-orders/page.js](../my-orders/page.md)

**What changed (additive only):** the page imports `BagTabs` and draws `<BagTabs active="baskets" />` between the help line and the baskets list, so an order already started is one tap away. The `BasketsView` and every comment are untouched.

**If something goes wrong:** tabs missing means the import or the tag was removed; both tabs looking the same means the `active` prop is wrong.
