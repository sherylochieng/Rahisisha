# shareMeta.js

**FILE: apps/web/src/lib/shareMeta.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/shareMeta.js](../../../src/lib/shareMeta.js) : the code itself.
- [apps/web/docs/src/lib/shareMeta.md](shareMeta.md) : .. the guide for this file
- [apps/web/src/lib/siteUrl.js](../../../src/lib/siteUrl.js) : .. gives the full address of the page and of the picture
- [apps/web/src/app/layout.js](../../../src/app/layout.js) : .. the site-wide default card
- [apps/web/src/app/(market)/page.js](../../../src/app/%28market%29/page.js) : .. home page card
- [apps/web/src/app/sell/page.js](../../../src/app/sell/page.js) : .. become-a-seller card
- [apps/web/src/app/contact/page.js](../../../src/app/contact/page.js) : .. contact card
- [apps/web/src/app/shop/[slug]/page.js](../../../src/app/shop/[slug]/page.js) : .. shop card (the shop's name)
- [apps/web/src/app/shop/[slug]/p/[id]/page.js](../../../src/app/shop/[slug]/p/[id]/page.js) : .. product card (the product photo)
- apps/web/public/share/rahisisha-share.png : .. the default 1200x630 picture (guide written alongside the delivery)
- [apps/web/tests/shareMeta.test.mjs](../../../tests/shareMeta.test.mjs) : .. tests the card rules
- [apps/web/tests/shareWiring.test.mjs](../../../tests/shareWiring.test.mjs) : .. checks every page uses this helper

## WHY THIS FILE EXISTS

One helper that builds the Open Graph and Twitter card data (the title, sentence, picture and address that WhatsApp, Facebook and X show when someone pastes a link).

## WHY IMPORTANT

A shop owner shares her shop link on WhatsApp. Without a card the link is a bare web address. With one, the customer sees the shop name, a sentence and a picture, and is far more likely to tap.

## DANGER

A wrong or missing card does not break the site, but every shared link looks plain or shows the wrong picture. A relative picture address is the worst: WhatsApp cannot load it and shows no picture at all. You would only notice by pasting a link into WhatsApp.

## WHAT IT SOLVES

Real life: Mama Njeri sends her shop link to a customer group. The card shows "Njeri Fashions", one sentence and the picture, not just a link.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, pure function, DRY, safe fallbacks.

## SYSTEM DESIGN

Layer: lib (pure data or rules).
  Flow: Shopper pastes link -> WhatsApp asks your page -> page.js generateMetadata -> [shareMeta] -> <meta property="og:..."> tags -> card.
  It must never fetch private data or change anything.

## RULES

- Always returns BOTH openGraph and twitter, because Next.js replaces a parent openGraph completely.
  - The picture address is always a full address (https://...).
  - Empty title or sentence falls back to the brand, never "undefined".
  - Sentences are cut at 200 characters.
  - It never returns the page title, so the browser tab is untouched.
  - Pure function: no fetching, no state.

## WHY IT IS USED

Used by layout.js, (market)/page.js, sell/page.js, contact/page.js, shop/[slug]/page.js and shop/[slug]/p/[id]/page.js.

## PRACTICAL EXAMPLE

...shareMeta({ title: 'Brio Hardware', description: 'Shop online with Brio Hardware. Pay with M-Pesa.', path: '/shop/brio' })

## DECISIONS

One helper (DRY) instead of copying the same object into five pages. A file-based opengraph-image was not used because it hides the address behind a changing hash and cannot be swapped by a simple file copy.

## WHERE USED

layout.js, (market)/page.js, sell/page.js, contact/page.js, shop/[slug]/page.js and shop/[slug]/p/[id]/page.js.

## TRADEOFFS

Gain: one place for the card rules and one image file you can replace. Cost: every new public page must remember to spread shareMeta (the wiring test catches a page that forgets).

## HOW TO USE

In a page file: import { shareMeta } from the lib; in export const metadata or generateMetadata return { title, description, ...shareMeta({ title, description, path }) }. For a product add image: the full photo address.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: shareMeta({ title: salon name, description: opening hours, path: /salon/slug }) so a shared booking link shows the salon.
  2. School fee tracker: one card for the parent portal login page with the school crest as the image.
  Copy checklist: file + siteUrl.js + one 1200x630 picture in public/ + its test; set NEXT_PUBLIC_SITE_URL. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: WhatsApp shows no picture. Cause: the picture address is not a full https address or the file is missing from public/share/. Symptom: old card still shows after a change. Cause: WhatsApp and Facebook cache cards; test with the Facebook Sharing Debugger or add ?v=2 to the link. Symptom: tab title changed. Cause: someone put title inside the returned object; this helper must not return a title.

## EXPLAINED PIECE BY PIECE

SHARE holds the fixed facts. clean and clip tidy the words. defaultShareImage makes the picture address full. shareMeta builds the two card objects.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { siteUrl } from './siteUrl.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const SHARE = Object.freeze({
  siteName: 'Rahisisha Biashara',
  locale: 'en_KE',
  type: 'website',
  twitterCard: 'summary_large_image',
  // (Week 31 Day 5) Seller-first: Rahisisha Biashara is business management for owners, and the marketplace is how their products get found. It keeps the "24 hours" hook. Nothing here promises AI or WhatsApp automation, which are not live yet.
  description: 'Business management for Kenyan SMEs. Your shop is open 24 hours, even when you\'re not. Manage orders, M-Pesa payments, stock and sales, and get discovered on our marketplace.',
  image: Object.freeze({
    path: '/share/rahisisha-share.png',
    width: 1200,
    height: 630,
    alt: 'Rahisisha Biashara. Business management for Kenyan SMEs. Your shop, open 24 hours.',
  }),
});
```

SHARE = the fixed facts every link preview shares. Frozen so no page can change them by accident.   siteName = the small brand line shown above or below the card.   locale = en_KE (English, Kenya).   description = the sentence used when a page does not have a better one.   image = the default picture (public/share/rahisisha-share.png, 1200x630 is the size WhatsApp, Facebook and X like best). Real life: you change the default sentence here once and every page without its own sentence follows.

```js
const MAX_DESCRIPTION = 200;
```

MAX_DESCRIPTION = the longest sentence we put on a card. Apps cut long text anyway, so we cut it cleanly first.

```js
function clean(text) {
  return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
}
```

clean(text) -> the text with spaces tidied, or '' when there is nothing real in it. Real life: a shop with no description gives undefined, and we fall back instead of showing the word "undefined".

```js
function clip(text) {
  return text.length <= MAX_DESCRIPTION ? text : text.slice(0, MAX_DESCRIPTION - 3).trimEnd() + '...';
}
```

clip(text) -> the text cut at MAX_DESCRIPTION characters, ending with "..." when it was cut.

```js
export function defaultShareImage(base) {
  const { path, width, height, alt } = SHARE.image;
  return { url: siteUrl(path, base), width, height, alt };
}
```

defaultShareImage(base) -> { url, width, height, alt } the default picture with a FULL address. The full address matters: WhatsApp and Facebook cannot read a short "/share/x.png" because they are not on your site.

```js
export function shareMeta({ title, description, path = '/', image = null, base } = {}) {
  const cardTitle = clean(title) || SHARE.siteName;
  const cardText = clip(clean(description) || SHARE.description);
  const picture = clean(image) ? { url: clean(image), alt: cardTitle } : defaultShareImage(base);
  return {
    openGraph: {
      type: SHARE.type,
      siteName: SHARE.siteName,
      locale: SHARE.locale,
      title: cardTitle,
      description: cardText,
      ...(path === null ? {} : { url: siteUrl(path, base) }),
      images: [picture],
    },
    twitter: {
      card: SHARE.twitterCard,
      title: cardTitle,
      description: cardText,
      images: [picture.url],
    },
  };
}
```

shareMeta({ title, description, path, image, base }) -> { openGraph, twitter }   title = the words on the card (a shop name, a product name). Empty falls back to the brand name.   description = one sentence under the title. Empty falls back to SHARE.description.   path = the page address on your site, e.g. '/sell' or '/shop/brio'. null means "do not state an address" (used for the site-wide default).   image = a FULL picture address (a product photo). Empty falls back to the default share picture.   base = only for tests: a different site address. It returns ONLY openGraph and twitter. Pages spread it next to their own title and description, so the browser tab title is never touched. Next.js replaces a parent's openGraph as a whole when a page sets its own, so every page must pass the full set, which this helper does.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: WhatsApp shows no picture. Cause: the picture address is not a full https address or the file is missing from public/share/. Symptom: old card still shows after a change. Cause: WhatsApp and Facebook cache cards; test with the Facebook Sharing Debugger or add ?v=2 to the link. Symptom: tab title changed. Cause: someone put title inside the returned object; this helper must not return a title.

## If you only read this part

- **Why This File Exists:**   One helper that builds the Open Graph and Twitter card data (the title, sentence, picture and address that WhatsApp, Facebook and X show when someone pastes a link).
- **What It Solves:**   Real life: Mama Njeri sends her shop link to a customer group. The card shows "Njeri Fashions", one sentence and the picture, not just a link.
- **How To Use:**   In a page file: import { shareMeta } from the lib; in export const metadata or generateMetadata return { title, description, ...shareMeta({ title, description, path }) }. For a product add image: the full photo address.


---

## UPDATE (Week 31 Day 5, shop poster)

New export `BUSINESS_LINE = 'Business management for Kenyan SMEs.'`. `SHARE.description` now starts with it (`BUSINESS_LINE + ' Your shop is open 24 hours, ...'`), so the final sentence is **exactly the same as before** (the existing tests still pass unchanged).

Why: the printed shop poster ([posterView.js](../../../src/lib/posterView.js)) has a join band that says the same first sentence. Keeping it in one constant means the website description, the link card and the poster can never drift apart. Change the constant once and all three follow.
