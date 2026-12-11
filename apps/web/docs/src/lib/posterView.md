# posterView.js

**FILE: apps/web/src/lib/posterView.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/lib/posterView.js](../../../src/lib/posterView.js) : the code itself.
- [apps/web/docs/src/lib/posterView.md](posterView.md) : the guide for this file
- [apps/web/src/lib/qrMatrix.js](../../../src/lib/qrMatrix.js) : turns the shop link into QR squares (the other half of the poster)
- [apps/web/src/components/owner/PosterCell.js](../../../src/components/owner/PosterCell.js) : draws ONE copy from this table and these words
- [apps/web/src/components/owner/PosterSheet.js](../../../src/components/owner/PosterSheet.js) : lays copies out on the A4 sheet using cols, rows and cellMm
- [apps/web/src/app/print/poster/page.js](../../../src/app/print/poster/page.js) : the print page: reads the choices, builds the pills, injects PRINT_CSS
- [apps/web/src/components/owner/ShopLinkCard.js](../../../src/components/owner/ShopLinkCard.js) : the "Print poster" button points at POSTER_PAGE_HREF
- [apps/web/src/lib/shareMeta.js](../../../src/lib/shareMeta.js) : BUSINESS_LINE, the sentence the join band shares with the website description
- [apps/web/src/lib/brandLogo.js](../../../src/lib/brandLogo.js) : BRAND.name for the "Powered by" line
- [apps/web/src/lib/siteUrl.js](../../../src/lib/siteUrl.js) : siteUrl() builds the join address
- [apps/web/tests/posterView.test.mjs](../../../tests/posterView.test.mjs) : tests every rule in this file
- [apps/web/tests/posterWiring.test.mjs](../../../tests/posterWiring.test.mjs) : checks the page, cell, sheet and card use this file and do not repeat its facts

---

## WHY THIS FILE EXISTS

Sellers print their shop link as a QR code poster for the counter. The poster comes in three sizes (A4 poster, A6 cards, stickers) and every size has its own measurements, its own small lines of text and its own rules about the navy "join Rahisisha" band. This file is the ONE place that holds all of those facts, plus the printed wording, the address of the print page and the printing rules.
  Real life: a salon owner opens the print page, taps "A6 cards" and prints. On the starter plan the Rahisisha logo, the join band and the Powered by line print on every poster, which is how each poster markets Rahisisha Biashara. Every number that decides how that sheet looks (card size, how many fit, how big the QR is) comes from this file.

---

## WHY IMPORTANT

Without one shared table, the component, the page, the pills and the tests would each keep their own copy of the sizes and drift apart: the preview would show 4 cards but the print would cut off the fourth. The wording lives here too, so the poster never contradicts the website.
  This file is also where the "no price or commission promises" rule is kept, because the poster is printed and stuck on walls: a wrong sentence cannot be taken back.

---

## DANGER

If the sizes here do not fit an A4 sheet, the printer cuts off a QR code and customers cannot scan it. If PRINT_CSS loses print-color-adjust, the navy band prints white with white text, so the "scan to join" part silently disappears. If a size name check is loose, a hand-edited address could crash the page. You would notice a clipped card or a blank band only after printing 50 copies, so tests guard each of these.

---

## WHAT IT SOLVES

One edit changes the poster everywhere. Real life: you decide cards should be 100 x 140 mm. You change one row here; the preview, the print layout and the "fits on A4" test all follow. You decide the tagline should say "Order any time". You change one string; the A4, the card and the preview all say it.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: lib (pure data or rules).

  Flow: Seller on /setup -> "Print poster" (ShopLinkCard) -> page.js (/print/poster) -> [posterView.js: readPosterParams, posterSize, posterTexts, PRINT_CSS] -> PosterSheet -> PosterCell -> the browser print window -> paper.

  Layer: lib. This file sits at the start of the flow: everything else asks it for facts.

  It takes in: the address choices (size, brand), the shop's plan, a shop name, a shop link. It gives out: cleaned choices, one size row, the words, small numbers (title size, sheet size), and addresses.
  It must never fetch data, read cookies, import React or change anything. It only decides and returns values.
  It must never fetch private data or change anything.

