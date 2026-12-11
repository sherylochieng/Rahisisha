# brandLogo.js

**FILE: apps/web/src/lib/brandLogo.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/brandLogo.js](../../../src/lib/brandLogo.js) : the code itself.
- [apps/web/docs/src/lib/brandLogo.md](brandLogo.md) : .. the guide for this file
- [apps/web/src/components/shared/BrandLogo.js](../../../src/components/shared/BrandLogo.js) : .. draws the logo from this list
- apps/web/public/brand/logo-lockup.png : logo-mark.png, logo-full.png  .. the pictures (guide: apps/web/docs/public/brand/logo.md) (guide written alongside the delivery)
- apps/web/src/app/icon.png : and apple-icon.png  .. the browser tab icon (same bag) (guide written alongside the delivery)
- [apps/web/tests/brandLogo.test.mjs](../../../tests/brandLogo.test.mjs) : .. tests the sizes against the real files
- [apps/web/tests/brandLogoWiring.test.mjs](../../../tests/brandLogoWiring.test.mjs) : .. checks every place uses the shared logo

## WHY THIS FILE EXISTS

One small list that holds your logo files and their real sizes, and one function that works out the right width for any height.

## WHY IMPORTANT

Before this, the brand was drawn four different ways (a text link, and three orange R circles). One list means one place to change when the logo file changes.

## DANGER

A wrong size here stretches or squashes your logo on every page at once, or makes the page jump while the logo loads. A wrong file name shows a broken picture in the header.

## WHAT IT SOLVES

Real life: you export a sharper logo from Canva and replace the file. You update one number here and the header, footer, sidebar and navbar all stay correct.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, pure function, safe fallback.

## SYSTEM DESIGN

Layer: lib (pure data or rules).
  Flow: Header / Navbar / Footer / Sidebar -> [BrandLogo component] -> brandLogo.js sizes -> /public/brand/*.png.
  It must never fetch private data or change anything.

## RULES

- The three file sizes are the REAL pixel sizes (a test checks them).
  - Width always follows the real shape (never stretched).
  - Unknown variant or bad height falls back to a normal lockup.
  - Frozen, so no page can change it by accident.
  - Pure functions: no fetching, no state.

## WHY IT IS USED

Used by BrandLogo.js (and tests).

## PRACTICAL EXAMPLE

sizeFor('lockup', 30)  // -> { src: '/brand/logo-lockup.png', width: 89, height: 30 }

## DECISIONS

One shared list (single source of truth) instead of typing file names and sizes in four components. The logo stays a picture file you own, because it is your exact artwork.

## WHERE USED

BrandLogo.js (and tests).

## TRADEOFFS

Gain: one change fixes everywhere. Cost: the logo is a picture, so it cannot be recoloured by CSS; that is why the tile exists for dark areas.

## HOW TO USE

import { sizeFor } from '../lib/brandLogo'; const { src, width, height } = sizeFor('lockup', 30);

## REUSE IN FUTURE PROJECTS

1. Salon app: swap the three file names for the salon logo and keep sizeFor.
  2. School fee tracker: same list, with the school crest as the mark.
  Copy checklist: file + BrandLogo.js + the PNG files; first test to run: node --test tests/brandLogo.test.mjs. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: logo looks stretched. Cause: width or height here does not match the real file (the test names it). Symptom: broken picture. Cause: file renamed or missing in public/brand.

## EXPLAINED PIECE BY PIECE

BRAND holds files and sizes; VARIANTS names the three uses; sizeFor works out the width.
BRAND = the one place that knows your logo files and their real sizes.
  name = the words used for alt text and labels.
  files = each picture in apps/web/public/brand: its web address (src) and its REAL pixel size (width and height), so the page can reserve the right space and nothing jumps while loading.
  lockup = the bag and the name together (no tagline, too small to read in a header). Use it on WHITE backgrounds.
  mark   = the bag only, transparent. Use it on white, or inside a tile on dark backgrounds.
  full   = the whole logo including "Join the market . Grow your business". Use it large (hero, posters).
Real life: you replace logo-lockup.png with a sharper export from Canva. If the new size differs, change width and height here, once, and every page follows.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const BRAND = Object.freeze({
  name: 'Rahisisha Biashara',
  files: Object.freeze({
    lockup: Object.freeze({ src: '/brand/logo-lockup.png', width: 427, height: 144 }),
    mark: Object.freeze({ src: '/brand/logo-mark.png', width: 135, height: 144 }),
    full: Object.freeze({ src: '/brand/logo-full.png', width: 883, height: 360 }),
  }),
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const VARIANTS = Object.freeze(['lockup', 'mark', 'tile']);
```

VARIANTS = the three ways a page can ask for the logo: 'lockup', 'mark' and 'tile'.   'tile' is the mark placed on a small white rounded square. It is for NAVY areas (footer, owner sidebar), where the navy bag and navy name would disappear.

```js
export function sizeFor(variant, height = 32) {
  const key = variant === 'tile' ? 'mark' : variant;
  const file = BRAND.files[key] || BRAND.files.lockup;
  const h = Number.isFinite(height) && height > 0 ? Math.round(height) : 32;
  return { src: file.src, width: Math.round((file.width * h) / file.height), height: h };
}
```

sizeFor(variant, height) -> { src, width, height } the picture to draw and the size to draw it at.   height = how tall you want the logo on screen, in pixels. The width follows the real picture's shape, so the logo is never stretched.   'tile' draws the mark file (the white square is added by the component).   An unknown variant or a bad height falls back to the lockup at 32 pixels, so a typo shows a normal logo, not a broken image. Real life: sizeFor('lockup', 30) -> width 89, height 30.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: logo looks stretched. Cause: width or height here does not match the real file (the test names it). Symptom: broken picture. Cause: file renamed or missing in public/brand.

## If you only read this part

- **Why This File Exists:**   One small list that holds your logo files and their real sizes, and one function that works out the right width for any height.
- **What It Solves:**   Real life: you export a sharper logo from Canva and replace the file. You update one number here and the header, footer, sidebar and navbar all stay correct.
- **How To Use:**   import { sizeFor } from '../lib/brandLogo'; const { src, width, height } = sizeFor('lockup', 30);
