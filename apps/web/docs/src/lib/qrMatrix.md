# qrMatrix.js

**FILE: apps/web/src/lib/qrMatrix.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/lib/qrMatrix.js](../../../src/lib/qrMatrix.js) : the code itself.
- [apps/web/docs/src/lib/qrMatrix.md](qrMatrix.md) : the guide for this file
- [apps/web/src/components/shared/QrCode.js](../../../src/components/shared/QrCode.js) : draws the { size, d } this file returns
- [apps/web/src/app/print/poster/page.js](../../../src/app/print/poster/page.js) : calls qrPath for the shop link and the join link
- [apps/web/tests/qrMatrix.test.mjs](../../../tests/qrMatrix.test.mjs) : proves the path matches the real QR grid
- [apps/web/package.json](../../../package.json) : and package-lock.json  .. now list the qrcode package this file imports

---

## WHY THIS FILE EXISTS

A QR code is a grid of dark and light squares that encodes text. This file turns a piece of text (the shop link) into the instructions for drawing that grid as a single SVG path. It is the only file that touches the qrcode package, so the rest of the website never needs to know how QR codes are made.
  Real life: the seller's link is https://mamanjeri.rahisishabiashara.com. This file returns the drawing for the code that opens that exact link on a customer's phone.

---

## WHY IMPORTANT

The QR code is the whole point of the poster. If it encodes the wrong text, every printed poster sends customers to the wrong place. Keeping the package in one small file also means a future change of library touches one file.

---

## DANGER

If the path is wrong or the quiet border is missing, phones cannot scan the poster and the seller wastes paper and trust. The code is generated on the server from our own link, never from visitor text, and it never builds HTML, so there is no way for text to inject markup into the page. If you ever pass user-typed text here, keep MAX_CHARS.

---

## WHAT IT SOLVES

Real life: instead of calling an outside QR website (which would send the shop link to a stranger and fail offline), the code is drawn by your own server. The poster works with no external service and nothing leaves your system.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: lib (pure data or rules).

  Flow: print page (server) -> qrPath(shop.url) -> { size, d } -> QrCode.js -> an SVG on the sheet -> printer -> customer's phone camera.

  Layer: lib (server side; it imports the qrcode package, so call it from a server component, not from a browser component).

  It takes in: a piece of text. It gives out: { size, d } or null.
  It must never fetch data, write HTML, or keep state.
  It must never fetch private data or change anything.

---

## RULES

1. Empty or whitespace text gives null, never an empty code.

  2. Text longer than MAX_CHARS gives null.

  3. The output is only numbers and the letters M, h, v, z (no markup), so it is safe to put in an SVG path.

  4. The blank border (QUIET) is part of size, so the picture is always square and scannable.

  5. Same text in, same drawing out. No randomness.

---

## WHY IT IS USED

Used by app/print/poster/page.js (twice: the shop link and the join link) and tests/qrMatrix.test.mjs.

---

## PRACTICAL EXAMPLE

qrPath('') gives null. qrPath('https://a.co') gives { size: 35, d: 'M3 3h7v1h-7zM...' }: 29 squares of code plus a 3 square border on each side. Rendering it at 125 mm gives a code about 3.6 mm per square, easy for any phone.

---

## DECISIONS

Return a path, not an SVG string: React draws the path itself, so we never use dangerouslySetInnerHTML (your project does not use it anywhere).
  The qrcode package versus writing a QR encoder ourselves: a QR encoder (Reed-Solomon, masking) is hard to get right; a small, widely used package is safer.

  Level M versus H: H survives more damage but makes a denser code that is harder to scan from far away on a card; M is the balanced choice.
  Quiet border of 3 instead of 4: keeps the code larger on a 105 mm card; white paper already surrounds it.

---

## WHERE USED

app/print/poster/page.js (twice: the shop link and the join link) and tests/qrMatrix.test.mjs.

---

## TRADEOFFS

Gain: no outside service, no HTML injection, small output. Cost: one new package (qrcode and its small helpers). Change when: you want a logo in the middle of the code (then raise the correction level to H and test scanning on real phones).

---

## HOW TO USE

1. In a server component: import { qrPath } from '../../lib/qrMatrix.js'.

  2. const qr = qrPath(shop.url); if (!qr) show a calm message.

  3. Pass qr to <QrCode qr={qr} mm={125} label="Scan to open the shop" />.

  Copyable example: const qr = qrPath('https://example.com/menu');

---

## REUSE IN FUTURE PROJECTS