---

## RULES

1. POSTER_SIZES is frozen. No page can change a size by accident.

  2. Every size must fit inside A4 (210 x 297 mm). A test proves it.

  3. An unknown or tampered size name always becomes the default (the A4 poster).

  4. A size that has no band (the sticker) never shows the band. Only the premium plan (pro) may switch the Rahisisha branding off; every other plan, and a missing plan, always prints it, whatever the address says.

  5. The join QR address always carries ?ref=poster, built from POSTER_REF, never typed twice.

  6. The printed words promise nothing about price, commission, free plans or AI. A test searches for those words.

  7. The join line starts with BUSINESS_LINE so the website and the poster say the same thing.

  8. The print page address is written once, in POSTER_PAGE_HREF.

  9. The PDF sharpness (DOWNLOAD_DPI) and the PDF file name (posterFileName) are decided here too, so the download button never invents its own.

---

## WHY IT IS USED

Used by components/owner/PosterCell.js, components/owner/PosterSheet.js, app/print/poster/page.js, components/owner/ShopLinkCard.js and tests/posterView.test.mjs.

---

## PRACTICAL EXAMPLE

posterHref({ size: 'card', brand: false }) gives "/print/poster?size=card&brand=0".
  readPosterParams({ size: 'sticker' }) gives { size: 'sticker', brand: true }; posterParts('sticker', true) then says { strip: true, band: false, poweredBy: false } because a sticker has no room for the band.
  canHideBranding('pro') is true; canHideBranding('starter') and canHideBranding(undefined) are false, so a starter shop that types ?brand=0 still gets the branding.
  joinUrl() gives "https://rahisishabiashara.com/sell?ref=poster" (or your site address from NEXT_PUBLIC_SITE_URL).
  titlePt('card', 'Mama Njeri Fashions') gives 12 (15 pt x 0.8) because the name is 19 letters.

---

## DECISIONS

One table versus one file per size: one table, so adding a fourth size (A5 flyer) is one new row, not a new file.

  Real printing units: millimetres and points, because paper is measured in them, not pixels.
  A4 portrait for every size: stickers and cards are printed several per A4 sheet, so a seller needs no special paper and one print setting.
  A4 landscape cards were considered (as drawn in the first mockup) but four landscape A6 cards do not fit one A4 sheet, so the card is portrait A6 (105 x 148 mm), which fits 2 x 2 exactly.
  The join address uses the site address (siteUrl), not the shop host, because /sell lives on the main site.

---

## WHERE USED

components/owner/PosterCell.js, components/owner/PosterSheet.js, app/print/poster/page.js, components/owner/ShopLinkCard.js and tests/posterView.test.mjs.

---

## TRADEOFFS

Gain: one place to change sizes and words; fully testable without a browser. Cost: the numbers are in millimetres, so you must think in paper sizes, not screen pixels. Change when: you add a size that is not printed on A4 (then DEFAULT paper rules and PRINT_CSS need a per-size @page, and the fits-on-A4 test must change with it).

---

## HOW TO USE

