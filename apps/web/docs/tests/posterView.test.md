# posterView.test.mjs

**FILE: apps/web/tests/posterView.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [tests/posterView.test.mjs](../../tests/posterView.test.mjs) : the code itself.
- [apps/web/docs/tests/posterView.test.md](posterView.test.md) : the guide for this file
- [apps/web/src/lib/posterView.js](../../src/lib/posterView.js) : the file tested here
- [apps/web/src/lib/shareMeta.js](../../src/lib/shareMeta.js) : BUSINESS_LINE and SHARE read by test 17
- [apps/web/tests/posterWiring.test.mjs](../../tests/posterWiring.test.mjs) : checks the page and components use posterView.js
- [apps/web/tests/qrMatrix.test.mjs](../../tests/qrMatrix.test.mjs) : proves the QR half of the poster

---

## WHY THIS FILE EXISTS

Proves that the poster sizes really fit on A4, that the address choices are cleaned safely, that only the premium plan can hide the Rahisisha branding, that the printed words promise nothing that is not final, and that the print rules keep the navy band. Real life: you change a card size and this tells you in a second if it no longer fits the paper.

---

## WHY IMPORTANT

The poster is printed. A mistake costs paper, ink and the seller's trust, and unlike a website bug it cannot be fixed after it is on a wall.

---

## DANGER

If these tests fail and are ignored, sellers can print clipped codes, blank bands, or sentences that promise a price. A failing test 2 or 4 means the QR may be cut off by the printer.

---

## WHAT IT SOLVES

Real life: you add a fourth size (A5 flyer) and forget it is wider than half an A4 sheet. Test 2 fails before anyone prints it.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: test (plain node --test).

  Flow: node --test -> [posterView.test.mjs] -> imports src/lib/posterView.js, shareMeta.js.

  Layer: test (plain node --test, no browser, no network).
  It must never change files or call the API.
  It must never fetch private data or change anything.

---

## RULES

1. One reason per test, named as a sentence.

  2. Every test has a REAL LIFE comment saying who is hurt if it fails.

  3. Imports end in .js.

  4. The base address is a fake one so results do not depend on the machine.

---

## WHY IT IS USED

Used by Runs with the whole web suite: cd apps/web; npm test.

---

## PRACTICAL EXAMPLE

Test 11: for every size and band choice, posterHref builds an address and readPosterParams reads it back to the same choice. If someone changes how band is written in the address, one side breaks and the test names it.

---

## DECISIONS

Testing the table itself (fits A4, counts per sheet) rather than a browser print: a browser test is slow and cannot see a printer. The facts that decide print success are numbers, and numbers are testable.

---

## WHERE USED

Runs with the whole web suite: cd apps/web; npm test.

---

## TRADEOFFS

Gain: instant, no browser needed. Cost: it cannot see how a real printer behaves, so a real test print is still worth doing once on paper.

---

## HOW TO USE

cd apps/web; node --test tests/posterView.test.mjs
  To add a size, add its row in posterView.js; tests 1 to 8 will tell you what is missing.

---

## REUSE IN FUTURE PROJECTS

1. Salon booking poster: copy this file, rename the sizes and texts, keep tests 2, 3, 9, 10, 11.

  2. School fee tracker: same file for a 'Pay fees' card; keep the print-rule test 21.

  Copy checklist: copy the file and posterView.js, replace the shareMeta import with your own sentence constant, run node --test tests/posterView.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Test 2 fails: a size is bigger than A4. Lower cellMm, cols or rows for the size named in the message.
  Test 16 fails: a printed sentence contains a banned word. Reword it, or, if the promise is now true, update the test on purpose.
  Test 17 fails: someone changed BUSINESS_LINE or the join line. Decide which is right and keep them equal.
  Test 21 fails: PRINT_CSS lost a rule. Tests 12 to 14 failing: the plan rule or the parts a size prints changed; the branding may now be hideable by the wrong plan. Restore it; the band will print blank without it.

---

## EXPLAINED PIECE BY PIECE

