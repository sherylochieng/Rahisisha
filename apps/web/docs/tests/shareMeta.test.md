# shareMeta.test.mjs

**FILE: apps/web/tests/shareMeta.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/shareMeta.test.mjs](../../tests/shareMeta.test.mjs) : the code itself.
- [apps/web/docs/tests/shareMeta.test.md](shareMeta.test.md) : .. the guide for this file

## WHY THIS FILE EXISTS

Proves that the card helper gives WhatsApp, Facebook and X a full, clean title, sentence, picture and address, with safe fallbacks.

## WHY IMPORTANT

Every shared link of every shop goes through this helper. One bad rule shows a broken or plain card to customers.

## DANGER

If this fails, shared links may show no picture, a wrong picture or a cut-off sentence. The site still works, so nobody reports it, you only notice by pasting a link into WhatsApp.

## WHAT IT SOLVES

Real life: an owner with no description still gets a neat card, and a product link shows the product photo.

## SYSTEM DESIGN PRINCIPLE

Test the real behaviour, one reason per test.

## SYSTEM DESIGN

Layer: test (plain node --test).
  Flow: node --test -> [shareMeta.test.mjs] -> imports src/lib/shareMeta.js and reads public/share/rahisisha-share.png.
  It must never fetch private data or change anything.

## RULES

- One reason per test, each with a REAL LIFE comment.
  - A fake base address so the result is the same on every machine.
  - No network.

## WHY IT IS USED

Used by Run with the whole web test suite (npm test in apps/web).

## PRACTICAL EXAMPLE

node --test tests/shareMeta.test.mjs

## DECISIONS

Plain node --test with real imports (no mocks), like the other web tests.

## WHERE USED

Run with the whole web test suite (npm test in apps/web).

## TRADEOFFS

Gain: fast and clear. Cost: it checks the data, it cannot show how WhatsApp draws the card; use the Facebook Sharing Debugger for that.

## HOW TO USE

cd apps/web; node --test tests/shareMeta.test.mjs

## REUSE IN FUTURE PROJECTS

1. Any app with link previews: copy the file and change the brand words in test 10.
  2. A second language version: add a test for the new locale.
  Copy checklist: file + shareMeta.js + the picture. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Read the test name as a sentence, find who is hurt (see the REAL LIFE comment above it), fix the helper or the picture file, run again.

## EXPLAINED PIECE BY PIECE

