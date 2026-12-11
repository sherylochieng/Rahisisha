# DownloadPdfButton.js

**FILE: apps/web/src/components/shared/DownloadPdfButton.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/components/shared/DownloadPdfButton.js](../../../../src/components/shared/DownloadPdfButton.js) : the code itself.
- [apps/web/docs/src/components/shared/DownloadPdfButton.md](DownloadPdfButton.md) : the guide for this file
- [apps/web/src/hooks/useSheetDownload.js](../../../../src/hooks/useSheetDownload.js) : holds the work and the busy and error state
- [apps/web/src/components/owner/buttonStyles.js](../../../../src/components/owner/buttonStyles.js) : the shared button look (buttonClass)
- [apps/web/src/app/print/poster/page.js](../../../../src/app/print/poster/page.js) : puts the button next to Print
- [apps/web/src/lib/posterView.js](../../../../src/lib/posterView.js) : POSTER_SHEET_ID and posterFileName, passed in by the page
- [apps/web/tests/posterWiring.test.mjs](../../../../tests/posterWiring.test.mjs) : checks it uses the hook and the shared look

---

## WHY THIS FILE EXISTS

This is the visible Download PDF button. It does no work itself: it asks useSheetDownload to do it and shows the result (ready, working, or a friendly error). Real life: the seller sees an orange Download PDF button beside Print.

---

## WHY IMPORTANT

It is the button the seller actually taps to get the poster to a print shop. A clear working state and a clear error stop sellers tapping repeatedly or giving up.

---

## DANGER

If the shared button look is replaced with copied classes, this button drifts from the rest of the owner pages. If the error line is removed, a failed download looks like a dead button.

---

## WHAT IT SOLVES

Real life: on a slow phone the PDF takes two seconds. The button changes to 'Making your PDF' and goes grey, so the seller waits instead of tapping again.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: component (client).

  Flow: Seller -> [DownloadPdfButton] -> useSheetDownload.download -> saved PDF.

  Layer: component (client; it uses a hook).

  Takes in: targetId, fileName, label. Gives out: one button and an optional error line.
  It must never make the PDF itself.
  It must never fetch private data or change anything.

---

## RULES

1. The look comes from buttonClass (primary, or the off look while busy).

  2. The error is announced with role alert.

  3. The button never has its own PDF code.

---

## WHY IT IS USED

Used by app/print/poster/page.js.

---

## PRACTICAL EXAMPLE

<DownloadPdfButton targetId={POSTER_SHEET_ID} fileName={posterFileName(shop.name, size)} />

---

## DECISIONS

Generic (any block, any file name) versus poster-only: generic, because receipts and invoices will want the same button. Disabled while busy versus ignoring taps: both; the hook ignores a second tap and the look shows why.

---

## WHERE USED

app/print/poster/page.js.

---

## TRADEOFFS

Gain: reusable, thin. Cost: it imports the owner button look from the shared folder; if the shared folder is ever used outside the owner area, move buttonStyles to shared. Change when: you add a second look.

---

## HOW TO USE

1. import DownloadPdfButton from '../../../components/shared/DownloadPdfButton';

  2. <DownloadPdfButton targetId="invoice" fileName="invoice-1042.pdf" label="Download invoice" />

  3. Make sure the element with that id is on the page.

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: a Download confirmation button on the booking page.

  2. School fee tracker: a Download statement button on the fee page.

  Copy checklist: copy DownloadPdfButton.js, useSheetDownload.js, pdfFromJpeg.js; npm install html-to-image; replace the buttonClass import with your own button style. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: the button stays grey forever. Cause: busy never cleared (an error before finally). Fix: check the hook's finally.
  Symptom: the error sentence shows every time. Cause: the element id does not exist. Fix: check targetId.

---

## EXPLAINED PIECE BY PIECE

One button wired to the hook's download function, one line for errors.

'use client';

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useSheetDownload } from '../../hooks/useSheetDownload';
import { buttonClass } from '../owner/buttonStyles';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function DownloadPdfButton({ targetId, fileName, label = 'Download PDF' }) {
  const { busy, error, download } = useSheetDownload({ targetId, fileName });

  return (
    <span className="inline-flex flex-col items-start gap-1">
      {/* The shared button look: orange when ready, grey while working. aria-busy tells screen readers it is working. */}
      <button type="button" onClick={download} disabled={busy} aria-busy={busy} className={buttonClass('primary', !busy)}>
        {busy ? 'Making your PDF' : label}
      </button>
      {error && <span role="alert" className="max-w-[260px] text-xs text-red-700">{error}</span>}
    </span>
  );
}
```

DownloadPdfButton = a button that downloads one block of the page as an A4 PDF.   targetId = the id of the block (for the poster: POSTER_SHEET_ID).   fileName = the name of the saved file.   label    = the words on the button. While the PDF is being made the button shows "Making your PDF" and looks switched off. If it fails, one friendly sentence appears under it.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the button stays grey forever. Cause: busy never cleared (an error before finally). Fix: check the hook's finally.
  Symptom: the error sentence shows every time. Cause: the element id does not exist. Fix: check targetId.

---

## If you only read this part

- **Why This File Exists:**   This is the visible Download PDF button. It does no work itself: it asks useSheetDownload to do it and shows the result (ready, working, or a friendly error). Real life: the seller sees an orange Download PDF button beside Print.
- **What It Solves:**   Real life: on a slow phone the PDF takes two seconds. The button changes to 'Making your PDF' and goes grey, so the seller waits instead of tapping again.
- **How To Use:**   1. import DownloadPdfButton from '../../../components/shared/DownloadPdfButton';   2. <DownloadPdfButton targetId="invoice" fileName="invoice-1042.pdf" label="Download invoice" />   3. Make sure the element with that id is on the page.