1. Import what you need: import { posterSize, posterTexts, readPosterParams } from '../lib/posterView.js'.

  2. In a page, clean the address: const { size, brand } = readPosterParams(await searchParams); then decide with the plan: const branding = brandingOn(shop.plan, brand); const parts = posterParts(size, branding).

  3. Ask for the row: const cfg = posterSize(size); then use cfg.cellMm, cfg.qrMm, cfg.pt.

  4. Ask for the words: const texts = posterTexts(shop.name).

  5. Build links: posterHref({ size: 'card' }).

  Copyable example: const { w, h } = sheetMm('card'); // { w: 210, h: 296 }

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: print a 'Book a chair' QR poster. Copy this file, rename POSTER_SIZES rows to your sizes, change posterTexts to 'Scan to book', and keep the same fits-on-paper test.

  2. School fee tracker: print a 'Pay fees by M-Pesa' card for the school gate. Same table, a new join address and new words; the A4 sheet maths stays.

  Copy checklist: copy posterView.js and posterView.test.mjs, make sure brandLogo.js, shareMeta.js (BUSINESS_LINE) and siteUrl.js exist or replace those three imports, then run node --test tests/posterView.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: the print page shows the A4 poster even though you tapped Cards. Cause: the address has a wrong size word. Where to look: readPosterParams and isPosterSize. Fix: use posterHref so the word is always valid.

  Symptom: a test says a size does not fit A4. Cause: cols x width or rows x height is bigger than 210 x 297. Fix: lower the cellMm or the cols or rows of that row.

  Symptom: the navy band prints white. Cause: print-color-adjust was removed from PRINT_CSS or the user turned off background graphics. Fix: restore the rule and tell the seller to tick 'Background graphics' in the print window.

  Symptom: the join QR opens the wrong page. Cause: NEXT_PUBLIC_SITE_URL is wrong on the host. Fix: set it to the real site address.

---

## EXPLAINED PIECE BY PIECE

