**FILE: apps/web/src/components/shop/OrdersLink.js**

## RELATED FILES

- [apps/web/src/components/shop/OrdersLink.js](../../../../src/app/shop/%5Bslug%5D/page.js) the code itself
- [apps/web/src/app/shop/[slug]/page.js](../../../../src/app/shop/%5Bslug%5D/page.js) shop header uses it
- [apps/web/src/app/shop/[slug]/p/[id]/page.js](../../../../src/app/shop/%5Bslug%5D/p/%5Bid%5D/page.js) product header uses it
- [apps/web/src/components/shop/BasketLink.js](../../../../src/components/shop/BasketLink.js) the old header Basket pill, no longer drawn

## WHY THIS FILE EXISTS

The shop header now holds one thing: Orders (receipt icon with the word under it, linking to /my-orders). The basket moved to the bar at the bottom.

## WHY IMPORTANT / DANGER

Two basket buttons competed for the same space. If this link pointed at checkout again, shoppers wanting a receipt would land on a payment page.

## SYSTEM DESIGN

Component layer, no state, safe in a server page. Shopper -> header -> OrdersLink -> /my-orders. It never reads the basket. The icon is inline SVG because shop pages do not load the icon font (only the marketplace layout does).

## HOW TO USE (worked example)

```js
<OrdersLink />   // inside the header, on the right
```

## REUSE IN FUTURE PROJECTS

A school fee app: a "Receipts" link. A farm marketplace: "My deliveries". Change href, label and the SVG path. Copy only this file.

## LINE BY LINE

`<Link href="/my-orders">` goes to the shopper's own orders page. `aria-label="My orders"` names the link for screen readers. `min-h-[44px]` is the comfortable thumb size. The `<svg aria-hidden>` is a receipt drawn with two paths (outline, then lines of text); it is decoration because the word "Orders" under it says the same. `hover:bg-white/10` and `active:bg-white/20` give the pressed feel on the navy header.

## WHEN SOMETHING GOES WRONG

Icon missing: the SVG path was edited. Link 404s: the my-orders route moved. Tap target too small: keep `min-h-[44px]`.

## IF YOU ONLY READ THIS PART

One icon link, same on every shop header, going to /my-orders.

## CHANGED (single-shop flow)

It now takes `slug` and leads to `/shop/<slug>/orders` (this shop's own baskets and orders), not the marketplace page. Use `<OrdersLink slug={slug} />`.

## ADDED (shop header)

New prop `variant`. `"stack"` (default) is the icon above the word, as before. `"row"` puts the icon and the word side by side in a bordered button; the shop page uses it under the Share button.
