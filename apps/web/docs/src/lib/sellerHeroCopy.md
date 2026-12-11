# sellerHeroCopy.js

**FILE: apps/web/src/lib/sellerHeroCopy.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/sellerHeroCopy.js](../../../src/lib/sellerHeroCopy.js) : the code itself.
- [apps/web/docs/src/lib/sellerHeroCopy.md](sellerHeroCopy.md) : .. the guide for this file
- [apps/web/src/components/market/SellerHero.js](../../../src/components/market/SellerHero.js) : .. draws these words
- [apps/web/src/app/(market)/page.js](../../../src/app/%28market%29/page.js) : .. the home page that shows the hero
- [apps/web/tests/sellerHeroCopy.test.mjs](../../../tests/sellerHeroCopy.test.mjs) : .. checks the words and links here
- [apps/web/tests/sellerHero.test.mjs](../../../tests/sellerHero.test.mjs) : .. checks the hero draws only these words

## WHY THIS FILE EXISTS

One frozen object that holds every word and link of the navy seller hero on the marketplace home page.

## WHY IMPORTANT

Registration is free today but commission and paid plans are coming. When that day comes you change one line here (offer) and the hero follows, instead of hunting through page code.

## DANGER

If the words were typed inside the page again, one copy could say Free registration while another still says No commission, and an owner could feel misled after they sign up. A wrong word here is shown to every visitor of the home page.

## WHAT IT SOLVES

Real life: you start charging for plans next month. You edit offer to say so, run npm test, and the hero is correct everywhere without touching its layout.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns (words apart from layout), immutability (Object.freeze).

## SYSTEM DESIGN

Layer: lib (pure data or rules).
  Flow: Home page -> SellerHero -> [sellerHeroCopy.js] (words only, nothing to fetch).
  It must never fetch private data or change anything.

## RULES

- Words and links only, no JSX, no fetching.
  - Never promise anything that is not true today (no commission claim, no price).
  - Frozen, so nothing can edit a word while the site runs.
  - Links stay inside the site (start with /).

## WHY IT IS USED

Used by SellerHero.js (and, later, the Become a seller page if you want the same offer line).

## PRACTICAL EXAMPLE

import { SELLER_HERO } from '../../lib/sellerHeroCopy';  then  <h1>{SELLER_HERO.lead}</h1>

## DECISIONS

A plain data file (single source of truth) instead of text inside the component, so wording changes never touch layout and layout changes never touch wording.

## WHERE USED

SellerHero.js (and, later, the Become a seller page if you want the same offer line).

## TRADEOFFS

Gain: one place to change the offer, easy to test. Cost: one more small file to open when you only want to fix a typo.

## HOW TO USE

Open the file, change the text inside the quotes, save, run npm test in apps/web. Example: to announce plans, change offer to Plans start in January.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy the file, rename it bookingHeroCopy.js, change lead and accent to your salon words.
  2. Farm produce marketplace: same file, swap M-Pesa for your payment words and /sell for your signup page.
  Copy checklist: this file + its two tests + the component. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: the hero still shows old words. Cause: the browser or the 1 minute page cache still holds the old page. Fix: reload after a minute. Symptom: npm test fails with 'commission'. Cause: a word about commission was added to the hero; the test stops you promising it before it is true.

## EXPLAINED PIECE BY PIECE

SELLER_HERO is one frozen object. cta and browse are inner objects with a label and an href, frozen too.
SELLER_HERO: every word and link of the navy seller hero at the top of the marketplace home page.
Object.freeze (here and on each inner object) means no other file can change a word by accident while the site runs.
  lead    = the first half of the headline, shown in white.
  accent  = the second half of the headline, shown in orange.
  intro   = the sentence under the headline, shown in light grey.
  offer   = the orange end of that sentence. THIS is the line to edit the day you add commission or start charging for plans.
  cta     = the orange button: its words and where it goes (the Become a seller page).
  browse  = the small link under the button for people who only want to shop (Explore products).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const SELLER_HERO = Object.freeze({
  lead: 'Sell more.',
  accent: 'Get paid by M-Pesa.',
  intro: 'Open your shop on Rahisisha Biashara and reach shoppers all over Kenya.',
  // Registration is free until further notice. We say only what is true today: no promise about commission, because commission on marketplace purchases is planned.
  offer: 'Free registration until further notice.',
  cta: Object.freeze({ label: 'Start selling for free now', href: '/sell' }),
  browse: Object.freeze({ label: 'or browse below', href: '/explore' }),
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the hero still shows old words. Cause: the browser or the 1 minute page cache still holds the old page. Fix: reload after a minute. Symptom: npm test fails with 'commission'. Cause: a word about commission was added to the hero; the test stops you promising it before it is true.

## If you only read this part

- **Why This File Exists:**   One frozen object that holds every word and link of the navy seller hero on the marketplace home page.
- **What It Solves:**   Real life: you start charging for plans next month. You edit offer to say so, run npm test, and the hero is correct everywhere without touching its layout.
- **How To Use:**   Open the file, change the text inside the quotes, save, run npm test in apps/web. Example: to announce plans, change offer to Plans start in January.
