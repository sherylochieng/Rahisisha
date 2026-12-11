# useSheetDownload.js

**FILE: apps/web/src/hooks/useSheetDownload.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/hooks/useSheetDownload.js](../../../src/hooks/useSheetDownload.js) : the code itself.
- [apps/web/docs/src/hooks/useSheetDownload.md](useSheetDownload.md) : the guide for this file
- [apps/web/src/lib/pdfFromJpeg.js](../../../src/lib/pdfFromJpeg.js) : wraps the picture in a PDF
- [apps/web/src/lib/posterView.js](../../../src/lib/posterView.js) : DOWNLOAD_DPI and pixelRatioFor decide the sharpness
- [apps/web/src/components/shared/DownloadPdfButton.js](../../../src/components/shared/DownloadPdfButton.js) : the only component that uses this hook
- [apps/web/src/components/owner/PosterSheet.js](../../../src/components/owner/PosterSheet.js) : the block it turns into a PDF
- [apps/web/tests/posterWiring.test.mjs](../../../tests/posterWiring.test.mjs) : checks the hook loads the package late and saves the file safely

---

## WHY THIS FILE EXISTS

Turning a block of the page into a PDF needs browser-only steps (find the element, draw it, make a file, click a hidden link) and two pieces of state (busy and error). This hook holds all of that, so the button component stays a thin shell and the same hook can later download a receipt or an invoice.
  Real life: Mama Njeri taps Download, sees 'Making your PDF', and a second later her phone says the file is saved.

---

## WHY IMPORTANT

Download is the step between 'I made a poster' and 'it is at the print shop'. If it fails silently the seller gives up; if it freezes the phone the page feels broken.

---

## DANGER

If the package were imported at the top of the file, every seller who opens any page using this hook would download it. If the busy guard is removed, a double tap draws two huge pictures at once and a low-memory phone can crash the tab. If the object URL is never released, the file stays in memory. If the catch is removed, a failure becomes an unhandled error and the button stays stuck.

---

## WHAT IT SOLVES

Real life: a seller on an older phone taps Download twice because nothing happened for a second. The guard ignores the second tap and the button shows 'Making your PDF', so she knows it is working.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: hook (client).

  Flow: Button tap -> [useSheetDownload.download] -> html-to-image draws the sheet -> canvas -> JPEG -> jpegToPdf -> Blob -> hidden link click -> saved file.

  Layer: hook (client).

  Takes in: targetId, fileName. Gives out: { busy, error, download }.
  It must never send the picture anywhere: everything happens inside the seller's browser.
  It must never fetch private data or change anything.

---

## RULES

1. html-to-image is imported only inside download (dynamic import).

  2. busy blocks a second run.

  3. The sharpness comes from DOWNLOAD_DPI and pixelRatioFor, not typed here.

  4. The only message on failure is one friendly sentence that points to Print.

  5. The temporary file address is released after a few seconds.

  6. Nothing leaves the browser: no upload, no server call.

---

## WHY IT IS USED

Used by components/shared/DownloadPdfButton.js.

---

## PRACTICAL EXAMPLE

const { busy, error, download } = useSheetDownload({ targetId: POSTER_SHEET_ID, fileName: 'mama-njeri-fashions-poster-a4.pdf' });
  <button onClick={download} disabled={busy}>{busy ? 'Making your PDF' : 'Download PDF'}</button>

---

## DECISIONS

A hook versus code inside the button: the logic has state and many browser steps, so it is separated from the look (your rule: hooks for shared state and behaviour). Client-side versus server-side PDF: client-side, because the sheet already exists on screen and the server would have to draw the layout again. JPEG at quality 0.95: sharp enough for 300 dpi print while keeping the file near one megabyte.

---

## WHERE USED

components/shared/DownloadPdfButton.js.

---

## TRADEOFFS

Gain: no server load, one design. Cost: it needs a modern browser and enough memory to draw a 2480 x 3508 picture. Change when: very old phones fail often (lower DOWNLOAD_DPI to 200 first).

---

## HOW TO USE