POSTER_SIZES is a table with one row per size, like a price list: the size name on the left, its measurements on the right. The helper functions answer questions about the table: is this a real size, how big is the sheet, what do the printed words say. PRINT_CSS is the two printing rules. Nothing here draws anything; the components do the drawing.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { BRAND } from './brandLogo.js';
import { BUSINESS_LINE } from './shareMeta.js';
import { siteUrl } from './siteUrl.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const POSTER_PAGE_HREF = '/print/poster';
```

POSTER_PAGE_HREF = the one address of the print page. The "Print poster" button, the size pills and the tests all read it from here. Real life: you decide to move the page to /setup/poster. You change this one string and every link follows.

```js
export const POSTER_REF = 'poster';
```

POSTER_REF = the small tag added to the "join Rahisisha" QR address (/sell?ref=poster). Real life: the seller page and your web host logs can later tell which new sellers came from a printed poster.

```js
export const POSTER_SHEET_ID = 'poster-sheet';
```

POSTER_SHEET_ID = the HTML id of the A4 sheet. The sheet draws itself with it and the Download button finds the sheet by it, so the two can never disagree.

```js
export const A4_MM = Object.freeze([210, 297]);
```

A4_MM = the real paper size in millimetres [width, height]. Every size below must fit inside it (a test checks this).

```js
export const DEFAULT_SIZE = 'poster';
```

DEFAULT_SIZE = what you get when the address has no size or a wrong one.

```js
export const POSTER_SIZES = Object.freeze({
  poster: Object.freeze({
    key: 'poster', label: 'A4 poster', note: '1 per sheet', file: 'poster-a4',
    cols: 1, rows: 1, cellMm: Object.freeze([210, 297]),
    barMm: 4, qrMm: 125, bandQrMm: 26, logoPx: 34, stripLogoPx: 40,
    pt: Object.freeze({ title: 34, body: 15, small: 10.5, band: 10.5 }),
    lines: Object.freeze(['tagline', 'scan', 'link']),
    strip: true, band: true, poweredBy: true, cutLines: false,
  }),
  card: Object.freeze({
    key: 'card', label: 'A6 cards', note: '4 per sheet', file: 'cards-a6',
    cols: 2, rows: 2, cellMm: Object.freeze([105, 148]),
    barMm: 2.5, qrMm: 60, bandQrMm: 15, logoPx: 20, stripLogoPx: 24,
    pt: Object.freeze({ title: 15, body: 8.5, small: 6.5, band: 6.5 }),
    lines: Object.freeze(['tagline', 'scan', 'link']),
    strip: true, band: true, poweredBy: true, cutLines: true,
  }),
  sticker: Object.freeze({
    key: 'sticker', label: 'Stickers', note: '6 per sheet', file: 'stickers',
    cols: 2, rows: 3, cellMm: Object.freeze([80, 80]),
    barMm: 2, qrMm: 50, bandQrMm: 0, logoPx: 0, stripLogoPx: 18,
    pt: Object.freeze({ title: 11, body: 7, small: 6, band: 0 }),
    lines: Object.freeze([]),
    strip: true, band: false, poweredBy: false, cutLines: true,
  }),
});
```

POSTER_SIZES = THE single table of the three sizes. Everything else (the component, the page, the pills, the tests) reads from here.   cols and rows   = how many copies fit on ONE A4 sheet (poster 1, card 2x2 = 4, sticker 2x3 = 6).   cellMm          = the width and height of one copy in millimetres.   barMm           = height of the thin orange bar along the top (0 = none).   qrMm            = the side of the big shop QR in millimetres. bandQrMm = the small "join" QR in the navy band.   logoPx          = height of the Rahisisha logo inside the band, in CSS pixels (0 = no band).   strip           = does this size carry the brand strip at the top (the Rahisisha logo with its name and .com)? stripLogoPx = its logo height in CSS pixels.   poweredBy       = does this size print the small "Powered by Rahisisha Biashara" line at the very bottom?   pt              = font sizes in points (print units): title, body, small and band text.   lines           = which small lines this size shows: tagline, scan, link. A sticker shows none, only QR and name.   band            = can this size carry the navy "Rahisisha Biashara, scan to join" band? (the sticker is too small).   file            = the middle word of the downloaded PDF's name, for example mama-njeri-fashions-poster-a4.pdf.   cutLines        = draw dashed cut guides around each copy (only when there is more than one copy on the sheet). Real life: a seller wants cards a little bigger. You change cellMm and qrMm of "card" here and the page, the preview and the print follow.

```js
export const POSTER_SIZE_LIST = Object.freeze(Object.values(POSTER_SIZES));
```

POSTER_SIZE_LIST = the same three sizes as an ordered list, for drawing the size pills in a fixed order.

```js
export function isPosterSize(key) {
  return typeof key === 'string' && Object.hasOwn(POSTER_SIZES, key);
}
```

isPosterSize(key) = true only for the three real size names. Object.hasOwn (not "key in table") so a made-up value such as "constructor" or "toString" from a hand-edited address is rejected. Real life: someone types ?size=constructor in the address bar. This returns false and the page quietly uses the A4 poster.

```js
export function posterSize(key) {
  return POSTER_SIZES[isPosterSize(key) ? key : DEFAULT_SIZE];
}
```

posterSize(key) = the config row for a size; anything unknown gives the default row, so callers never get undefined.

```js
export function sheetMm(key) {
  const cfg = posterSize(key);
  return { w: cfg.cols * cfg.cellMm[0], h: cfg.rows * cfg.cellMm[1] };
}
```

sheetMm(key) = how big the block of copies is on the sheet, in millimetres: columns x width and rows x height. Real life: the test uses it to prove that 4 cards (2 x 105 wide, 2 x 148 high) really fit on one A4 sheet.

```js
function pick(value) {
  return Array.isArray(value) ? value[0] : value;
}
```

pick(value) = a web address can carry the same word twice (?size=a&size=b), and Next.js then gives an array. We take the first.

```js
export function readPosterParams(searchParams) {
  const size = pick(searchParams?.size);
  return {
    size: isPosterSize(size) ? size : DEFAULT_SIZE,
    brand: pick(searchParams?.brand) !== '0',
  };
}
```

readPosterParams(searchParams) = the cleaned choices from the address: { size, brand }.   size = a real size name or the default.   brand = true unless the address says brand=0 (the seller asked to hide the Rahisisha branding).   This only reads what was ASKED for. Whether the seller is ALLOWED to hide it is decided by brandingOn() below, using the plan. Real life: /print/poster?size=card&brand=0 gives { size: 'card', brand: false }. A broken address gives { size: 'poster', brand: true }.

```js
export function posterHref({ size = DEFAULT_SIZE, brand = true } = {}) {
  const params = new URLSearchParams();
  if (isPosterSize(size) && size !== DEFAULT_SIZE) params.set('size', size);
  if (brand === false) params.set('brand', '0');
  const query = params.toString();
  return query ? `${POSTER_PAGE_HREF}?${query}` : POSTER_PAGE_HREF;
}
```

posterHref({ size, brand }) = the address of the print page for those choices. Default choices are left out so the address stays short. Real life: the size pills call this, so tapping "A6 cards" goes to /print/poster?size=card.

```js
export const BRANDING_PLAN = 'pro';
```

BRANDING_PLAN = the one plan that may switch the Rahisisha branding off its posters. The plan names come from the tenants table (starter, growth, pro). Real life: when you decide the premium plan is "growth" too, you change this one word (or make it a list) and the page, the pills and the tests follow.

```js
export function canHideBranding(plan) {
  return plan === BRANDING_PLAN;
}
```

canHideBranding(plan) = may a shop on this plan remove the Rahisisha logo, join band and "Powered by" line from its poster? Only the premium plan. Every other plan, and any missing or unknown plan, must keep the branding: it is how every printed poster markets Rahisisha Biashara. Real life: a starter shop whose plan is not loaded still gets the branding. We fail towards showing it.

```js
export function brandingOn(plan, wanted = true) {
  return !canHideBranding(plan) || wanted !== false;
}
```

brandingOn(plan, wanted) = does THIS print carry the Rahisisha branding?   Yes for every plan that cannot hide it, whatever the address says. A premium shop can switch it off with wanted = false. Real life: a starter shop edits the address to ?brand=0. brandingOn still returns true, so the branding prints anyway.

```js
export function posterParts(size, branding = true) {
  const cfg = posterSize(size);
  return {
    strip: branding && cfg.strip === true,
    band: branding && cfg.band === true,
    poweredBy: branding && cfg.poweredBy === true,
  };
}
```

posterParts(size, branding) = which Rahisisha parts this size prints: { strip, band, poweredBy }.   strip = the logo (with its name and .com) at the top.   band = the navy "scan to join" band.   poweredBy = the line at the very bottom.   When branding is off all three are false. When it is on, each is true only if the size has room for it (the sticker has no band). Real life: the A4 poster of a starter shop gets all three. A premium shop that hid the branding gets none, only its own name, code and link.

```js
export function joinUrl(base) {
  return siteUrl(`/sell?ref=${POSTER_REF}`, base);
}
```

joinUrl(base) = the address inside the small "join" QR: the seller page with the poster tag. base is only passed by tests, so they give the same answer on every machine; the real page uses the site address. Real life: a sister who owns a salon scans it at your counter and lands on /sell?ref=poster.

```js
export function displayLink(url) {
  return String(url ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}
```

displayLink(url) = the shop link as people read it on paper: no https:// and no trailing slash. Real life: https://mamanjeri.rahisishabiashara.com/ is printed as mamanjeri.rahisishabiashara.com.

```js
export function posterTexts(shopName) {
  const name = String(shopName ?? '').trim();
  return {
    title: name || 'Our shop',
    tagline: 'Our shop is open 24 hours',
    scan: 'Scan to see our products and order',
    joinLine: `${BUSINESS_LINE} Run your own business? Scan to join.`,
    poweredBy: `Powered by ${BRAND.name}`,
  };
}
```

posterTexts(shopName) = every word printed on the poster, in ONE place, so the poster, the preview and the tests agree.   joinLine starts with BUSINESS_LINE, the same sentence the website description uses, so the two never drift apart.   There is no promise about price, commission or AI here on purpose (those are not final or not live yet). Real life: a shop with no name saved still prints "Our shop" instead of the word "undefined".

```js
export function titlePt(size, name) {
  const base = posterSize(size).pt.title;
  const length = String(name ?? '').trim().length;
  const factor = length <= 18 ? 1 : length <= 28 ? 0.8 : length <= 40 ? 0.65 : 0.5;
  return Math.round(base * factor * 10) / 10;
}
```

titlePt(size, name) = the title font size in points, shrunk for long shop names so they stay on two lines.   up to 18 letters = full size, to 28 = 80%, to 40 = 65%, longer = 50%. Real life: "Mama Njeri Fashions and Beauty Supplies Limited" would break a 105 mm card at full size; this keeps it tidy.

```js
export const DOWNLOAD_DPI = 300;
```

DOWNLOAD_DPI = how sharp the downloaded PDF is, in dots per inch. 300 is normal print quality (an A4 page becomes 2480 x 3508 pixels). Real life: you find that 300 makes the file too big on slow phones. You change this one number to 200 and the download follows.

```js
export function pixelRatioFor(dpi = DOWNLOAD_DPI) {
  const n = Number(dpi);
  return Number.isFinite(n) && n >= 72 && n <= 600 ? n / 96 : DOWNLOAD_DPI / 96;
}
```

pixelRatioFor(dpi) = how many times bigger than the screen picture the download is drawn. A screen shows 96 dots per inch, so 300 dpi is 3.125 times. Real life: the sheet on screen is 794 pixels wide; at 3.125 the PDF picture is 2480 pixels wide, which fills an A4 page sharply.

```js
export function posterFileName(shopName, size) {
  const slug = String(shopName ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
  return `${slug || 'shop'}-${posterSize(size).file}.pdf`;
}
```

posterFileName(shopName, size) = the name of the downloaded file: the shop name in small letters with dashes, then the size word, then .pdf.   Anything that is not a letter or number becomes a dash (a file name must be safe on every phone and laptop). A missing name becomes "shop". Real life: "Mama Njeri's Fashions!" with cards gives "mama-njeri-s-fashions-cards-a6.pdf".

```js
export const PRINT_CSS = `@page { size: A4 portrait; margin: 0; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}`;
```

PRINT_CSS = the two printing rules the page injects.   @page = the paper is A4, portrait, with NO margin (the sheet itself is exactly 210 x 297 mm).   print-color-adjust: exact = keep the navy band and the orange bar. Without it many browsers print backgrounds as white,   and white text on a white band would be invisible. Real life: you press Print and the navy band comes out navy, not blank.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the print page shows the A4 poster even though you tapped Cards. Cause: the address has a wrong size word. Where to look: readPosterParams and isPosterSize. Fix: use posterHref so the word is always valid.

  Symptom: a test says a size does not fit A4. Cause: cols x width or rows x height is bigger than 210 x 297. Fix: lower the cellMm or the cols or rows of that row.

  Symptom: the navy band prints white. Cause: print-color-adjust was removed from PRINT_CSS or the user turned off background graphics. Fix: restore the rule and tell the seller to tick 'Background graphics' in the print window.

  Symptom: the join QR opens the wrong page. Cause: NEXT_PUBLIC_SITE_URL is wrong on the host. Fix: set it to the real site address.

---

## If you only read this part

- **Why This File Exists:**   Sellers print their shop link as a QR code poster for the counter. The poster comes in three sizes (A4 poster, A6 cards, stickers) and every size has its own measurements, its own small lines of text and its own rules about the navy "join Rahisisha" band. This file is the ONE place that holds all of those facts, plus the printed wording, the address of the print page and the printing rules.   Real life: a salon owner opens the print page, taps "A6 cards" and prints. On the starter plan the Rahisisha logo, the join band and the Powered by line print on every poster, which is how each poster m
- **What It Solves:**   One edit changes the poster everywhere. Real life: you decide cards should be 100 x 140 mm. You change one row here; the preview, the print layout and the "fits on A4" test all follow. You decide the tagline should say "Order any time". You change one string; the A4, the card and the preview all say it.
- **How To Use:**   1. Import what you need: import { posterSize, posterTexts, readPosterParams } from '../lib/posterView.js'.   2. In a page, clean the address: const { size, brand } = readPosterParams(await searchParams); then decide with the plan: const branding = brandingOn(shop.plan, brand); const parts = posterParts(size, branding).   3. Ask for the row: const cfg = posterSize(size); then use cfg.cellMm, cfg.qrMm, cfg.pt.   4. Ask for the words: const texts = posterTexts(shop.name).   5. Build links: posterHref({ size: 'card' }).   Copyable example: const { w, h } = sheetMm('card'); // { w: 210, h: 296 }