BASE fake address; here() finds files; fourteen tests, one rule each.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SHARE, defaultShareImage, shareMeta } from '../src/lib/shareMeta.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const BASE = 'https://example.test';
```

BASE = a fake site address so the tests give the same answer on every machine, whatever NEXT_PUBLIC_SITE_URL is set to.

```js
const here = (rel) => fileURLToPath(new URL('../' + rel, import.meta.url));
```

WHAT THIS IS: a helper that finds a file inside apps/web from the tests folder.

```js
test('1. shareMeta returns only openGraph and twitter (never a page title)', () => {
  const out = shareMeta({ title: 'Brio', path: '/shop/brio', base: BASE });
  assert.deepEqual(Object.keys(out).sort(), ['openGraph', 'twitter']);
});
```

REAL LIFE: if this fails, the card helper returns something other than the two objects pages expect, and a page spread would silently add wrong keys (for example a title that changes the browser tab).

```js
test('2. the page address is full and built with the site address', () => {
  const { openGraph } = shareMeta({ title: 'Brio', path: '/shop/brio', base: BASE });
  assert.equal(openGraph.url, 'https://example.test/shop/brio');
});
```

REAL LIFE: a shopper pastes the shop link in WhatsApp. WhatsApp needs the FULL address of the page; a short one gives a card pointing nowhere.

```js
test('3. the default picture is a full address with the 1200x630 size', () => {
  const img = defaultShareImage(BASE);
  assert.equal(img.url, 'https://example.test/share/rahisisha-share.png');
  assert.equal(img.width, 1200);
  assert.equal(img.height, 630);
  assert.ok(img.alt.length > 10);
});
```

REAL LIFE: the default picture must be a full https address, or WhatsApp shows a card without a picture.

```js
test('4. the picture file exists in public/share and is a real 1200x630 PNG', () => {
  const file = here('public/share/rahisisha-share.png');
  assert.ok(existsSync(file), 'public/share/rahisisha-share.png is missing');
  const bytes = readFileSync(file);
  // A PNG starts with these 8 bytes; width and height are the two numbers at byte 16 and 20.
  assert.equal(bytes.subarray(1, 4).toString('ascii'), 'PNG');
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 630);
});
```

REAL LIFE: the default picture file must really exist and really be 1200x630, otherwise every shared link shows a broken or stretched picture.

```js
test('5. a product photo replaces the default picture in both cards', () => {
  const photo = 'https://res.cloudinary.com/demo/image/upload/c_limit,w_600/dress.jpg';
  const out = shareMeta({ title: 'Dress | Njeri', image: photo, base: BASE });
  assert.equal(out.openGraph.images[0].url, photo);
  assert.deepEqual(out.twitter.images, [photo]);
});
```

REAL LIFE: a customer shares a dress. The card must show the dress photo, not the brand picture, on WhatsApp (Open Graph) and on X (Twitter).

```js
test('6. missing title or sentence falls back to the brand words', () => {
  const out = shareMeta({ base: BASE });
  assert.equal(out.openGraph.title, SHARE.siteName);
  assert.equal(out.openGraph.description, SHARE.description);
  assert.ok(!JSON.stringify(out).includes('undefined'));
  const blank = shareMeta({ title: '   ', description: 12, image: '  ', base: BASE });
  assert.equal(blank.openGraph.title, SHARE.siteName);
  assert.equal(blank.openGraph.images[0].url, defaultShareImage(BASE).url);
});
```

REAL LIFE: a shop owner has not written a description. The card must still read well, never show the word "undefined".

```js
test('7. a long sentence is cut at 200 characters and ends with three dots', () => {
  const out = shareMeta({ title: 'x', description: 'word '.repeat(100), base: BASE });
  assert.ok(out.openGraph.description.length <= 200);
  assert.ok(out.openGraph.description.endsWith('...'));
  assert.equal(out.twitter.description, out.openGraph.description);
});
```

REAL LIFE: an owner pastes a very long description. Apps cut it badly in the middle of a word, so we cut it cleanly first.

```js
test('8. path null leaves the address out', () => {
  const { openGraph } = shareMeta({ path: null, base: BASE });
  assert.ok(!('url' in openGraph));
});
```

REAL LIFE: the site-wide default card has no page address, because it is inherited by pages like login. It must not claim "this is the home page".

```js
test('9. extra spaces and line breaks are tidied', () => {
  const out = shareMeta({ title: '  Brio   Hardware ', description: 'Nuts\n and   bolts', base: BASE });
  assert.equal(out.openGraph.title, 'Brio Hardware');
  assert.equal(out.openGraph.description, 'Nuts and bolts');
});
```

REAL LIFE: a shop name pasted with extra spaces or a line break must not show a gap in the card.

```js
test('10. the fixed brand facts are on every card', () => {
  const { openGraph, twitter } = shareMeta({ title: 'x', base: BASE });
  assert.equal(openGraph.siteName, 'Rahisisha Biashara');
  assert.equal(openGraph.locale, 'en_KE');
  assert.equal(openGraph.type, 'website');
  assert.equal(twitter.card, 'summary_large_image');
});
```

REAL LIFE: the card carries the brand, the Kenyan locale and the large-image Twitter style, so the card looks the same on every app.

```js
test('11. SHARE and its image are frozen', () => {
  assert.ok(Object.isFrozen(SHARE));
  assert.ok(Object.isFrozen(SHARE.image));
});
```

REAL LIFE: nobody can change the shared facts by accident from a page file.

```js
test('12. the default sentence makes no commission or price promise', () => {
  assert.ok(!/commission|KES\s*300|300/i.test(SHARE.description));
  assert.ok(!/commission|KES\s*300/i.test(SHARE.image.alt));
});
```

REAL LIFE: you decided not to promise "no commission" or "from KES 300" in public words until billing is defined. The default card must keep that promise.

```js
test('13. the default sentence is seller-first with the 24 hours hook and the marketplace', () => {
  assert.match(SHARE.description, /^Business management for Kenyan SMEs\./);
  assert.match(SHARE.description, /24 hours/);
  assert.match(SHARE.description, /marketplace/);
  assert.match(SHARE.image.alt, /Business management/);
});
```

REAL LIFE: you decided the site sells business management to owners first and the marketplace second, with the "24 hours" hook. A later edit must not quietly turn it back into a shopping-site sentence.

```js
test('14. the default sentence promises no AI or WhatsApp automation yet', () => {
  assert.ok(!/\bAI\b|WhatsApp/i.test(SHARE.description));
  assert.ok(!/\bAI\b|WhatsApp/i.test(SHARE.image.alt));
});
```

REAL LIFE: AI and WhatsApp automation are planned but not live. A public sentence must not promise them before they exist.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, find who is hurt (see the REAL LIFE comment above it), fix the helper or the picture file, run again.

## If you only read this part

- **Why This File Exists:**   Proves that the card helper gives WhatsApp, Facebook and X a full, clean title, sentence, picture and address, with safe fallbacks.
- **What It Solves:**   Real life: an owner with no description still gets a neat card, and a product link shows the product photo.
- **How To Use:**   cd apps/web; node --test tests/shareMeta.test.mjs
