# SellerHero.js

**FILE: apps/web/src/components/market/SellerHero.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/market/SellerHero.js](../../../../src/components/market/SellerHero.js) : the code itself.
- [apps/web/docs/src/components/market/SellerHero.md](SellerHero.md) : .. the guide for this file
- [apps/web/src/lib/sellerHeroCopy.js](../../../../src/lib/sellerHeroCopy.js) : .. every word and link it shows
- [apps/web/src/app/(market)/page.js](../../../../src/app/%28market%29/page.js) : .. renders it at the top of the home page
- [apps/web/src/components/market/MarketHeader.js](../../../../src/components/market/MarketHeader.js) : .. the navbar right above it (unchanged)
- [apps/web/tests/sellerHero.test.mjs](../../../../tests/sellerHero.test.mjs) : .. checks the layout rules and that the price card is gone

## WHY THIS FILE EXISTS

The navy band at the top of the marketplace home page that invites owners to open a shop, now about 100px tall instead of 170px.

## WHY IMPORTANT

Owners who register and pay for plans are your business. This band is the first thing they see, so it must be catchy but must not push the shops down the screen.

## DANGER

If it grows again, shoppers have to scroll before they see a single shop. If the button stops being orange or the browse link moves away, fewer owners tap Start selling.

## WHAT IT SOLVES

Real life: an owner arrives from a friend's link, reads Sell more. Get paid by M-Pesa., sees Free registration until further notice. and taps the orange Start selling for free now button without scrolling.

## SYSTEM DESIGN PRINCIPLE

Thin presentational component, single source of truth for words, mobile-first responsive layout.

## SYSTEM DESIGN

Layer: component.
  Flow: Shopper or owner phone -> / -> [SellerHero] -> /sell (button) or /explore (link).
  It must never fetch private data or change anything.

## RULES

- Navy band, orange button, words from SELLER_HERO only.
  - Two orange phrases (headline end and the offer) keep the mixed colour.
  - or browse below sits under the button on a computer.
  - No price card (the plans live on /sell).
  - Server component, no state.

## WHY IT IS USED

Used by (market)/page.js.

## PRACTICAL EXAMPLE

<SellerHero />  once, at the top of apps/web/src/app/(market)/page.js

## DECISIONS

A server component (no client code) because nothing here reacts to the shopper. A separate component, not code inside page.js, so the page stays about layout of sections.

## WHERE USED

(market)/page.js.

## TRADEOFFS

Gain: small, fast, easy to test. Cost: the KES 300 price teaser is gone from the home page; owners find prices on /sell.

## HOW TO USE

Render <SellerHero /> in the page. To change a word edit sellerHeroCopy.js, to change spacing edit the classes here.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: a hero that invites salon owners to list their salon, same two-column layout.
  2. School fee tracker: a hero for schools with Start free and a browse link.
  Copy checklist: this file + sellerHeroCopy.js + the two tests. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: the button is not under the browse link on a computer. Cause: sm:flex-col was removed. Symptom: the band is tall again. Cause: padding classes were increased (the test blocks pt-5 and text-2xl). Symptom: words differ from the page. Cause: text typed here instead of in sellerHeroCopy.js.

## EXPLAINED PIECE BY PIECE

section is the navy band; the left div holds the words; the right div holds the orange button and the browse link.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { SELLER_HERO } from '../../lib/sellerHeroCopy';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function SellerHero() {
  // Take every word from the one shared file, so a change of wording never touches this layout.
  const { lead, accent, intro, offer, cta, browse } = SELLER_HERO;

  return (
    // Navy band. py-3 keeps it about 100px tall on a computer (it was about 170px).
    <section className="bg-brand-navy px-4 py-3 text-white">
      {/* flex-wrap lets the button block drop under the words on a narrow phone. */}
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        {/* LEFT: headline and one short sentence. The two orange spans keep the mixed colour of the old hero. */}
        <div className="min-w-[250px] flex-1 basis-72">
          <h1 className="font-display text-lg font-semibold">{lead} <span className="text-brand-orange">{accent}</span></h1>
          <p className="mt-1 text-[13px] text-slate-300">{intro} <span className="text-brand-orange">{offer}</span></p>
        </div>
        {/* RIGHT: the orange button, and the browse link under it. On a phone they sit side by side (flex-row), from sm up they stack (sm:flex-col). */}
        <div className="flex items-center gap-3 sm:flex-col sm:gap-1.5">
          <Link href={cta.href} className="whitespace-nowrap rounded-lg bg-brand-orange px-4 py-2 text-sm font-medium text-white hover:bg-brand-orange-dark">{cta.label}</Link>
          <Link href={browse.href} className="text-xs text-slate-300 underline">{browse.label}</Link>
        </div>
      </div>
    </section>
  );
}
```

SellerHero() The navy band at the top of the marketplace home page that invites owners to open a shop. It is a server component: no state, nothing to fetch, so it costs nothing to load. Layout (computer): words on the left, the orange button with "or browse below" under it on the right. Layout (phone): the words first, then the button and the link next to each other under them.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the button is not under the browse link on a computer. Cause: sm:flex-col was removed. Symptom: the band is tall again. Cause: padding classes were increased (the test blocks pt-5 and text-2xl). Symptom: words differ from the page. Cause: text typed here instead of in sellerHeroCopy.js.

## If you only read this part

- **Why This File Exists:**   The navy band at the top of the marketplace home page that invites owners to open a shop, now about 100px tall instead of 170px.
- **What It Solves:**   Real life: an owner arrives from a friend's link, reads Sell more. Get paid by M-Pesa., sees Free registration until further notice. and taps the orange Start selling for free now button without scrolling.
- **How To Use:**   Render <SellerHero /> in the page. To change a word edit sellerHeroCopy.js, to change spacing edit the classes here.
