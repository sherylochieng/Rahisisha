**FILE: apps/web/src/app/shop/[slug]/orders/page.js**

## RELATED FILES

- [apps/web/src/app/shop/[slug]/orders/page.js](../../../../../../src/app/shop/%5Bslug%5D/orders/page.js) the code
- [apps/web/src/components/shop/ShopBagView.js](../../../../../../src/components/shop/ShopBagView.js) what it draws
- [apps/web/src/components/shop/OrdersLink.js](../../../../../../src/components/shop/OrdersLink.js) the header icon that leads here

## WHY THIS FILE EXISTS

The page at /shop/<slug>/orders: the shop's header, then the baskets and orders tabs.

## WHY IMPORTANT / DANGER

Without CartProvider the basket tab is blank. Not indexed by search engines.

## SYSTEM DESIGN

Server page (fetches the public shop name) -> client ShopBagView.

## HOW TO USE (worked example)

```js
// opens at /shop/aminas-boutique/orders
```

## REUSE IN FUTURE PROJECTS

A "my account" page in any single-vendor site.

## LINE BY LINE

`getShop` reads the slug and fetches the public storefront. `generateMetadata` titles the tab and blocks indexing. The page wraps everything in `CartProvider`, draws the navy header with a back link, `ShopBagView` and `ShopFooter`.

## WHEN SOMETHING GOES WRONG

404 means the slug is wrong. A blank page: look at the browser console.

## IF YOU ONLY READ THIS PART

The shop's own orders page.
