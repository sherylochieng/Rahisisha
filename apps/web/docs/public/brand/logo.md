# Brand pictures: logo-lockup.png, logo-mark.png, logo-full.png, icon.png, apple-icon.png

**FILES: apps/web/public/brand/logo-lockup.png, logo-mark.png, logo-full.png and apps/web/src/app/icon.png, apple-icon.png**

RELATED FILES

- [src/lib/brandLogo.js](../../../src/lib/brandLogo.js) : the list of these files and their real sizes ([guide](../../src/lib/brandLogo.md)).
- [src/components/shared/BrandLogo.js](../../../src/components/shared/BrandLogo.js) : draws them ([guide](../../src/components/shared/BrandLogo.md)).
- [tests/brandLogo.test.mjs](../../../tests/brandLogo.test.mjs) : checks they exist and match the list.

## WHY THESE FILES EXIST

They are your own logo (the navy bag with the orange awning, the white R with the cart and the name), cleaned only: the stray text, the grey shadow and the orange swoosh were removed, nothing in the design was changed.

| File | What it is | Used where |
|---|---|---|
| `public/brand/logo-lockup.png` (427x144) | bag and name, no tagline, transparent | white headers: marketplace header, site navbar |
| `public/brand/logo-mark.png` (135x144) | the bag only, transparent | inside a white tile on navy areas |
| `public/brand/logo-full.png` (883x360) | the whole logo with "Join the market . Grow your business" | big uses later (hero, posters); not placed yet |
| `src/app/icon.png` (256x256) | the bag on a white rounded square | the browser tab icon (Next.js adds it automatically) |
| `src/app/apple-icon.png` (180x180) | the same, for the phone home screen | "Add to home screen" on iPhone |

## HOW TO REPLACE THEM (when you have a sharper export)

1. Export the logo from Canva as SVG or a large PNG with a transparent background. Keep the same three crops: with name (no tagline), bag only, and the full logo.
2. Save each over the file with the same name.
3. If the pixel size changed, update `width` and `height` of that file in `src/lib/brandLogo.js`. The test names the file whose size is wrong.
4. Run `npm test`.

## WHEN SOMETHING GOES WRONG

- Tab icon not updating: browsers cache icons hard. Close the tab, or open the site in a private window.
- Logo stretched: the size in `brandLogo.js` does not match the file (the test shows which).
- Logo invisible on a dark area: the lockup or mark was used on navy. Use the tile variant.
- The bottom of the bag looks cut flat: that is in the original picture. A Canva SVG or PDF export fixes it.

## REUSE IN FUTURE PROJECTS

Any project: three crops of the logo in `public/brand`, one list with real sizes, one component. Favicon and phone icon are just `icon.png` and `apple-icon.png` in the `app` folder.
