// =============================================================================
// FILE: apps/web/tests/pdfFromJpeg.test.mjs   (Week 31 Day 5, proves the PDF wrapper writes a well-formed one-page PDF)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/tests/pdfFromJpeg.test.md  .. the guide for this file
//   apps/web/src/lib/pdfFromJpeg.js  .. the file tested here
//   apps/web/tests/posterWiring.test.mjs  .. checks the hook and button use it
//   apps/web/tests/posterView.test.mjs  .. proves the sharpness and file name the hook passes in
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Proves that the tiny PDF writer produces a file that PDF readers accept: the right start and end, an index whose offsets point at the real objects, the right page size, and the picture inside untouched.
//   Real life: you change the writer next year and a print shop starts rejecting your PDFs; test 5 fails the same day.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   The PDF is the product the seller sends to a print shop. A malformed file cannot be fixed after it is sent, and your own phone may open it anyway, which hides the fault.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If these tests are ignored, a change can make the PDF open on your laptop but fail at a print shop, which you would only learn from an angry seller.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: a bug where every index offset is one byte too high. A forgiving viewer repairs it silently; test 5 does not.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: test (plain node --test).
//
//   Flow: jpegToPdf -> bytes -> [this test reads the bytes as text and checks them].
//   It uses no browser and no network, so it runs anywhere in a second.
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
//   1. Test with a hand-made JPEG header, never a stored image file.
//
//   2. Check the index byte by byte.
//
//   3. Test the refusals as well as the success.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by npm test in apps/web.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   node --test tests/pdfFromJpeg.test.mjs
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   A hand-made header versus a real photo in the repo: the header is a few bytes and cannot go stale, a photo adds weight. The real-browser check happens once per change by hand: open the PDF.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   npm test in apps/web.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: fast and exact. Cost: it does not decode the picture. Change when: you add image compression of your own.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   1. Run: node --test tests/pdfFromJpeg.test.mjs
//   2. If one fails, read its name as a sentence and open the guide.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Any project that creates PDFs from pictures: copy this test with pdfFromJpeg.js.
//
//   2. A receipts app: change the page size in test 6 to the roll width.
//
//   Copy checklist: copy pdfFromJpeg.js and this file, first test: node --test tests/pdfFromJpeg.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Test 4 fails: the start, end, page size or picture words changed.
//   Test 5 fails: an offset or an entry length is wrong; look at where text is written between objects.
//   Test 3 fails: the writer accepts something that is not a JPEG.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   fakeJpeg builds a header. asText shows bytes as text. Each test checks one promise.
//
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jpegToPdf, readJpegSize } from '../src/lib/pdfFromJpeg.js';

// WHAT THIS IS: builds the smallest believable JPEG header: start marker, a start-of-frame segment holding the size, then an end marker.
//   It is not a picture you can look at; it only has the parts our code reads. Real browsers give real JPEGs, tested separately in a real browser.
function fakeJpeg(width, height, components = 3, extraBefore = []) {
  const sof = [0xff, 0xc0, 0x00, 8 + components * 3, 8, height >> 8, height & 255, width >> 8, width & 255, components];
  for (let i = 0; i < components; i += 1) sof.push(i + 1, 0x11, 0);
  return Uint8Array.from([0xff, 0xd8, ...extraBefore, ...sof, 0xff, 0xd9]);
}

// WHAT THIS IS: the PDF bytes as text, one byte per character, so we can search the file for the words a PDF reader looks for.
const asText = (bytes) => Array.from(bytes, (b) => String.fromCharCode(b)).join('');

// REAL LIFE: if this fails, the PDF says a different size from the picture inside it, and the poster prints stretched or cut.
test('1. the picture size is read from the JPEG header', () => {
  assert.deepEqual(readJpegSize(fakeJpeg(2480, 3508)), { width: 2480, height: 3508, components: 3 });
  assert.deepEqual(readJpegSize(fakeJpeg(10, 20, 1)), { width: 10, height: 20, components: 1 });
});

