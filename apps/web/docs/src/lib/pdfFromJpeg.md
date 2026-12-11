# pdfFromJpeg.js

**FILE: apps/web/src/lib/pdfFromJpeg.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/lib/pdfFromJpeg.js](../../../src/lib/pdfFromJpeg.js) : the code itself.
- [apps/web/docs/src/lib/pdfFromJpeg.md](pdfFromJpeg.md) : the guide for this file
- [apps/web/src/hooks/useSheetDownload.js](../../../src/hooks/useSheetDownload.js) : makes the JPEG of the sheet and calls jpegToPdf
- [apps/web/src/lib/posterView.js](../../../src/lib/posterView.js) : A4_MM, the page size, and DOWNLOAD_DPI, the sharpness
- [apps/web/src/components/shared/DownloadPdfButton.js](../../../src/components/shared/DownloadPdfButton.js) : the button that starts the download
- [apps/web/tests/pdfFromJpeg.test.mjs](../../../tests/pdfFromJpeg.test.mjs) : proves the PDF is well formed

---

## WHY THIS FILE EXISTS

The Download button needs to hand the seller a real PDF file. A PDF that holds one picture is a very small, well-defined file: a few text objects, the picture's own bytes, and an index of where each object starts. This file writes exactly that, so we need no PDF library (which would be a large package for one job).
  Real life: the browser draws the poster as a JPEG; this file turns it into poster.pdf at A4 size, ready to send to a print shop on WhatsApp.

---

## WHY IMPORTANT

The seller sends this file to a printer. If the PDF is malformed, phones show 'cannot open file' or the print shop's software rejects it, and the seller thinks Rahisisha is broken.

---

## DANGER

If an index entry is not exactly 20 bytes, or an offset is off by one, strict PDF readers (print shops, some phone viewers) refuse the file while a forgiving viewer still opens it, so the fault can hide on your own laptop. If the page size is wrong, the poster prints at the wrong scale. The tests check the offsets and sizes byte by byte for this reason.

---

## WHAT IT SOLVES

Real life: a seller without a printer at home taps Download, gets an A4 PDF in the Downloads folder, and sends it to a print shop. No 'choose Save as PDF in the print window' steps.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: lib (pure data or rules).

  Flow: Seller taps Download -> useSheetDownload (draws the sheet to a JPEG) -> [jpegToPdf] -> PDF bytes -> a saved file.

  Layer: lib (pure: bytes in, bytes out, no browser, no network).

  It takes in: a JPEG as a Uint8Array and the page size. It gives out: a PDF as a Uint8Array.
  It must never touch the page, the network or the file system.
  It must never fetch private data or change anything.

---

## RULES

1. The picture is stored as it is (DCTDecode); it is never re-encoded here.

  2. Width and height come from the JPEG's own header, never from the caller.

  3. The page is A4 by default and the picture is stretched over the whole page.

  4. Every xref entry is exactly 20 bytes and every offset points at its object.

  5. A non-JPEG or an unsupported colour layout throws a clear Error; it never returns a broken file.

---

## WHY IT IS USED

Used by hooks/useSheetDownload.js and tests/pdfFromJpeg.test.mjs.

---

## PRACTICAL EXAMPLE

const pdf = jpegToPdf(jpegBytes); // Uint8Array starting with %PDF-1.4 and ending with %%EOF
  readJpegSize(jpegBytes); // { width: 2480, height: 3508, components: 3 }

---

## DECISIONS

Write the tiny PDF ourselves versus a PDF package such as jsPDF: a package brings many files and its own security updates for a job that is thirty lines. One JPEG page versus real vector text: vector text would mean drawing the layout a second time in another language (breaking DRY); the picture of the very sheet the seller sees keeps one design in one place. JPEG versus PNG: a JPEG is placed in a PDF as it is, a PNG would need compression code.

---

## WHERE USED

hooks/useSheetDownload.js and tests/pdfFromJpeg.test.mjs.

---

## TRADEOFFS

Gain: no PDF package, the PDF always matches the screen. Cost: the file holds a picture, so text cannot be selected and it is sharp at 300 dpi but not infinitely zoomable. Change when: a print shop asks for vector PDFs.

---

## HOW TO USE

1. import { jpegToPdf } from '../lib/pdfFromJpeg.js'.

  2. const pdf = jpegToPdf(new Uint8Array(await jpegBlob.arrayBuffer()));

  3. Save it: new Blob([pdf], { type: 'application/pdf' }).
  Copyable example for a receipt: jpegToPdf(receiptJpeg, [80, 200]) makes an 80 x 200 mm receipt PDF.

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: download a booking confirmation as a PDF from a picture of the confirmation card. Copy this file and the hook.

  2. School fee tracker: a fee statement PDF. Same two files with a different page size.

  Copy checklist: copy pdfFromJpeg.js (change the A4_MM import to a constant) and pdfFromJpeg.test.mjs, no package needed, first test: node --test tests/pdfFromJpeg.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: 'That is not a JPEG picture.' Cause: the canvas gave PNG or an empty blob. Fix: ask the canvas for image/jpeg.

  Symptom: a print shop says the PDF is damaged but your phone opens it. Cause: an xref entry or offset is off. Fix: run the pdfFromJpeg tests; test 4 and 5 point at it.

  Symptom: the poster prints too small or stretched. Cause: the page size or the picture's proportions changed. Fix: keep the sheet 210 x 297 mm and the page A4.

---

## EXPLAINED PIECE BY PIECE

