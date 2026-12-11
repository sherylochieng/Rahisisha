# QrCode.js

**FILE: apps/web/src/components/shared/QrCode.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/components/shared/QrCode.js](../../../../src/components/shared/QrCode.js) : the code itself.
- [apps/web/docs/src/components/shared/QrCode.md](QrCode.md) : the guide for this file
- [apps/web/src/lib/qrMatrix.js](../../../../src/lib/qrMatrix.js) : makes the { size, d } this component draws
- [apps/web/src/components/owner/PosterCell.js](../../../../src/components/owner/PosterCell.js) : uses it twice (shop QR and join QR)
- [apps/web/tests/posterWiring.test.mjs](../../../../tests/posterWiring.test.mjs) : checks it draws the path without raw HTML

---

## WHY THIS FILE EXISTS

One small, reusable picture component that draws a QR code at a size in millimetres. It does only drawing: it never makes the code and never fetches anything. Real life: the poster draws a big shop code and a small join code, and both are this same component.

---

## WHY IMPORTANT

Every printed code on the website goes through this one component, so quiet border, colour and crispness are decided once. A blurry or off-colour code would not scan.

---

## DANGER

If shape-rendering crispEdges is removed, the squares can blur at the edges when printed and phones scan less reliably. If the white background rect is removed, the code loses its blank border on a coloured area (the navy band) and may not scan. The component draws a path made of our own numbers; it never writes HTML, so text cannot inject markup.

---

## WHAT IT SOLVES

Real life: a seller prints a poster with a 125 mm code. The same component draws a 26 mm code in the navy band. No second copy of the drawing code exists.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: component.

  Flow: qrPath(text) -> { size, d } -> <QrCode qr mm label /> -> SVG in the page -> printer.

  Layer: component (server-safe, no hooks, no state).

  Takes in: qr, mm, label. Gives out: one SVG or nothing.
  It must never create the QR data itself, never use dangerouslySetInnerHTML.
  It must never fetch private data or change anything.

---

## RULES

1. qr null means draw nothing.

  2. Size is set in millimetres so a printed code is the size you asked for.

  3. aria-label is required text for people using screen readers.

  4. Always a white square behind the code.

---

## WHY IT IS USED

Used by components/owner/PosterCell.js.

---

## PRACTICAL EXAMPLE

<QrCode qr={shopQr} mm={125} label="Scan to open Mama Njeri Fashions" /> draws a 12.5 cm code. <QrCode qr={joinQr} mm={26} label="Scan to join Rahisisha Biashara" /> draws the small one.

---

## DECISIONS

SVG versus a PNG picture: SVG stays sharp at any print size and needs no file. A path versus many rect elements: one path is small and fast to print. currentColor versus a hard hex: one Tailwind class sets the colour.

---

## WHERE USED

components/owner/PosterCell.js.

---

## TRADEOFFS

Gain: sharp at any size, tiny, reusable. Cost: it only draws codes made by qrMatrix.js. Change when: you need coloured or logo-centred codes.

---

## HOW TO USE

1. const qr = qrPath(text) on the server.

  2. <QrCode qr={qr} mm={40} label="Scan to pay" />.
  Copyable example for a share button later: <QrCode qr={qrPath(productUrl)} mm={30} label="Scan to see this product" />

---

## REUSE IN FUTURE PROJECTS

1. Restaurant table tent: <QrCode qr={qrPath(menuUrl)} mm={50} label='Scan for the menu' />.

  2. School fee card: print the pay link as a code on each fee statement.

  Copy checklist: copy QrCode.js and qrMatrix.js, npm install qrcode, check the Tailwind colour class text-brand-navy exists in your config, first test: node --test tests/posterWiring.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: nothing appears. Cause: qr is null (empty or too long text). Fix: check the text you passed to qrPath.

  Symptom: the code looks blurry when printed. Cause: shapeRendering was removed or the page was scaled. Fix: restore it and print at 100 percent.

  Symptom: the code is grey. Cause: the colour class changed. Fix: keep text-brand-navy or another dark colour.

---

## EXPLAINED PIECE BY PIECE

One SVG: a white square, then the dark squares on top. The viewBox is in QR squares, the width and height are in millimetres, so the browser scales the squares to the paper size.

QrCode = draws a QR code from the { size, d } that lib/qrMatrix.js made.
  qr    = { size, d } or null. null draws nothing (the page shows its own message instead).
  mm    = how wide and high it prints, in millimetres (paper size, not screen pixels).
  label = the sentence a screen reader says, for example "Scan to open the shop".

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export default function QrCode({ qr, mm, label }) {
  if (!qr) return null;

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${qr.size} ${qr.size}`}
      shapeRendering="crispEdges"
      className="block text-brand-navy"
      style={{ width: `${mm}mm`, height: `${mm}mm` }}
    >
      {/* White background square. It is the blank border the scanner needs, and it keeps the code readable on a coloured area. */}
      <rect width={qr.size} height={qr.size} fill="#ffffff" />
      {/* The dark squares. currentColor = the navy of text-brand-navy above, so one class sets the colour. */}
      <path d={qr.d} fill="currentColor" />
    </svg>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: nothing appears. Cause: qr is null (empty or too long text). Fix: check the text you passed to qrPath.

  Symptom: the code looks blurry when printed. Cause: shapeRendering was removed or the page was scaled. Fix: restore it and print at 100 percent.

  Symptom: the code is grey. Cause: the colour class changed. Fix: keep text-brand-navy or another dark colour.

---

## If you only read this part

- **Why This File Exists:**   One small, reusable picture component that draws a QR code at a size in millimetres. It does only drawing: it never makes the code and never fetches anything. Real life: the poster draws a big shop code and a small join code, and both are this same component.
- **What It Solves:**   Real life: a seller prints a poster with a 125 mm code. The same component draws a 26 mm code in the navy band. No second copy of the drawing code exists.
- **How To Use:**   1. const qr = qrPath(text) on the server.   2. <QrCode qr={qr} mm={40} label="Scan to pay" />.   Copyable example for a share button later: <QrCode qr={qrPath(productUrl)} mm={30} label="Scan to see this product" />
