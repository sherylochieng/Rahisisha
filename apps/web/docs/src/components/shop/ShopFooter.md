**FILE: apps/web/src/components/shop/ShopFooter.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopFooter.js](../../../../src/components/shop/ShopFooter.js) the code
- [apps/web/src/app/shop/[slug]/checkout/page.js](../../../../src/app/shop/%5Bslug%5D/checkout/page.js) uses it with clearBar="always"
- [apps/web/src/app/sell/page.js](../../../../src/app/sell/page.js) where "Open your own shop" leads

## WHY THIS FILE EXISTS

One footer for every shop page: "Powered by Rahisisha Biashara" and "Open your own shop", in readable dark text.

## WHY IMPORTANT / DANGER

The old footer was small light grey, and the product and checkout bars covered it. Without the bottom room it hides again.

## SYSTEM DESIGN

Component layer, no state. Page -> ShopFooter. "Report this shop" joins it later next to "Powered by".

## HOW TO USE (worked example)

```js
<ShopFooter clearBar="mobile" />   // product page
<ShopFooter clearBar="always" />   // checkout
<ShopFooter />                    // shop and orders pages
```

## REUSE IN FUTURE PROJECTS

Any white-label storefront: change the wording and the link.

## LINE BY LINE

`ROOM` maps the three choices to Tailwind bottom padding (pb-28 is about 7rem, the height of the bars). `clearBar` picks one, defaulting to normal room. The footer is a `<footer>` with two lines: Powered by, and a `Link` to `/sell`.

## WHEN SOMETHING GOES WRONG

Footer hidden behind a bar: use clearBar="always" (fixed bar on every screen) or "mobile" (bar on phones only).

## IF YOU ONLY READ THIS PART

One footer, readable, never behind a bar.