mmToPt converts millimetres to points. readJpegSize walks the JPEG's segments to find its size. jpegToPdf writes the five PDF objects, remembers where each started, and writes the index.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { A4_MM } from './posterView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
function mmToPt(mm) {
  return Math.round((mm * 72 / 25.4) * 100) / 100;
}
```

mmToPt(mm) = millimetres to PDF points (1 point = 1/72 inch). A PDF measures its pages in points. Real life: A4 is 210 mm wide = 595.28 points. Two decimals are plenty and keep the file text short.

```js
export function readJpegSize(bytes) {
  if (!bytes || bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) { i += 1; continue; }
    const marker = bytes[i + 1];
    // FF FF is padding; D0 to D7, D8 and 01 are one-off markers with no length. Skip them.
    if (marker === 0xff) { i += 1; continue; }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
    const length = (bytes[i + 2] << 8) | bytes[i + 3];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: (bytes[i + 5] << 8) | bytes[i + 6], width: (bytes[i + 7] << 8) | bytes[i + 8], components: bytes[i + 9] };
    }
    i += 2 + length;
  }
  return null;
}
```

readJpegSize(bytes) = the width, height and colour count of a JPEG picture, read from its own header, or null if it is not a JPEG.   A JPEG starts with the two bytes FF D8, then a chain of "segments" (FF, a marker byte, a length). The segment that holds the size   is the "start of frame" (SOF) one: its marker is C0 to CF, except C4, C8 and CC, which are other things. Real life: the browser gives us a JPEG of the poster. We read its size from the file itself, so the PDF can never say a size the picture does not have.

```js
const COLOR_SPACE = { 1: 'DeviceGray', 3: 'DeviceRGB' };
```

COLOR_SPACE = how many colour channels a JPEG has, and the PDF word for it. Browsers give 3 (red, green, blue). 1 is a grey picture.

```js
export function jpegToPdf(jpegBytes, pageMm = A4_MM) {
  const size = readJpegSize(jpegBytes);
  if (!size || size.width < 1 || size.height < 1) throw new Error('That is not a JPEG picture.');
  const colorSpace = COLOR_SPACE[size.components];
  if (!colorSpace) throw new Error('That JPEG has a colour layout we do not support.');

  const w = mmToPt(pageMm[0]);
  const h = mmToPt(pageMm[1]);
  // The page's drawing instruction: save, scale the 1 x 1 picture up to the page size, draw it, restore.
  const content = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;

  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [];
  let length = 0;
  const push = (bytes) => { parts.push(bytes); length += bytes.length; };
  const text = (value) => push(encoder.encode(value));
  // obj(n, body) writes "n 0 obj ... endobj" and remembers the byte where it started, for the index at the end.
  const obj = (n, body) => { offsets[n] = length; text(`${n} 0 obj\n${body}\nendobj\n`); };

  text('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);

  // Object 4 is the picture itself. DCTDecode = "these bytes are a JPEG, show them as they are".
  offsets[4] = length;
  text(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${size.width} /Height ${size.height} /ColorSpace /${colorSpace} /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`);
  push(jpegBytes);
  text('\nendstream\nendobj\n');

  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);

  // The index. Every entry must be exactly 20 bytes: ten digits, a space, five digits, a space, n (or f), a space and a newline.
  const xrefAt = length;
  let xref = 'xref\n0 6\n0000000000 65535 f \n';
  for (let n = 1; n <= 5; n += 1) xref += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
  text(`${xref}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);

  // Join all the pieces into one array of bytes.
  const out = new Uint8Array(length);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}
```

jpegToPdf(jpegBytes, pageMm) = a complete one-page PDF file (as bytes) that shows the JPEG stretched over the whole page.   jpegBytes = the picture as a Uint8Array. pageMm = [width, height] in millimetres, A4 by default.   A PDF is plain text with the picture's bytes inside it: a few numbered "objects" (catalog, pages, page, image, content), then an index   (the "xref") that says at which byte each object starts. We write the objects, remember where each one started, then write that index. Throws an Error with a clear sentence if the bytes are not a JPEG we can place. Real life: the Download button turns the 2480 x 3508 picture of the poster into poster.pdf with this, and the phone opens it as a normal A4 PDF.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: 'That is not a JPEG picture.' Cause: the canvas gave PNG or an empty blob. Fix: ask the canvas for image/jpeg.

  Symptom: a print shop says the PDF is damaged but your phone opens it. Cause: an xref entry or offset is off. Fix: run the pdfFromJpeg tests; test 4 and 5 point at it.

  Symptom: the poster prints too small or stretched. Cause: the page size or the picture's proportions changed. Fix: keep the sheet 210 x 297 mm and the page A4.

---

## If you only read this part

- **Why This File Exists:**   The Download button needs to hand the seller a real PDF file. A PDF that holds one picture is a very small, well-defined file: a few text objects, the picture's own bytes, and an index of where each object starts. This file writes exactly that, so we need no PDF library (which would be a large package for one job).   Real life: the browser draws the poster as a JPEG; this file turns it into poster.pdf at A4 size, ready to send to a print shop on WhatsApp.
- **What It Solves:**   Real life: a seller without a printer at home taps Download, gets an A4 PDF in the Downloads folder, and sends it to a print shop. No 'choose Save as PDF in the print window' steps.
- **How To Use:**   1. import { jpegToPdf } from '../lib/pdfFromJpeg.js'.   2. const pdf = jpegToPdf(new Uint8Array(await jpegBlob.arrayBuffer()));   3. Save it: new Blob([pdf], { type: 'application/pdf' }).   Copyable example for a receipt: jpegToPdf(receiptJpeg, [80, 200]) makes an 80 x 200 mm receipt PDF.
