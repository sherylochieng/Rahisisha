// =============================================================================
// FILE: apps/web/tests/qrMatrix.test.mjs   (Week 31 Day 5, proves the QR drawing matches the real code)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/tests/qrMatrix.test.md  .. the guide for this file
//   apps/web/src/lib/qrMatrix.js  .. the file tested here
//   apps/web/src/components/shared/QrCode.js  .. draws what this file returns
//   apps/web/tests/posterView.test.mjs  .. proves the poster sizes and words
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Proves that the drawing we print is exactly the QR code for the shop link: every square, the blank border and the three corner markers. Real life: a wrong square means a code that does not scan, and nobody finds out until a customer tries.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   The QR code is the poster. Everything else is decoration around it.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If test 5 fails and is ignored, printed posters may not scan or may open a different address. The failure is invisible to the eye: a bad code still looks like a code.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: someone 'optimises' the run-joining loop. The code still looks right on screen but one square is off. Test 5 compares every square and fails.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: test (plain node --test).
//
//   Flow: node --test -> [qrMatrix.test.mjs] -> imports src/lib/qrMatrix.js and the qrcode package (to build the reference grid).
//
//   Layer: test. It must never change files or use the network.
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   1. The reference is the real qrcode grid, never a copy typed into the test.
//
//   2. One reason per test with a REAL LIFE comment.
//
//   3. No network.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by Runs with the whole web suite: cd apps/web; npm test.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   Test 5 turns our drawing instructions back into squares and compares each one with the real grid, so any change to how runs are joined is caught.
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Comparing squares versus snapshotting the string: squares survive harmless changes of formatting and still catch real mistakes. A phone-scan test would need a camera library, so the square comparison is the closest honest check here (a real phone scan is still done by hand once).
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   Runs with the whole web suite: cd apps/web; npm test.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: catches silent QR errors in milliseconds. Cost: it proves the code is correct, not that your printer prints it large enough; do one real test print.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   cd apps/web; node --test tests/qrMatrix.test.mjs. After npm install qrcode.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Restaurant menu code: copy this file next to qrMatrix.js, change LINK.
//
//   2. Event ticket code: keep tests 3, 5 and 7, change the text to a ticket id.
//
//   Copy checklist: copy the file and qrMatrix.js, npm install qrcode, run node --test tests/qrMatrix.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Test 5 fails: the drawing and the real grid differ. Look at the loops in qrMatrix.js that join runs.
//   Test 6 fails: QUIET was changed or the offset is wrong.
//   Test 7 fails: the path now contains characters other than M h v z numbers; do not put such output on a page.
//   Cannot find package 'qrcode': run npm install in apps/web.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   gridFromPath rebuilds the squares from the instructions. Each test compares that rebuilt grid, or a property of the output, with the real thing.
//
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import QRCode from 'qrcode';
import { MAX_CHARS, QUIET, qrPath } from '../src/lib/qrMatrix.js';

// WHAT THIS IS: a helper that reads the drawing instructions back into a grid of true and false, so a test can compare it with the real QR grid.
// "M3 3h7v1h-7z" means: start at column 3, row 3, go right 7 squares (one row of 7 dark squares).
function gridFromPath({ size, d }) {
  const grid = Array.from({ length: size }, () => Array(size).fill(false));
  for (const m of d.matchAll(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g)) {
    const [col, row, run] = [Number(m[1]), Number(m[2]), Number(m[3])];
    for (let i = 0; i < run; i += 1) grid[row][col + i] = true;
  }
  return grid;
}

// WHAT THIS IS: the shop link used in the tests below.
const LINK = 'https://mamanjeri.rahisishabiashara.com';

// REAL LIFE: if this fails, the poster shows an empty or crashing code area for a shop whose link is missing, instead of the calm message.
test('1. empty, blank or non-text input gives null', () => {
  for (const bad of ['', '   ', undefined, null]) assert.equal(qrPath(bad), null, String(bad));
});

// REAL LIFE: if this fails, a huge text could make a code with thousands of squares that no phone can scan.
test('2. text longer than the limit gives null, text at the limit still works', () => {
  assert.equal(qrPath('x'.repeat(MAX_CHARS + 1)), null);
  assert.ok(qrPath('x'.repeat(MAX_CHARS)));
});

// REAL LIFE: if this fails, two prints of the same poster have different codes, and a reprint could point somewhere else.
test('3. the same text always gives the same drawing', () => {
  assert.deepEqual(qrPath(LINK), qrPath(LINK));
});

// REAL LIFE: if this fails, a scratched or dirty poster stops scanning sooner than expected, or the code is not square and the SVG distorts.
test('4. the picture is square, with the blank border included', () => {
  const { size } = qrPath(LINK);
  const real = QRCode.create(LINK, { errorCorrectionLevel: 'M' }).modules.size;
  assert.equal(size, real + 2 * QUIET);
});

// REAL LIFE: if this fails, the code on the paper is NOT the code for the shop link. Customers would scan and land somewhere else. This is the most important test in the file.
test('5. the drawing matches the real QR grid square for square', () => {
  const qr = qrPath(LINK);
  const grid = gridFromPath(qr);
  const real = QRCode.create(LINK, { errorCorrectionLevel: 'M' }).modules;
  for (let row = 0; row < real.size; row += 1) {
    for (let col = 0; col < real.size; col += 1) {
      assert.equal(grid[row + QUIET][col + QUIET], Boolean(real.get(row, col)), `square ${row},${col}`);
    }
  }
});

// REAL LIFE: if this fails, the blank border was drawn on, and the scanner cannot find where the code starts.
test('6. the blank border stays empty', () => {
  const qr = qrPath(LINK);
  const grid = gridFromPath(qr);
  const n = qr.size;
  for (let i = 0; i < n; i += 1) {
    for (let k = 0; k < QUIET; k += 1) {
      assert.equal(grid[k][i] || grid[n - 1 - k][i] || grid[i][k] || grid[i][n - 1 - k], false);
    }
  }
});

// REAL LIFE: if this fails, the output could contain something other than drawing instructions, and drawing it on the page would be unsafe.
test('7. the output contains only drawing letters and numbers, no markup', () => {
  assert.match(qrPath(LINK).d, /^[Mhvz0-9 -]+$/);
  assert.doesNotMatch(qrPath('<script>alert(1)</script>').d, /[<>"']/);
});

// REAL LIFE: if this fails, the three big corner squares are missing and no phone will recognise the code at all.
test('8. the three corner markers are present', () => {
  const grid = gridFromPath(qrPath(LINK));
  const n = grid.length;
  for (const [r0, c0] of [[QUIET, QUIET], [QUIET, n - QUIET - 7], [n - QUIET - 7, QUIET]]) {
    for (let i = 0; i < 7; i += 1) {
      assert.equal(grid[r0][c0 + i], true);
      assert.equal(grid[r0 + 6][c0 + i], true);
      assert.equal(grid[r0 + i][c0], true);
      assert.equal(grid[r0 + i][c0 + 6], true);
    }
  }
});
