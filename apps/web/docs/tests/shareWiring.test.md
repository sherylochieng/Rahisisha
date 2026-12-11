# shareWiring.test.mjs

**FILE: apps/web/tests/shareWiring.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/shareWiring.test.mjs](../../tests/shareWiring.test.mjs) : the code itself.
- [apps/web/docs/tests/shareWiring.test.md](shareWiring.test.md) : .. the guide for this file

## WHY THIS FILE EXISTS

Proves each public page really uses the card helper with its own address, that the layout sets the site default, and that your old tab titles did not change.

## WHY IMPORTANT

The helper alone does nothing until each page uses it. A page can quietly forget it, and a text check is the cheapest way to notice.

## DANGER

If this fails, some shared links show a plain address instead of a card, or the card points at the wrong page. The site still works.

## WHAT IT SOLVES

Real life: you add a new public page next month and forget the card. Add it to the PAGES list and the test reminds you.

## SYSTEM DESIGN PRINCIPLE

Wiring test, single list of pages to maintain.

## SYSTEM DESIGN

Layer: test (plain node --test).
  Flow: node --test -> [shareWiring.test.mjs] -> reads the page files as text.
  It must never fetch private data or change anything.

## RULES

- Comment lines are ignored, so a word in a comment cannot fake a pass.
  - Tab titles must not change.
  - Owner and admin pages get no card.

## WHY IT IS USED

Used by Run with the whole web test suite.

## PRACTICAL EXAMPLE

node --test tests/shareWiring.test.mjs

## DECISIONS

A text-based wiring test (the same style as sellerHero.test.mjs), because the pages need Next.js to run and cannot be imported by plain node.

## WHERE USED

Run with the whole web test suite.

## TRADEOFFS

Gain: catches a forgotten page at once. Cost: it checks the wording of the code, so renaming a variable means updating the test.

## HOW TO USE

cd apps/web; node --test tests/shareWiring.test.mjs

## REUSE IN FUTURE PROJECTS

1. Any Next.js site: change PAGES to your own public pages.
  2. A blog: add the article page and its path.
  Copy checklist: file + shareMeta.js. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Read the test name, open the file it names in the message, add or restore the shareMeta line, run again.

## EXPLAINED PIECE BY PIECE

code() reads a file without comment lines; PAGES lists each page and its address; nine tests.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
function code(rel) {
  const text = readFileSync(fileURLToPath(new URL('../' + rel, import.meta.url)), 'utf8');
  return text.split(/\r?\n/).filter((l) => !l.trim().startsWith('//')).join('\n');
}
```

WHAT THIS IS: reads a file of the website as text and removes comment lines, so a rule found in a comment does not count as code.

```js
const PAGES = [
  ['src/app/(market)/page.js', "path: '/'"],
  ['src/app/sell/page.js', "path: '/sell'"],
  ['src/app/contact/page.js', "path: '/contact'"],
  ['src/app/shop/[slug]/page.js', 'path: shopHref(slug)'],
  ['src/app/shop/[slug]/p/[id]/page.js', 'path: productHref(slug, id)'],
];
```

WHAT THIS IS: the five public pages that must carry a link-preview card, and the address each should state.

```js
test('1. every public page imports and uses shareMeta', () => {
  for (const [file] of PAGES) {
    const c = code(file);
    assert.match(c, /import \{ shareMeta(, SHARE)? \} from '.*lib\/shareMeta'/, file + ' does not import shareMeta');
    assert.match(c, /\.\.\.shareMeta\(/, file + ' does not spread shareMeta');
  }
});

// REAL LIFE: each page must state ITS OWN address. If the shop page said "/", every shared shop would point at the home page.
test('2. every page states its own address', () => {
  for (const [file, path] of PAGES) {
    assert.ok(code(file).includes(path), file + ' should contain ' + path);
  }
});

// REAL LIFE: the site-wide default needs metadataBase (so short addresses become full) and the card with no page address.
test('3. layout sets metadataBase and the default card without an address', () => {
  const c = code('src/app/layout.js');
  assert.match(c, /metadataBase: new URL\(SITE_URL\)/);
  assert.match(c, /\.\.\.shareMeta\(\{ description: SITE_DESCRIPTION, path: null \}\)/);
});

// REAL LIFE: the old sentence ("Business management ... grow with AI") described the dashboard only and confused shoppers. It must be gone.
test('4. the old site description is gone from the layout', () => {
  assert.ok(!code('src/app/layout.js').includes('grow with AI'));
});

// REAL LIFE: a customer sharing a dress must still send the dress photo. The product page must give the cover photo to shareMeta, and must no longer build openGraph by hand (which would drop the title and address).
test('5. the product page passes its cover photo to shareMeta', () => {
  const c = code('src/app/shop/[slug]/p/[id]/page.js');
  assert.match(c, /image: cover \? photoUrl\(cover, 'card'\) : null/);
  assert.ok(!c.includes('openGraph: {'));
});

// REAL LIFE: the browser tab titles you already had must not change. Each page keeps its own title line.
test('6. the tab titles are unchanged', () => {
  assert.ok(code('src/app/(market)/page.js').includes("title: 'Shop from small businesses across Kenya'"));
  assert.ok(code('src/app/sell/page.js').includes("title: 'Rahisisha Biashara | Your business website, orders and profit in one place'"));
  assert.ok(code('src/app/contact/page.js').includes("title: 'Contact | Rahisisha Biashara'"));
  assert.ok(code('src/app/shop/[slug]/page.js').includes('title: page.shop.name'));
  assert.ok(code('src/app/shop/[slug]/p/[id]/page.js').includes('title: `${product.name} | ${shop.name}`'));
});

// REAL LIFE: the card picture lives in public/share. If someone deletes it, every card loses its picture.
test('7. the default picture file exists where shareMeta says it is', () => {
  const lib = code('src/lib/shareMeta.js');
  assert.ok(lib.includes("path: '/share/rahisisha-share.png'"));
  assert.ok(existsSync(fileURLToPath(new URL('../public/share/rahisisha-share.png', import.meta.url))));
});

// REAL LIFE: the pages that must NOT be shared (dashboard, admin) are not given a card by this batch.
test('8. no owner or admin page uses shareMeta', () => {
  for (const file of ['src/app/(authed)/dashboard/page.js', 'src/app/admin/login/page.js']) {
    assert.ok(!code(file).includes('shareMeta'), file + ' should not have a card');
  }
});

// REAL LIFE: the site sentence must live in ONE place (shareMeta.js). If the layout or the home page keep their own copy, Google, the home page and WhatsApp can say three different things again.
test('9. the layout and the home page use the one site sentence from shareMeta', () => {
  assert.match(code('src/app/layout.js'), /const SITE_DESCRIPTION = SHARE\.description;/);
  assert.match(code('src/app/(market)/page.js'), /description: SHARE\.description,/);
  assert.ok(!code('src/app/layout.js').includes('Business management for Kenyan SMEs'));
  assert.ok(!code('src/app/(market)/page.js').includes('Business management for Kenyan SMEs'));
});
```

REAL LIFE: a page that forgets shareMeta shows a plain link in WhatsApp. This test names the page that forgot.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name, open the file it names in the message, add or restore the shareMeta line, run again.

## If you only read this part

- **Why This File Exists:**   Proves each public page really uses the card helper with its own address, that the layout sets the site default, and that your old tab titles did not change.
- **What It Solves:**   Real life: you add a new public page next month and forget the card. Add it to the PAGES list and the test reminds you.
- **How To Use:**   cd apps/web; node --test tests/shareWiring.test.mjs