Each test imports one function and checks one promise. Tests 1 to 8 check the table, 9 to 11 the address, 12 to 14 the plan rule and which Rahisisha parts print, 15 to 17 the words, 18 to 20 the small helpers, 21 the print rules.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  A4_MM, BRANDING_PLAN, DEFAULT_SIZE, DOWNLOAD_DPI, POSTER_SHEET_ID, POSTER_PAGE_HREF, POSTER_REF, POSTER_SIZES, POSTER_SIZE_LIST, PRINT_CSS,
  brandingOn, canHideBranding, displayLink, isPosterSize, joinUrl, pixelRatioFor, posterFileName, posterHref, posterParts, posterSize, posterTexts, readPosterParams, sheetMm, titlePt,
} from '../src/lib/posterView.js';
import { BUSINESS_LINE, SHARE } from '../src/lib/shareMeta.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const BASE = 'https://example.test';
```

BASE = a fake site address so the tests give the same answer on every machine, whatever NEXT_PUBLIC_SITE_URL is set to.

```js
const KNOWN_LINES = ['tagline', 'scan', 'link'];
```

WHAT THIS IS: the only words a size row may list in its "lines". A test below fails if a new word is added without the cell knowing it.

```js
test('1. the three sizes are poster, card and sticker, in that order', () => {
  assert.deepEqual(POSTER_SIZE_LIST.map((s) => s.key), ['poster', 'card', 'sticker']);
  assert.equal(DEFAULT_SIZE, 'poster');
});
```

REAL LIFE: if this fails, the three sizes are not the three the seller is offered, in the order the pills show. A seller could miss a size or see a size the page cannot draw.

```js
test('2. every size fits inside an A4 sheet', () => {
  for (const size of POSTER_SIZE_LIST) {
    const { w, h } = sheetMm(size.key);
    assert.ok(w <= A4_MM[0], `${size.key} is ${w} mm wide, A4 is ${A4_MM[0]}`);
    assert.ok(h <= A4_MM[1], `${size.key} is ${h} mm high, A4 is ${A4_MM[1]}`);
  }
});
```

REAL LIFE: if this fails, a size is bigger than an A4 sheet. The printer would cut off part of a QR code and customers could not scan it. This is the most important check in the file.

```js
test('3. one poster, four cards and six stickers fit on one sheet', () => {
  const copies = Object.fromEntries(POSTER_SIZE_LIST.map((s) => [s.key, s.cols * s.rows]));
  assert.deepEqual(copies, { poster: 1, card: 4, sticker: 6 });
});
```

REAL LIFE: if this fails, the seller is told "4 per sheet" but gets 3 or 5. They waste paper or cannot cover all their counters.

```js
test('4. the A4 poster is exactly one full A4 page', () => {
  assert.deepEqual(sheetMm('poster'), { w: 210, h: 297 });
});
```

REAL LIFE: if this fails, the A4 poster no longer fills the page, so the orange bar and navy band do not reach the paper edges.

```js
test('5. the shop code is narrower than its copy minus the side margins', () => {
  for (const size of POSTER_SIZE_LIST) {
    assert.ok(size.qrMm <= size.cellMm[0] - 12, `${size.key}: ${size.qrMm} mm code in a ${size.cellMm[0]} mm copy`);
  }
});
```

REAL LIFE: if this fails, a code is bigger than the space beside its 6 mm margins. The printed code touches the edge and some phones fail to scan it.

```js
test('6. every size only lists lines the cell can draw', () => {
  for (const size of POSTER_SIZE_LIST) {
    for (const line of size.lines) assert.ok(KNOWN_LINES.includes(line), `${size.key} lists unknown line ${line}`);
  }
});
```

REAL LIFE: if this fails, a size lists a line the cell does not know how to draw, so the line silently never prints.

```js
test('7. every size has a logo strip, and sizes with a band have band numbers while sizes without one have none', () => {
  for (const size of POSTER_SIZE_LIST) {
    assert.ok(size.strip === true && size.stripLogoPx > 0, `${size.key} has no logo strip numbers`);
    assert.equal(typeof size.poweredBy, 'boolean', `${size.key} does not say whether it prints Powered by`);
    if (size.band) {
      assert.ok(size.bandQrMm > 0 && size.logoPx > 0 && size.pt.band > 0, `${size.key} allows a band but has no band numbers`);
    } else {
      assert.ok(size.bandQrMm === 0 && size.logoPx === 0, `${size.key} has no band but has band numbers`);
    }
  }
});
```

REAL LIFE: if this fails, a size could print a band with no logo size or no join code size, or lose its top logo strip. A poster without its strip would break the rule that every poster carries the Rahisisha logo.

```js
test('8. the sizes table cannot be changed by other code', () => {
  assert.ok(Object.isFrozen(POSTER_SIZES));
  assert.ok(Object.isFrozen(POSTER_SIZES.card));
  assert.ok(Object.isFrozen(POSTER_SIZES.card.cellMm));
  assert.ok(Object.isFrozen(POSTER_SIZES.card.pt));
  assert.throws(() => { POSTER_SIZES.card.qrMm = 1; }, TypeError);
});
```

REAL LIFE: if this fails, some page could change a size by accident (for example one pill setting the card width) and every later print on the server would be wrong.

```js
test('9. only the three real size names are accepted', () => {
  assert.equal(isPosterSize('card'), true);
  for (const bad of ['constructor', 'toString', '__proto__', 'hasOwnProperty', '', 'A4', undefined, null, 5, ['card']]) {
    assert.equal(isPosterSize(bad), false, String(bad));
  }
  assert.equal(posterSize('nonsense'), POSTER_SIZES.poster);
});
```

REAL LIFE: if this fails, someone types ?size=constructor in the address bar and the page crashes (or draws nothing) instead of showing the A4 poster.

```js
test('10. the address choices are cleaned: wrong size gives the poster, brand=0 asks to hide the branding, a repeated word takes the first', () => {
  assert.deepEqual(readPosterParams(undefined), { size: 'poster', brand: true });
  assert.deepEqual(readPosterParams({}), { size: 'poster', brand: true });
  assert.deepEqual(readPosterParams({ size: 'card', brand: '0' }), { size: 'card', brand: false });
  assert.deepEqual(readPosterParams({ size: ['sticker', 'card'] }), { size: 'sticker', brand: true });
  assert.deepEqual(readPosterParams({ size: 'constructor', brand: 'yes' }), { size: 'poster', brand: true });
});
```

REAL LIFE: if this fails, an address with a wrong or repeated word breaks the page. Sellers share these addresses in WhatsApp, and they get mangled.

```js
test('11. posterHref and readPosterParams agree for every size and branding choice', () => {
  assert.equal(posterHref(), POSTER_PAGE_HREF);
  assert.equal(posterHref({ size: 'card', brand: false }), '/print/poster?size=card&brand=0');
  for (const size of POSTER_SIZE_LIST.map((s) => s.key)) {
    for (const brand of [true, false]) {
      const href = posterHref({ size, brand });
      const query = Object.fromEntries(new URL(href, 'https://x.test').searchParams);
      assert.deepEqual(readPosterParams(query), { size, brand });
    }
  }
});
```

REAL LIFE: if this fails, tapping a size pill goes to an address the page reads differently, so the pill and the page disagree.

```js
test('12. only the pro plan may hide the branding; any other or missing plan cannot', () => {
  assert.equal(BRANDING_PLAN, 'pro');
  assert.equal(canHideBranding('pro'), true);
  for (const plan of ['starter', 'growth', 'PRO', 'premium', '', undefined, null, 5]) {
    assert.equal(canHideBranding(plan), false, String(plan));
  }
});
```

REAL LIFE: if this fails, a starter shop can remove the Rahisisha logo from its posters, and the free marketing on every counter is lost. Only the premium plan may hide it.

```js
test('13. the branding prints for every plan that cannot hide it, whatever the address asks', () => {
  for (const plan of ['starter', 'growth', undefined, '']) {
    assert.equal(brandingOn(plan, false), true, `${plan} asked to hide it`);
    assert.equal(brandingOn(plan, true), true);
  }
  assert.equal(brandingOn('pro', true), true);
  assert.equal(brandingOn('pro', false), false);
  assert.equal(brandingOn('pro'), true);
});
```

REAL LIFE: if this fails, a starter shop edits the address to ?brand=0 and gets a poster with no Rahisisha branding. The address can ask, but the plan decides.

```js
test('14. each size prints the Rahisisha parts it has room for, and none when the branding is off', () => {
  assert.deepEqual(posterParts('poster', true), { strip: true, band: true, poweredBy: true });
  assert.deepEqual(posterParts('card', true), { strip: true, band: true, poweredBy: true });
  assert.deepEqual(posterParts('sticker', true), { strip: true, band: false, poweredBy: false });
  for (const size of POSTER_SIZE_LIST.map((s) => s.key)) {
    assert.deepEqual(posterParts(size, false), { strip: false, band: false, poweredBy: false }, size);
  }
  assert.deepEqual(posterParts('nonsense', true), posterParts('poster', true));
});
```

REAL LIFE: if this fails, a sticker could show a band too small to scan, a card could lose its logo strip, or a premium shop that hid the branding still gets a Powered by line.

```js
test('15. a missing shop name prints "Our shop", a real name is trimmed', () => {
  assert.equal(posterTexts(undefined).title, 'Our shop');
  assert.equal(posterTexts('   ').title, 'Our shop');
  assert.equal(posterTexts('  Mama Njeri Fashions ').title, 'Mama Njeri Fashions');
});
```

REAL LIFE: if this fails, a shop with no saved name prints the word "undefined" on 50 posters.

```js
test('16. the printed words promise nothing about price, commission, free plans or AI', () => {
  const words = Object.values(posterTexts('Brio')).join(' ');
  assert.doesNotMatch(words, /commission|KES|\bfree\b|\bAI\b|automat|discount|guarantee|cheap/i);
});
```

REAL LIFE: if this fails, a printed poster promises something that is not final (a price, no commission, free plans, AI). Printed paper cannot be corrected on 50 walls.

```js
test('17. the join line starts with the same sentence as the website description', () => {
  assert.ok(posterTexts('Brio').joinLine.startsWith(BUSINESS_LINE));
  assert.ok(SHARE.description.startsWith(BUSINESS_LINE));
  assert.equal(posterTexts('Brio').poweredBy, 'Powered by Rahisisha Biashara');
});
```

REAL LIFE: if this fails, the poster says one thing about Rahisisha Biashara and the website says another.

```js
test('18. the join address is the seller page with the poster tag, built from the site address', () => {
  assert.equal(joinUrl(BASE), 'https://example.test/sell?ref=poster');
  assert.equal(POSTER_REF, 'poster');
  assert.match(joinUrl(), /^https?:\/\/.+\/sell\?ref=poster$/);
});
```

REAL LIFE: if this fails, new sellers who scan the poster land on the wrong page, or you can no longer tell which signups came from posters.

```js
test('19. the printed link has no https:// and no trailing slash', () => {
  assert.equal(displayLink('https://mamanjeri.rahisishabiashara.com/'), 'mamanjeri.rahisishabiashara.com');
  assert.equal(displayLink('http://shop.localhost:3001'), 'shop.localhost:3001');
  assert.equal(displayLink(undefined), '');
});
```

REAL LIFE: if this fails, the printed link shows https:// and a slash, which looks messy and wastes space on a small card.

```js
test('20. the title shrinks in steps as the shop name gets longer', () => {
  assert.equal(titlePt('card', 'Brio'), 15);
  assert.equal(titlePt('card', 'Mama Njeri Fashions'), 12);
  assert.ok(titlePt('card', 'x'.repeat(35)) < titlePt('card', 'x'.repeat(25)));
  assert.equal(titlePt('card', 'x'.repeat(60)), 7.5);
  assert.equal(titlePt('poster', ''), 34);
});
```

REAL LIFE: if this fails, a long shop name overflows a 105 mm card and covers the code, or a short name prints too small.

```js
test('21. the print rules ask for A4 with no margin and for backgrounds to be kept', () => {
  assert.match(PRINT_CSS, /@page\s*{\s*size:\s*A4 portrait;\s*margin:\s*0;/);
  assert.match(PRINT_CSS, /-webkit-print-color-adjust:\s*exact/);
  assert.match(PRINT_CSS, /(?<!-webkit-)print-color-adjust:\s*exact/);
});

// REAL LIFE: if this fails, the download is drawn too coarse (blurry QR on paper) or too heavy (an old phone runs out of memory and nothing downloads).
test('22. the download sharpness is 300 dpi and turns into the right picture scale', () => {
  assert.equal(DOWNLOAD_DPI, 300);
  assert.equal(pixelRatioFor(300), 300 / 96);
  assert.equal(pixelRatioFor(96), 1);
  // A nonsense value must fall back to the safe default and never reach the browser as NaN, 0 or a huge number.
  for (const bad of [0, -5, NaN, undefined, 'abc', 5, 5000]) assert.equal(pixelRatioFor(bad), 300 / 96);
  // The A4 sheet at that scale is 2480 x 3508 pixels, the standard for 300 dpi A4.
  const px = (mm) => Math.round((mm / 25.4) * 300);
  assert.deepEqual([px(A4_MM[0]), px(A4_MM[1])], [2480, 3508]);
});

// REAL LIFE: if this fails, the saved file has a name like undefined.pdf or contains characters that some phones refuse, and the seller cannot find it.
test('23. the file name is the shop name in small letters, dashes and the size', () => {
  assert.equal(posterFileName('Mama Njeri Fashions', 'poster'), 'mama-njeri-fashions-poster-a4.pdf');
  assert.equal(posterFileName("Mama Njeri's Fashions", 'card'), 'mama-njeri-s-fashions-cards-a6.pdf');
  assert.equal(posterFileName('Brio', 'sticker'), 'brio-stickers.pdf');
  // Empty or odd names fall back instead of making '-.pdf'.
  assert.equal(posterFileName('', 'poster'), 'shop-poster-a4.pdf');
  assert.equal(posterFileName('!!!', 'poster'), 'shop-poster-a4.pdf');
  assert.equal(posterFileName(undefined, 'poster'), 'shop-poster-a4.pdf');
  // A very long name is cut so the file name stays short.
  assert.ok(posterFileName('x'.repeat(200), 'poster').length <= 40 + '-poster-a4.pdf'.length);
  // Only safe characters: letters, numbers, dashes and the .pdf ending.
  assert.match(posterFileName('Ünï/cödé <b>', 'card'), /^[a-z0-9-]+\.pdf$/);
  // An unknown size falls back to the default size name.
  assert.equal(posterFileName('Brio', 'nonsense'), 'brio-poster-a4.pdf');
});

// REAL LIFE: if this fails, the sheet and the Download button disagree on the id, and Download says 'We could not make your PDF' on every tap.
test('24. the sheet id is one shared constant', () => {
  assert.equal(POSTER_SHEET_ID, 'poster-sheet');
});
```

REAL LIFE: if this fails, the navy band prints blank (white text on white) or the printer adds margins and a second page.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Test 2 fails: a size is bigger than A4. Lower cellMm, cols or rows for the size named in the message.
  Test 16 fails: a printed sentence contains a banned word. Reword it, or, if the promise is now true, update the test on purpose.
  Test 17 fails: someone changed BUSINESS_LINE or the join line. Decide which is right and keep them equal.
  Test 21 fails: PRINT_CSS lost a rule. Tests 12 to 14 failing: the plan rule or the parts a size prints changed; the branding may now be hideable by the wrong plan. Restore it; the band will print blank without it.

---

## If you only read this part

- **Why This File Exists:**   Proves that the poster sizes really fit on A4, that the address choices are cleaned safely, that only the premium plan can hide the Rahisisha branding, that the printed words promise nothing that is not final, and that the print rules keep the navy band. Real life: you change a card size and this tells you in a second if it no longer fits the paper.
- **What It Solves:**   Real life: you add a fourth size (A5 flyer) and forget it is wider than half an A4 sheet. Test 2 fails before anyone prints it.
- **How To Use:**   cd apps/web; node --test tests/posterView.test.mjs   To add a size, add its row in posterView.js; tests 1 to 8 will tell you what is missing.