// REAL LIFE: if this fails, a JPEG that carries extra information (camera data, colour profile) before its size makes the download fail on some phones.
test('2. segments before the size are skipped, and the other C-markers are not mistaken for it', () => {
  // An APP0 segment (FF E0, length 6) sits before the frame, like the one real browsers write.
  const withApp0 = fakeJpeg(300, 400, 3, [0xff, 0xe0, 0x00, 0x06, 1, 2, 3, 4]);
  assert.deepEqual(readJpegSize(withApp0), { width: 300, height: 400, components: 3 });
  // C4 is a table (Huffman), not a frame. A decoy before the real frame must be skipped.
  const decoy = fakeJpeg(300, 400, 3, [0xff, 0xc4, 0x00, 0x06, 9, 9, 9, 9]);
  assert.deepEqual(readJpegSize(decoy), { width: 300, height: 400, components: 3 });
});

// REAL LIFE: if this fails, a PNG or an empty download gets wrapped in a PDF that no reader can open, instead of a clear error the seller can act on.
test('3. anything that is not a JPEG is refused with a clear sentence', () => {
  assert.equal(readJpegSize(Uint8Array.from([0x89, 0x50, 0x4e, 0x47])), null);
  assert.equal(readJpegSize(new Uint8Array(0)), null);
  assert.equal(readJpegSize(null), null);
  assert.throws(() => jpegToPdf(Uint8Array.from([1, 2, 3, 4, 5])), /not a JPEG/);
  assert.throws(() => jpegToPdf(fakeJpeg(10, 10, 4)), /colour layout/);
});

// REAL LIFE: if this fails, the file does not start or end the way a PDF must, and phones say 'cannot open file'.
test('4. the file has the PDF start and end, one A4 page, and the picture as a JPEG', () => {
  const jpeg = fakeJpeg(2480, 3508);
  const pdf = jpegToPdf(jpeg);
  const text = asText(pdf);
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.endsWith('%%EOF\n'));
  assert.match(text, /\/Count 1/);
  assert.match(text, /\/MediaBox \[0 0 595\.28 841\.89\]/);
  assert.match(text, /\/Width 2480 \/Height 3508/);
  assert.match(text, /\/ColorSpace \/DeviceRGB/);
  assert.match(text, /\/Filter \/DCTDecode/);
  assert.match(text, new RegExp(`/Length ${jpeg.length} >>\nstream\n`));
  assert.match(text, /q 595\.28 0 0 841\.89 0 0 cm \/Im0 Do Q/);
  // The picture's own bytes are inside the file, untouched.
  assert.ok(text.includes(asText(jpeg)));
  // A grey picture uses the grey colour word.
  assert.match(asText(jpegToPdf(fakeJpeg(10, 10, 1))), /\/ColorSpace \/DeviceGray/);
});

// REAL LIFE: if this fails, strict readers (print shop software) reject the file even though your own phone opens it, because the index points at the wrong bytes.
test('5. the index lists exactly where every object starts, in 20-byte entries', () => {
  const pdf = jpegToPdf(fakeJpeg(2480, 3508));
  const text = asText(pdf);
  const startxref = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(text)[1]);
  assert.ok(text.slice(startxref).startsWith('xref\n0 6\n'));
  const table = text.slice(startxref + 'xref\n0 6\n'.length).split('trailer')[0];
  assert.equal(table.length, 6 * 20, 'six entries of exactly 20 bytes');
  const entries = table.match(/.{20}/gs);
  assert.equal(entries[0], '0000000000 65535 f \n');
  for (let n = 1; n <= 5; n += 1) {
    assert.match(entries[n], /^\d{10} 00000 n \n$/);
    const at = Number(entries[n].slice(0, 10));
    assert.ok(text.slice(at).startsWith(`${n} 0 obj\n`), `object ${n} starts at byte ${at}`);
  }
  assert.match(text, /trailer\n<< \/Size 6 \/Root 1 0 R >>/);
});

// REAL LIFE: if this fails, a receipt or sticker sheet in another size is made at A4 size instead, so it prints wrongly.
test('6. another page size changes the page and nothing else', () => {
  const text = asText(jpegToPdf(fakeJpeg(800, 2000), [80, 200]));
  assert.match(text, /\/MediaBox \[0 0 226\.77 566\.93\]/);
  assert.match(text, /q 226\.77 0 0 566\.93 0 0 cm/);
});
