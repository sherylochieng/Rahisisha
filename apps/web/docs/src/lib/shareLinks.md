# shareLinks.js: product and shop share links for WhatsApp

**FILE:** `apps/web/src/lib/shareLinks.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [shareLinks.md](shareLinks.md) (its guide) · [productHref.js](../../../src/lib/productHref.js) (writes the /shop/<slug>/p/<id> path; imported here) · [shopUrl.js](../../../src/lib/shopUrl.js) (buildShopUrl gives the shop address passed in) · [useCopyLink.js](../../../src/hooks/useCopyLink.js) (copies the same link to the clipboard) · [ShopLinkCard.js](../../../src/components/owner/ShopLinkCard.js) (dashboard card; will use this in 2b) · [shareLinks.test.mjs](../../../tests/shareLinks.test.mjs) (7 tests of this file) · [page.js](../../../src/app/shop/[slug]/p/[id]/page.js) (the public page the link opens)

## 1. WHY THIS FILE EXISTS
The owner wants to send a product to a customer on WhatsApp. This file writes the product's public address,
the sentence that goes with it, and the WhatsApp link, in one place.

## 2. WHY IMPORTANT
A wrong address sends the buyer to a page that does not exist; a badly encoded message cuts off at the first & or ?.
Every share button on the Products page and the dashboard card depends on these four functions.

## 3. DANGER
1. productShareUrl returns null when it cannot build a safe address: the page must switch the share buttons off,
   never send a half-built link.
2. whatsappHref must keep encodeURIComponent, or a product called "Tea & Coffee" is cut at the &.
3. Never build /shop/<slug>/p/<id> by hand: productHref (lib/productHref.js) is the one writer of that path.

## 4. WHAT IT SOLVES
Real life: Wanjiru taps "Share on WhatsApp" on the red blouse. WhatsApp opens with "Have a look at Red blouse from
Brio: https://brio.rahisishabiashara.com/shop/brio/p/<id>" ready to send to a customer.

## 5. SYSTEM DESIGN
Layer: lib (pure). Flow:
  page.js (shop address from buildShopUrl) -> ProductRow -> productShareUrl + productShareText -> whatsappHref -> <a href>
In: the shop address, shop word, product id, names. Out: strings or null. Must never: read the browser, copy to the
clipboard (that is the useCopyLink hook) or call the API. Scale: trivial. Bad input: null, not a crash.

## 6. SYSTEM DESIGN PRINCIPLE
Single source of truth for share text and addresses (DRY): the dashboard card and every product row will use the same
sentences. Pure functions: tested without a browser.

## 7. RULES
1. Pure functions only. 2. A missing piece gives null. 3. No double slash in the address.
4. The shop sentence stays exactly "Visit <shop> online: <url>" (it is what the dashboard always said).

## 8. WHY IT IS USED
ProductRow, ShopLinkBar and ShopLinkCard (step 2b) call it so the sentences and links are written once.

## 9. PRACTICAL EXAMPLE
productShareUrl({ shopUrl:'https://brio.rahisishabiashara.com', slug:'brio', productId:'abc' })
  -> 'https://brio.rahisishabiashara.com/shop/brio/p/abc'
whatsappHref('Tea & Coffee') -> 'https://wa.me/?text=Tea%20%26%20Coffee'

## 10. DECISIONS
- wa.me with no phone number: the owner picks the chat herself (works for groups and statuses).
- The product link goes to the public product page (/shop/<slug>/p/<id>) on the shop's own address, the same
  path the shop cards use.
- No price in the sentence: prices change, and the buyer sees the real one on the page.

## 11. WHERE USED
Products page rows and shop link bar (2b); dashboard ShopLinkCard (2b change). Tests: tests/shareLinks.test.mjs.

## 12. TRADEOFFS
+ One place for every share sentence. - The sentences are English only; a Swahili version would add a language
parameter here.

## 13. HOW TO USE
  import { productShareUrl, productShareText, whatsappHref } from '../lib/shareLinks.js';
  const url = productShareUrl({ shopUrl, slug: tenant.slug, productId: product.id });
  if (url) {
    const text = productShareText({ name: product.name, shopName: tenant.name, url });
    <a href={whatsappHref(text)} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
  }

## 14. REUSE IN FUTURE PROJECTS
(a) Salon app: "Share this service" on WhatsApp: swap productHref for your service page path. (b) School fee app:
share a fee link with a parent. Copy shareLinks.js and its test; change the path writer and the sentences.
Snippet: whatsappHref(`Book ${service.name}: ${url}`). Rahisisha-specific: the sentences and the shop address.
General: the wa.me link and the null-when-unsafe rule.

## 15. WHEN SOMETHING GOES WRONG
- The share buttons are greyed out: productShareUrl returned null (the shop address could not be built: check the
  shop word and ROOT_DOMAIN) or the product is hidden.
- WhatsApp opens with a cut message: encodeURIComponent was removed (test 7 fails).
- The buyer lands on a 404: the product is not active, or productHref changed without this file following.

## 16. LINE BY LINE
### productShareUrl
```js
export function productShareUrl({ shopUrl, slug, productId }) { ... }
```
Returns `null` unless `shopUrl`, `slug` and `productId` are all non-empty strings. It removes one trailing `/` from the shop address (no double slash) and appends `productHref(slug, productId)`, which encodes odd characters (so an id like `a b/c` becomes `a%20b%2Fc`). Real life: a safe link, or no link at all.

### shopShareText
`Visit ${shopName} online: ${url}`: the exact sentence the dashboard card used before, now written once.

### productShareText
`Have a look at ${name} from ${shopName}: ${url}`: what the owner would otherwise type by hand.

### whatsappHref
`https://wa.me/?text=` plus `encodeURIComponent(text)`. With no phone number WhatsApp lets the owner choose the chat. The encoding turns spaces, `&`, `?` and accents into safe characters, so the whole message arrives.

## 17. IF YOU ONLY READ THIS PART
`shareLinks.js` makes three things: the product's own address (or null when it cannot be made safely), the sentences that go with the shop and a product, and the WhatsApp link that opens WhatsApp with the message ready. If a share link is wrong, fix it here once and every button follows.
