**FILE: apps/web/src/app/(market)/my-orders/page.js**

## RELATED FILES

- [apps/web/src/app/(market)/my-orders/page.js](../../../../../src/app/%28market%29/my-orders/page.js) (the code this guide explains)
- apps/web/docs/src/app/(market)/my-orders/page.md (its guide)
- [apps/web/src/components/market/MyOrdersView.js](../../../../../src/components/market/MyOrdersView.js) (the browser part: reads this phone's orders)
- [apps/web/src/components/market/BagTabs.js](../../../../../src/components/market/BagTabs.js) (Baskets | My orders)
- [apps/web/src/app/(market)/baskets/page.js](../../../../../src/app/%28market%29/baskets/page.js) (the neighbouring page)

## WHY THIS FILE EXISTS

A route at /my-orders. The shopper's orders live in the browser, so the page itself is a thin server shell: a title, the tabs,
and the client view. (/orders is the shop OWNER's page, so the shopper's one has its own name.)

## WHY IMPORTANT

It is where a shopper who left the payment screen finds a waiting or paid order again.

## DANGER

Do not index it (robots noindex): it is personal. Do not put order data in this server file: there is none, it is in the phone.

## WHAT IT SOLVES

"I paid and closed the page, where is my order?" -> here.

## SYSTEM DESIGN

Layer: route page (server component) -> client island MyOrdersView. Flow: Shopper phone -> /my-orders -> MyOrdersView -> hook.

## SYSTEM DESIGN PRINCIPLE

Thin server shell, client island for browser storage; separation of concerns.

## RULES

noindex; shows BagTabs with orders active.

## DECISIONS

Own route rather than a modal: a URL can be bookmarked and the back button works.

## WHERE USED

Linked from BagTabs and from the paid and waiting messages.

## TRADEOFFS

Gain: simple. Cost: needs the browser to know the orders (no accounts yet).

## HOW TO USE (worked example)

```js
Open /my-orders. Nothing to import.
```

## REUSE IN FUTURE PROJECTS

Any guest "my bookings" page: keep this shell, swap the island. Copy: this file and the island.

## WHEN SOMETHING GOES WRONG

Symptom: 404: folder name must be exactly my-orders inside (market). Symptom: empty list: storage is per browser.

## LINE BY LINE

### metadata
`{ title: 'My orders', robots: { index: false } }`: the browser tab name, and search engines are told to skip this personal page.

### MyOrdersPage()
A server component that draws the heading "Your bag", a one-line help, the tabs (`active="orders"`) and the client island `MyOrdersView`. No order data is read here because there is none on the server: the orders are in the phone. The folder name `my-orders` is the URL; `/orders` is the shop owner's page.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

A thin page at /my-orders: title, tabs, and the island that reads the phone.
