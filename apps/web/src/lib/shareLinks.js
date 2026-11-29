// =============================================================================
// FILE: apps/web/src/lib/shareLinks.js   (Week 30 Day 3, Products page, step 2a)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/shareLinks.md  (its guide)
//   apps/web/src/lib/productHref.js  (writes the /shop/<slug>/p/<id> path; imported here)
//   apps/web/src/lib/shopUrl.js  (buildShopUrl gives the shop address passed in)
//   apps/web/src/hooks/useCopyLink.js  (copies the same link to the clipboard)
//   apps/web/src/components/owner/ShopLinkCard.js  (dashboard card; will use this in 2b)
//   apps/web/tests/shareLinks.test.mjs  (7 tests of this file)
//   apps/web/src/app/shop/[slug]/p/[id]/page.js  (the public page the link opens)
//
// WHY THIS FILE EXISTS
//   The owner wants to send a product to a customer on WhatsApp. This file writes the product's public address,
//   the sentence that goes with it, and the WhatsApp link, in one place.
//
// WHY IMPORTANT
//   A wrong address sends the buyer to a page that does not exist; a badly encoded message cuts off at the first & or ?.
//   Every share button on the Products page and the dashboard card depends on these four functions.
//
// DANGER
//   1. productShareUrl returns null when it cannot build a safe address: the page must switch the share buttons off,
//      never send a half-built link.
//   2. whatsappHref must keep encodeURIComponent, or a product called "Tea & Coffee" is cut at the &.
//   3. Never build /shop/<slug>/p/<id> by hand: productHref (lib/productHref.js) is the one writer of that path.
//
// WHAT IT SOLVES
//   Real life: Wanjiru taps "Share on WhatsApp" on the red blouse. WhatsApp opens with "Have a look at Red blouse from
//   Brio: https://brio.rahisishabiashara.com/shop/brio/p/<id>" ready to send to a customer.
//
// SYSTEM DESIGN
//   Layer: lib (pure). Flow:
//     page.js (shop address from buildShopUrl) -> ProductRow -> productShareUrl + productShareText -> whatsappHref -> <a href>
//   In: the shop address, shop word, product id, names. Out: strings or null. Must never: read the browser, copy to the
//   clipboard (that is the useCopyLink hook) or call the API. Scale: trivial. Bad input: null, not a crash.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth for share text and addresses (DRY): the dashboard card and every product row will use the same
//   sentences. Pure functions: tested without a browser.
//
// RULES
//   1. Pure functions only. 2. A missing piece gives null. 3. No double slash in the address.
//   4. The shop sentence stays exactly "Visit <shop> online: <url>" (it is what the dashboard always said).
//
// WHY IT IS USED
//   ProductRow, ShopLinkBar and ShopLinkCard (step 2b) call it so the sentences and links are written once.
//
// PRACTICAL EXAMPLE
//   productShareUrl({ shopUrl:'https://brio.rahisishabiashara.com', slug:'brio', productId:'abc' })
//     -> 'https://brio.rahisishabiashara.com/shop/brio/p/abc'
//   whatsappHref('Tea & Coffee') -> 'https://wa.me/?text=Tea%20%26%20Coffee'
//
// DECISIONS
//   - wa.me with no phone number: the owner picks the chat herself (works for groups and statuses).
//   - The product link goes to the public product page (/shop/<slug>/p/<id>) on the shop's own address, the same
//     path the shop cards use.
//   - No price in the sentence: prices change, and the buyer sees the real one on the page.
//
// WHERE USED
//   Products page rows and shop link bar (2b); dashboard ShopLinkCard (2b change). Tests: tests/shareLinks.test.mjs.
//
// TRADEOFFS
//   + One place for every share sentence. - The sentences are English only; a Swahili version would add a language
//   parameter here.
//
// HOW TO USE
//     import { productShareUrl, productShareText, whatsappHref } from '../lib/shareLinks.js';
//     const url = productShareUrl({ shopUrl, slug: tenant.slug, productId: product.id });
//     if (url) {
//       const text = productShareText({ name: product.name, shopName: tenant.name, url });
//       <a href={whatsappHref(text)} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
//     }
//
// REUSE IN FUTURE PROJECTS
//   (a) Salon app: "Share this service" on WhatsApp: swap productHref for your service page path. (b) School fee app:
//   share a fee link with a parent. Copy shareLinks.js and its test; change the path writer and the sentences.
//   Snippet: whatsappHref(`Book ${service.name}: ${url}`). Rahisisha-specific: the sentences and the shop address.
//   General: the wa.me link and the null-when-unsafe rule.
//
// WHEN SOMETHING GOES WRONG
//   - The share buttons are greyed out: productShareUrl returned null (the shop address could not be built: check the
//     shop word and ROOT_DOMAIN) or the product is hidden.
//   - WhatsApp opens with a cut message: encodeURIComponent was removed (test 7 fails).
//   - The buyer lands on a 404: the product is not active, or productHref changed without this file following.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   productShareUrl = BUILDS THE PRODUCT'S OWN ADDRESS (or says "I cannot").
//   shopShareText   = THE SENTENCE for the shop link.
//   productShareText = THE SENTENCE for a product link.
//   whatsappHref    = THE WHATSAPP DOOR: a link that opens WhatsApp with the message typed.
// =============================================================================


import { productHref } from './productHref.js';

// productShareUrl({ shopUrl, slug, productId }): the address a buyer opens for ONE product.
//   shopUrl   = the shop's public address from buildShopUrl, e.g. https://brio.rahisishabiashara.com
//   slug      = the shop word, productId = the product's id
//   Returns the full address, or null when we cannot build it safely (no shop address yet).
// Real life: the product's own page, so a buyer lands on the blouse and not on the whole shop.
export function productShareUrl({ shopUrl, slug, productId }) {
  if (typeof shopUrl !== 'string' || shopUrl === '') return null;
  if (typeof slug !== 'string' || slug === '' || typeof productId !== 'string' || productId === '') return null;
  // No double slash: drop one trailing slash from the shop address if it has one.
  const base = shopUrl.endsWith('/') ? shopUrl.slice(0, -1) : shopUrl;
  return `${base}${productHref(slug, productId)}`;
}

// shopShareText(shopName, url): the words that go with the shop link.
// Same sentence the dashboard card has always used, now written once.
export function shopShareText(shopName, url) {
  return `Visit ${shopName} online: ${url}`;
}

// productShareText({ name, shopName, url }): the words that go with a product link.
// Real life: what the owner would otherwise type into WhatsApp by hand.
export function productShareText({ name, shopName, url }) {
  return `Have a look at ${name} from ${shopName}: ${url}`;
}

// whatsappHref(text): a link that opens WhatsApp with the message ready to send.
//   wa.me with no number lets the owner pick the chat. encodeURIComponent keeps spaces, accents,
//   & and ? from breaking the link.
export function whatsappHref(text) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