1. const { busy, error, download } = useSheetDownload({ targetId: 'my-block', fileName: 'my.pdf' });

  2. Give your button onClick={download} and show busy and error.

  3. The element with that id must be visible on the page when the button is tapped.
  Copyable example for an invoice: useSheetDownload({ targetId: 'invoice', fileName: 'invoice-1042.pdf' })

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: download the booking confirmation card as a PDF. Copy this hook, pdfFromJpeg.js and the button; change targetId and fileName.

  2. School fee tracker: download a fee statement. Same hook; set DOWNLOAD_DPI lower if parents use old phones.

  Copy checklist: copy useSheetDownload.js, pdfFromJpeg.js, DownloadPdfButton.js, run npm install html-to-image, check A4_MM and DOWNLOAD_DPI exist where you import them, first test: node --test tests/posterWiring.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: 'We could not make your PDF'. Cause: the element id is wrong, the image of the logo cannot be read, or the phone ran out of memory. Fix: check targetId; lower DOWNLOAD_DPI to 200.

  Symptom: the PDF shows a plain font. Cause: fonts had not finished loading. Fix: the hook already waits for document.fonts.ready; check the font files load.

  Symptom: nothing happens on tap. Cause: the button was not given download, or the page blocks downloads. Fix: check onClick.

  Symptom: build error 'Module not found: html-to-image'. Cause: npm install was not run after the new package.json. Fix: run npm install in apps/web.

---

## EXPLAINED PIECE BY PIECE

The hook holds two small pieces of state, busy and error. download finds the element, draws it with html-to-image, turns the canvas into a JPEG, wraps it with jpegToPdf, and saves it with a temporary link. finally always clears busy.

'use client';

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useCallback, useState } from 'react';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { jpegToPdf } from '../lib/pdfFromJpeg.js';
import { DOWNLOAD_DPI, pixelRatioFor } from '../lib/posterView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function useSheetDownload({ targetId, fileName }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const download = useCallback(async () => {
    // A second tap while one is running is ignored, so the phone is not asked to draw two huge pictures at once.
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const node = document.getElementById(targetId);
      if (!node) throw new Error('The sheet is not on the page.');

      // html-to-image is loaded only now, when the seller taps Download, so it is never part of the page's first load.
      const { toCanvas } = await import('html-to-image');
      // Wait for the web fonts, so the shop name is drawn in the real font and not a plain one.
      if (document.fonts?.ready) await document.fonts.ready;

      // Draw the sheet at print sharpness. boxShadow and margin are switched off for the picture only: the paper has no shadow.
      const canvas = await toCanvas(node, {
        pixelRatio: pixelRatioFor(DOWNLOAD_DPI),
        backgroundColor: '#ffffff',
        cacheBust: true,
        style: { boxShadow: 'none', margin: '0' },
      });
      const jpeg = await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture was made.'))), 'image/jpeg', 0.95);
      });

      const pdf = jpegToPdf(new Uint8Array(await jpeg.arrayBuffer()));

      // Save it the way a browser saves any download: a temporary link to the file, clicked once, then forgotten.
      const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      setError('We could not make your PDF. Use Print, then choose Save as PDF.');
    } finally {
      setBusy(false);
    }
  }, [busy, targetId, fileName]);

  return { busy, error, download };
}
```

useSheetDownload({ targetId, fileName }) = everything a "Download PDF" button needs.   targetId = the id of the HTML element to turn into a PDF (the poster sheet).   fileName = the name the saved file gets. It gives back { busy, error, download }:   busy     = true while the PDF is being made (the button shows "Making your PDF" and cannot be tapped twice).   error    = '' or one friendly sentence if something went wrong.   download = call it when the button is tapped. Real life: the seller taps Download. The sheet is drawn to a picture, wrapped in a PDF and saved as mama-njeri-fashions-poster-a4.pdf.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: 'We could not make your PDF'. Cause: the element id is wrong, the image of the logo cannot be read, or the phone ran out of memory. Fix: check targetId; lower DOWNLOAD_DPI to 200.

  Symptom: the PDF shows a plain font. Cause: fonts had not finished loading. Fix: the hook already waits for document.fonts.ready; check the font files load.

  Symptom: nothing happens on tap. Cause: the button was not given download, or the page blocks downloads. Fix: check onClick.

  Symptom: build error 'Module not found: html-to-image'. Cause: npm install was not run after the new package.json. Fix: run npm install in apps/web.

---

## If you only read this part

- **Why This File Exists:**   Turning a block of the page into a PDF needs browser-only steps (find the element, draw it, make a file, click a hidden link) and two pieces of state (busy and error). This hook holds all of that, so the button component stays a thin shell and the same hook can later download a receipt or an invoice.   Real life: Mama Njeri taps Download, sees 'Making your PDF', and a second later her phone says the file is saved.
- **What It Solves:**   Real life: a seller on an older phone taps Download twice because nothing happened for a second. The guard ignores the second tap and the button shows 'Making your PDF', so she knows it is working.
- **How To Use:**   1. const { busy, error, download } = useSheetDownload({ targetId: 'my-block', fileName: 'my.pdf' });   2. Give your button onClick={download} and show busy and error.   3. The element with that id must be visible on the page when the button is tapped.   Copyable example for an invoice: useSheetDownload({ targetId: 'invoice', fileName: 'invoice-1042.pdf' })
