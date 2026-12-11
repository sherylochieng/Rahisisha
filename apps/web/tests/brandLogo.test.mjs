// =============================================================================
// FILE: apps/web/tests/brandLogo.test.mjs   (Week 31 Day 5, the logo list matches the real files)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/brandLogo.test.md  .. the guide for this file
//   apps/web/src/lib/brandLogo.js  .. the list tested here
//   apps/web/public/brand/logo-lockup.png, logo-mark.png, logo-full.png  .. the real files whose sizes are read
//   apps/web/src/app/icon.png and apple-icon.png  .. the tab icons checked here
//   apps/web/tests/brandLogoWiring.test.mjs  .. checks the places that use the logo
//
// WHY THIS FILE EXISTS
//   Proves the logo list matches the real picture files and that sizeFor always gives a correctly shaped, safe answer.
//
// WHY IMPORTANT
//   The logo sits at the top of every page. A wrong size or a missing file is seen by every visitor at once.
//
// DANGER
//   If this fails, your logo may be stretched, broken or missing on the header, navbar, footer or sidebar, or the browser tab icon may be blank.
//
// WHAT IT SOLVES
//   Real life: you replace logo-lockup.png with a sharper Canva export of another size. The test fails until you update the size in the list, so nothing ships stretched.
//
// SYSTEM DESIGN
//   Layer: test (plain node --test).
//   Flow: node --test -> [brandLogo.test.mjs] -> imports src/lib/brandLogo.js and reads the PNG files.
//   It must never fetch private data or change anything.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the real files, one reason per test.
//
// RULES
//   - Real pixel sizes are read from the PNG files themselves.
//   - One reason per test with a REAL LIFE comment.
//   - No network.
//
// WHY IT IS USED
//   Used by Runs with the whole web suite.
//
// PRACTICAL EXAMPLE
//   node --test tests/brandLogo.test.mjs
//
// DECISIONS
//   Reading the real PNG header, so the test cannot agree with a wrong list by accident.
//
// WHERE USED
//   Runs with the whole web suite.
//
// TRADEOFFS
//   Gain: catches stretched logos early. Cost: replacing a logo file means updating its size in one place.
//
// HOW TO USE
//   cd apps/web; node --test tests/brandLogo.test.mjs
//
// REUSE IN FUTURE PROJECTS
//   1. Any app with a logo file: copy pngSize and the size test.
//   2. A site with several logos: add each to the list and loop.
//   Copy checklist: test + brandLogo.js + the PNGs. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// WHEN SOMETHING GOES WRONG
//   Read the test name, see who is affected, update the size in brandLogo.js or restore the file.
//
// EXPLAINED PIECE BY PIECE
//   here() finds files; pngSize() reads a PNG header; seven tests.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BRAND, VARIANTS, sizeFor } from '../src/lib/brandLogo.js';

// WHAT THIS IS: finds a file inside apps/web from the tests folder.
const here = (rel) => fileURLToPath(new URL('../' + rel, import.meta.url));

// WHAT THIS IS: reads the real pixel size of a PNG (width at byte 16, height at byte 20) so the test checks the list against the real file.
function pngSize(rel) {
  const bytes = readFileSync(here(rel));
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

// REAL LIFE: if a file is missing, the header shows a broken picture on every page.
test('1. every logo file in the list exists in public/brand', () => {
  for (const f of Object.values(BRAND.files)) {
    assert.ok(existsSync(here('public' + f.src)), f.src + ' is missing');
  }
});

// REAL LIFE: a wrong size in the list stretches or squashes your logo on every page.
test('2. the sizes in the list are the real pixel sizes of the files', () => {
  for (const f of Object.values(BRAND.files)) {
    assert.deepEqual(pngSize('public' + f.src), { width: f.width, height: f.height }, f.src);
  }
});

// REAL LIFE: the logo must keep its shape at any height; a header at 30px and a navbar at 38px must both look right.
test('3. sizeFor keeps the real shape of the picture', () => {
  const a = sizeFor('lockup', 30);
  assert.deepEqual(a, { src: '/brand/logo-lockup.png', width: 89, height: 30 });
  const b = sizeFor('lockup', 38);
  assert.equal(Math.round((b.width / b.height) * 100), Math.round((427 / 144) * 100));
});

// REAL LIFE: the tile on a navy area draws the bag file, not the lockup.
test('4. tile uses the bag (mark) file', () => {
  assert.equal(sizeFor('tile', 28).src, '/brand/logo-mark.png');
  assert.equal(sizeFor('mark', 28).src, '/brand/logo-mark.png');
});

// REAL LIFE: a typo like variant="lockpu" must still show a normal logo, not a broken image.
test('5. an unknown variant or a bad height falls back safely', () => {
  assert.equal(sizeFor('lockpu', 30).src, '/brand/logo-lockup.png');
  for (const bad of [0, -5, NaN, undefined, 'tall']) {
    assert.equal(sizeFor('lockup', bad).height, 32);
  }
});

// REAL LIFE: nobody can change the list by accident from a page file.
test('6. the list is frozen and names the three variants', () => {
  assert.ok(Object.isFrozen(BRAND) && Object.isFrozen(BRAND.files) && Object.isFrozen(VARIANTS));
  assert.deepEqual([...VARIANTS], ['lockup', 'mark', 'tile']);
});

// REAL LIFE: the browser tab icon must exist, or tabs show a blank page icon.
test('7. the tab icons exist and are real PNGs', () => {
  for (const [rel, size] of [['src/app/icon.png', 256], ['src/app/apple-icon.png', 180]]) {
    assert.ok(existsSync(here(rel)), rel + ' is missing');
    assert.deepEqual(pngSize(rel), { width: size, height: size }, rel);
  }
});