1. Restaurant menu: put qrPath('https://yourdomain.com/menu') on table tents. Copy this file and QrCode.js, run npm install qrcode.

  2. Event ticket check-in: encode a ticket id, print it on the ticket, scan it at the gate. Same two files; raise MAX_CHARS only if tickets are long.

  Copy checklist: copy qrMatrix.js, QrCode.js and qrMatrix.test.mjs, add the dependency with npm install qrcode, then run node --test tests/qrMatrix.test.mjs. This is server-side code: do not import it in a 'use client' file. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: build error 'Module not found: qrcode'. Cause: npm install was not run after the new package.json. Fix: run npm install in apps/web.

  Symptom: the poster shows 'we could not draw the code'. Cause: the shop link is empty (no slug) or longer than MAX_CHARS. Fix: check ownerShop().url.

  Symptom: phones will not scan a printed poster. Cause: the code is printed too small, on a dark background, or the white border was cropped. Fix: print at 100 percent, keep the white tile.

  Symptom: a test says the path does not match the grid. Cause: the loop that joins runs was changed. Fix: restore it; the test compares every square.

---

## EXPLAINED PIECE BY PIECE

QRCode.create makes the grid. The two loops read it row by row and write one 'run' of dark squares at a time as a drawing instruction. The result is a short text that the browser turns into the code's picture.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import QRCode from 'qrcode';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const QUIET = 3;
```

QUIET = the blank border (in QR squares) kept around the code. Scanners need this white frame to find the code's edges. The official minimum is 4; 3 is enough for printed codes on white paper and keeps the code bigger on a small card.

```js
export const MAX_CHARS = 300;
```

MAX_CHARS = the longest text we accept. A shop link is about 40 letters. A limit stops a huge text from making a huge, unscannable code.

```js
export function qrPath(text) {
  const value = String(text ?? '').trim();
  if (!value || value.length > MAX_CHARS) return null;

  // create() builds the grid of dark and light squares. We only READ it; we never let the library write markup.
  const grid = QRCode.create(value, { errorCorrectionLevel: 'M' }).modules;
  const n = grid.size;

  // Walk row by row and join neighbouring dark squares into one stroke ("run"), which keeps the string short.
  let d = '';
  for (let row = 0; row < n; row += 1) {
    let col = 0;
    while (col < n) {
      if (!grid.get(row, col)) { col += 1; continue; }
      const start = col;
      while (col < n && grid.get(row, col)) col += 1;
      const run = col - start;
      d += `M${start + QUIET} ${row + QUIET}h${run}v1h-${run}z`;
    }
  }
  return { size: n + 2 * QUIET, d };
}
```

qrPath(text) = turns text into the drawing instructions for a QR code: { size, d } or null.   size = the width of the picture in QR squares (including the blank border).   d    = ONE SVG path string. Each run of dark squares is "move to the start, go right N, go down 1, go left N, close". null means "nothing to draw" (empty text or too long), so the page can show a calm message instead of crashing. errorCorrectionLevel M = about 15% of the code can be dirty or scratched and it still scans: good for a poster on a counter. Real life: qrPath('https://mamanjeri.rahisishabiashara.com') gives { size: 35, d: 'M3 3h7v1h-7z...' } and QrCode.js draws it.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: build error 'Module not found: qrcode'. Cause: npm install was not run after the new package.json. Fix: run npm install in apps/web.

  Symptom: the poster shows 'we could not draw the code'. Cause: the shop link is empty (no slug) or longer than MAX_CHARS. Fix: check ownerShop().url.

  Symptom: phones will not scan a printed poster. Cause: the code is printed too small, on a dark background, or the white border was cropped. Fix: print at 100 percent, keep the white tile.

  Symptom: a test says the path does not match the grid. Cause: the loop that joins runs was changed. Fix: restore it; the test compares every square.

---

## If you only read this part

- **Why This File Exists:**   A QR code is a grid of dark and light squares that encodes text. This file turns a piece of text (the shop link) into the instructions for drawing that grid as a single SVG path. It is the only file that touches the qrcode package, so the rest of the website never needs to know how QR codes are made.   Real life: the seller's link is https://mamanjeri.rahisishabiashara.com. This file returns the drawing for the code that opens that exact link on a customer's phone.
- **What It Solves:**   Real life: instead of calling an outside QR website (which would send the shop link to a stranger and fail offline), the code is drawn by your own server. The poster works with no external service and nothing leaves your system.
- **How To Use:**   1. In a server component: import { qrPath } from '../../lib/qrMatrix.js'.   2. const qr = qrPath(shop.url); if (!qr) show a calm message.   3. Pass qr to <QrCode qr={qr} mm={125} label="Scan to open the shop" />.   Copyable example: const qr = qrPath('https://example.com/menu');
