# brandLogoWiring.test.mjs

**FILE: apps/web/tests/brandLogoWiring.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/brandLogoWiring.test.mjs](../../tests/brandLogoWiring.test.mjs) : the code itself.
- [apps/web/docs/tests/brandLogoWiring.test.md](brandLogoWiring.test.md) : .. the guide for this file
- [apps/web/src/components/shared/BrandLogo.js](../../src/components/shared/BrandLogo.js) : .. the component the places must use
- [apps/web/src/lib/brandLogo.js](../../src/lib/brandLogo.js) : .. the file names and sizes
- [apps/web/src/components/market/MarketHeader.js](../../src/components/market/MarketHeader.js) : site/Navbar.js, site/Footer.js, owner/Sidebar.js  .. the four places checked
- [apps/web/tests/brandLogo.test.mjs](../../tests/brandLogo.test.mjs) : .. checks the list against the real files

## WHY THIS FILE EXISTS

Proves the header, navbar, footer and sidebar all draw your logo through the one BrandLogo component, with the right variant for their background.

## WHY IMPORTANT

The component does nothing until the places use it. A forgotten place would still show the old R circle.

## DANGER

If this fails, one page shows a different logo from the others, or the logo vanishes on a navy background.

## WHAT IT SOLVES

Real life: next month someone adds a new navy banner and draws the old R circle again. Add the file to the list and the test reminds you.

## SYSTEM DESIGN PRINCIPLE

Wiring test, one list of places to maintain.

## SYSTEM DESIGN

Layer: test (plain node --test).
  Flow: node --test -> [brandLogoWiring.test.mjs] -> reads the four component files as text.
  It must never fetch private data or change anything.

## RULES

- Comment lines are ignored.
  - White areas: lockup. Navy areas: tile.
  - The old R circle must be gone.

## WHY IT IS USED

Used by Runs with the whole web suite.

## PRACTICAL EXAMPLE

node --test tests/brandLogoWiring.test.mjs

## DECISIONS

A text-based wiring test like the others, because the components need React and cannot be run by plain node.

## WHERE USED

Runs with the whole web suite.

## TRADEOFFS

Gain: catches a place that forgot the shared logo. Cost: renaming a variable needs the test updated.

## HOW TO USE

cd apps/web; node --test tests/brandLogoWiring.test.mjs

## REUSE IN FUTURE PROJECTS

1. Any site: change the list of files.
  2. A blog: add the article header.
  Copy checklist: test + the four components. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Read the test name, open the file it names, restore the BrandLogo line, run again.

## EXPLAINED PIECE BY PIECE

code() reads a file without comments; eight tests.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
function code(rel) {
  const text = readFileSync(fileURLToPath(new URL('../' + rel, import.meta.url)), 'utf8');
  return text.split(/\r?\n/).filter((l) => !l.trim().startsWith('//')).join('\n');
}
```

WHAT THIS IS: reads a source file as text without its comment lines, so words in comments do not count as code.

```js
test('1. the four places import and use BrandLogo', () => {
  for (const file of ['src/components/market/MarketHeader.js', 'src/components/site/Navbar.js', 'src/components/site/Footer.js', 'src/components/owner/Sidebar.js']) {
    const c = code(file);
    assert.match(c, /import BrandLogo from '..\/shared\/BrandLogo'/, file);
    assert.match(c, /<BrandLogo /, file);
  }
});
```

REAL LIFE: the logo must be drawn by the one shared component. A place that forgets it shows the old look.

```js
test('2. white headers use lockup and navy areas use the tile', () => {
  assert.match(code('src/components/market/MarketHeader.js'), /variant="lockup"/);
  assert.match(code('src/components/site/Navbar.js'), /variant="lockup"/);
  assert.match(code('src/components/site/Footer.js'), /variant="tile"/);
  assert.match(code('src/components/owner/Sidebar.js'), /variant="tile"/);
});
```

REAL LIFE: white areas get the lockup, navy areas get the white tile. The wrong way round makes the logo vanish.

```js
test('3. the old orange R circle is gone', () => {
  for (const file of ['src/components/site/Navbar.js', 'src/components/site/Footer.js', 'src/components/owner/Sidebar.js']) {
    assert.ok(!/bg-brand-orange flex items-center justify-center">\s*<span className="text-white font-bold text-sm">R<\/span>/.test(code(file)), file);
  }
});
```

REAL LIFE: the old orange R circle must be gone from these four places, or two logos would show.

```js
test('4. tiles beside written names are decorative', () => {
  assert.match(code('src/components/site/Footer.js'), /<BrandLogo variant="tile" height=\{28\} decorative \/>/);
  assert.match(code('src/components/owner/Sidebar.js'), /<BrandLogo variant="tile" height=\{28\} decorative \/>/);
});
```

REAL LIFE: the written name stays beside the tile in the footer and sidebar, so the picture is marked decorative (a screen reader says the name once).

```js
test('5. the marketplace logo link keeps an accessible name and the home address', () => {
  assert.match(code('src/components/market/MarketHeader.js'), /<Link href="\/" aria-label="Rahisisha Biashara home"/);
});
```

REAL LIFE: the marketplace header link still needs a name for screen readers now that the text is a picture.

```js
test('6. only BrandLogo mentions the logo picture files', () => {
  for (const file of ['src/components/market/MarketHeader.js', 'src/components/site/Navbar.js', 'src/components/site/Footer.js', 'src/components/owner/Sidebar.js']) {
    assert.ok(!code(file).includes('/brand/logo'), file + ' should not name a logo file');
  }
  assert.ok(code('src/lib/brandLogo.js').includes('/brand/logo-lockup.png'));
});
```

REAL LIFE: the shared component is the only place that draws the picture files.

```js
test('7. BrandLogo keeps the real shape and never recolours', () => {
  const c = code('src/components/shared/BrandLogo.js');
  assert.match(c, /width: 'auto'/);
  assert.ok(!/filter|invert|brightness/.test(c));
});
```

REAL LIFE: BrandLogo must not recolour or stretch your logo.

```js
test('8. the tile is a white rounded square around the bag', () => {
  const c = code('src/components/shared/BrandLogo.js');
  assert.match(c, /if \(variant === 'tile'\) \{/);
  assert.match(c, /rounded-lg bg-white p-1/);
});
```

REAL LIFE: on a navy area the tile must really be a WHITE rounded square, or the navy bag disappears into the navy footer and sidebar.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name, open the file it names, restore the BrandLogo line, run again.

## If you only read this part

- **Why This File Exists:**   Proves the header, navbar, footer and sidebar all draw your logo through the one BrandLogo component, with the right variant for their background.
- **What It Solves:**   Real life: next month someone adds a new navy banner and draws the old R circle again. Add the file to the list and the test reminds you.
- **How To Use:**   cd apps/web; node --test tests/brandLogoWiring.test.mjs
