# BrandLogo.js

**FILE: apps/web/src/components/shared/BrandLogo.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/shared/BrandLogo.js](../../../../src/components/shared/BrandLogo.js) : the code itself.
- [apps/web/docs/src/components/shared/BrandLogo.md](BrandLogo.md) : .. the guide for this file
- [apps/web/src/lib/brandLogo.js](../../../../src/lib/brandLogo.js) : .. the file names and real sizes it draws from
- [apps/web/src/components/market/MarketHeader.js](../../../../src/components/market/MarketHeader.js) : .. marketplace header (lockup)
- [apps/web/src/components/site/Navbar.js](../../../../src/components/site/Navbar.js) : .. seller landing page navbar (lockup)
- [apps/web/src/components/site/Footer.js](../../../../src/components/site/Footer.js) : .. site footer (tile on navy)
- [apps/web/src/components/owner/Sidebar.js](../../../../src/components/owner/Sidebar.js) : .. owner dashboard sidebar (tile on navy)
- [apps/web/tests/brandLogoWiring.test.mjs](../../../../tests/brandLogoWiring.test.mjs) : .. checks these places use it

## WHY THIS FILE EXISTS

One component that draws your own logo in the right way for the background it sits on.

## WHY IMPORTANT

The logo used to be drawn four different ways. One component means the logo is the same everywhere and changes in one place.

## DANGER

If this draws the wrong variant on a navy background, the navy bag and navy name disappear and the header looks empty. If the size props are lost, the logo can stretch.

## WHAT IT SOLVES

Real life: a shopper opens the marketplace on a phone and sees your bag and name at the top, sharp and not stretched; the owner sees the bag on a white tile in the navy sidebar.

## SYSTEM DESIGN PRINCIPLE

DRY, thin presentational component, accessibility.

## SYSTEM DESIGN

Layer: component.
  Flow: MarketHeader / Navbar / Footer / Sidebar -> [BrandLogo] -> brandLogo.js (sizes) -> /public/brand/*.png.
  It must never fetch private data or change anything.

## RULES

- Only this file draws the logo.
  - White backgrounds use lockup or mark. Navy backgrounds use tile.
  - Width and height are written on the image so the page does not jump.
  - The name is written once for screen readers: empty alt when the name sits beside the logo.
  - It never changes your artwork: no recolouring.
  - Server component, no state.

## WHY IT IS USED

Used by MarketHeader, site Navbar, site Footer, owner Sidebar.

## PRACTICAL EXAMPLE

<BrandLogo variant="lockup" height={30} priority />

## DECISIONS

A component over four copies of markup (DRY). A tile instead of recolouring your logo, because you asked to keep your logo exactly as it is.

## WHERE USED

MarketHeader, site Navbar, site Footer, owner Sidebar.

## TRADEOFFS

Gain: one change fixes all pages. Cost: the logo is a picture, so on a dark background it needs the white tile.

## HOW TO USE

import BrandLogo from '../shared/BrandLogo'; then <BrandLogo variant="tile" height={26} decorative /> next to the written name.

## REUSE IN FUTURE PROJECTS

1. Salon app: same component, change the three files in public/brand and the sizes in brandLogo.js.
  2. School fee tracker: use the crest as mark; keep lockup for the header.
  Copy checklist: component + brandLogo.js + PNG files + both tests. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: logo invisible on a dark area. Cause: lockup or mark used on navy; use tile. Symptom: logo stretched. Cause: width or height forced by a class; only pass height. Symptom: screen reader says the name twice. Cause: decorative not set beside written text.

## EXPLAINED PIECE BY PIECE

Destructure the props, work out the size, build the image, and for tile wrap it in a white rounded square.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { BRAND, sizeFor } from '../../lib/brandLogo';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function BrandLogo({ variant = 'lockup', height = 32, decorative = false, priority = false, className = '' }) {
  // The picture to draw and its size, worked out from the real file shape.
  const { src, width, height: h } = sizeFor(variant, height);
  // alt = what a screen reader says. Empty when the name is already written beside the logo.
  const alt = decorative ? '' : BRAND.name;

  // A plain <img> (like ProductThumb): the logo is a small static file in /public/brand, there is nothing to optimise on the fly.
  // width and height are written on the tag so the browser reserves the space and the page does not jump.
  const image = (
    <img
      src={src}
      alt={alt}
      width={width}
      height={h}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={variant === 'tile' ? '' : className}
      style={{ height: h, width: 'auto' }}
    />
  );

  // 'tile' = the bag on a small white rounded square, so the navy bag stays visible on a navy background.
  // The square is a little taller than the bag (4px of space each side) and keeps the same corner shape as the rest of the site.
  if (variant === 'tile') {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-white p-1 ${className}`}>
        {image}
      </span>
    );
  }
  return image;
}
```

BrandLogo({ variant, height, decorative, priority, className }) Draws your Rahisisha Biashara logo. This is the ONLY place that draws it, so the header, navbar, footer and sidebar always match.   variant = 'lockup' (bag + name, for WHITE backgrounds), 'mark' (bag only, for white), or 'tile' (bag on a small white rounded square, for NAVY backgrounds).   height = how tall the logo is on screen, in pixels (default 32). The width follows the real picture, so it is never stretched.   decorative = true when the name is already written next to the logo (footer, sidebar). The picture then gets an empty alt, so a screen reader does not read the name twice.   priority = true for the logo at the very top of a page: it loads at once (not lazily) so the header does not pop in.   className = optional extra classes for placing it (for example a hover effect). It is a server component: no state, nothing to load, safe to use anywhere.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: logo invisible on a dark area. Cause: lockup or mark used on navy; use tile. Symptom: logo stretched. Cause: width or height forced by a class; only pass height. Symptom: screen reader says the name twice. Cause: decorative not set beside written text.

## If you only read this part

- **Why This File Exists:**   One component that draws your own logo in the right way for the background it sits on.
- **What It Solves:**   Real life: a shopper opens the marketplace on a phone and sees your bag and name at the top, sharp and not stretched; the owner sees the bag on a white tile in the navy sidebar.
- **How To Use:**   import BrandLogo from '../shared/BrandLogo'; then <BrandLogo variant="tile" height={26} decorative /> next to the written name.
