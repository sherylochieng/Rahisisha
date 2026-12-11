# layout.js

**FILE: apps/web/src/app/layout.js**

RELATED FILES

- [src/app/layout.js](../../../src/app/layout.js) : the code itself.
- [src/lib/shareMeta.js](../../../src/lib/shareMeta.js) : builds the default link-preview card ([guide](../lib/shareMeta.md)).
- [src/lib/siteUrl.js](../../../src/lib/siteUrl.js) : the real site address ([guide](../lib/siteUrl.md)).
- [tests/shareWiring.test.mjs](../../../tests/shareWiring.test.mjs) : checks this file keeps metadataBase and the default card.
- [src/app/globals.css](../../../src/app/globals.css) : the styles this file loads.

## WHY THIS FILE EXISTS

The root layout wraps every page of the website. It loads the two fonts (Inter for body text, Plus Jakarta Sans for headings), sets the page language, and holds the site-wide metadata: the default title, the title template and, since Week 31 Day 5, the default description and link-preview card.

## WHY IMPORTANT

Every page passes through it. A mistake here affects the whole site at once: a broken font loads nowhere, a wrong metadataBase puts a wrong address in every card.

## DANGER

If `metadataBase` is missing, Next.js warns at build time and short picture addresses in cards break. If the description is outdated, Google and WhatsApp describe the whole site wrongly (the old sentence talked about managing customers and AI, which means nothing to a shopper).

## LINE BY LINE (the parts added in Week 31 Day 5)

```js
import { shareMeta } from '../lib/shareMeta';
import { SITE_URL } from '../lib/siteUrl';
```

shareMeta builds the card; SITE_URL is the real public address (https://rahisishabiashara.com, or NEXT_PUBLIC_SITE_URL when set).

```js
const SITE_DESCRIPTION = SHARE.description;
```

One sentence about the whole site, now read from `SHARE.description` in [shareMeta.js](../../../src/lib/shareMeta.js) so the search description, the home page and the card always say the same thing (one place to edit). The sentence is: "Business management for Kenyan SMEs. Your shop is open 24 hours, even when you're not. Manage orders, M-Pesa payments, stock and sales, and get discovered on our marketplace." It is seller-first on purpose: Rahisisha Biashara is business management for owners, and the marketplace is how their products get found. It promises no AI or WhatsApp automation, because those are not live yet. (History: the first version of this batch read "Shop from small businesses across Kenya...", which sounded like a shopping site, and the original read "...grow with AI".)

```js
metadataBase: new URL(SITE_URL),
```

Tells Next.js the address of the site, so it can turn any short address in the metadata into a full one. Link previews need full addresses.

```js
description: SITE_DESCRIPTION,
...shareMeta({ description: SITE_DESCRIPTION, path: null }),
```

The default card for every page that has no card of its own (login, signup, dashboard). `path: null` leaves the page address out, so a login page does not claim to be the home page.

Everything else in the file (fonts, title template, html and body tags) is unchanged.

## WHEN SOMETHING GOES WRONG

- Symptom: build warning "metadataBase property is not set". Cause: the metadataBase line was removed.
- Symptom: a page you did not touch shows an odd card. Cause: it inherits this default; give it its own shareMeta.
- Symptom: tab titles lost the "— Rahisisha Biashara" ending. Cause: the title template was edited; it must stay `'%s — Rahisisha Biashara'`.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy the three additions, change SITE_DESCRIPTION to the salon's one-line promise.
2. School fee tracker: same, with the school's name and crest as the default picture.
Copy checklist: layout.js additions, shareMeta.js, siteUrl.js, one 1200x630 picture in public/, env NEXT_PUBLIC_SITE_URL. First test to run: node --test tests/shareWiring.test.mjs.

## If you only read this part

The layout holds the site-wide defaults. Since Week 31 Day 5 it also sets the site address (metadataBase) and the default WhatsApp card. Change the one sentence in SITE_DESCRIPTION and it changes everywhere.
