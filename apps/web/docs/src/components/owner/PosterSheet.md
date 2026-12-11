# PosterSheet.js

**FILE: apps/web/src/components/owner/PosterSheet.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/components/owner/PosterSheet.js](../../../../src/components/owner/PosterSheet.js) : the code itself.
- [apps/web/docs/src/components/owner/PosterSheet.md](PosterSheet.md) : the guide for this file
- [apps/web/src/components/owner/PosterCell.js](../../../../src/components/owner/PosterCell.js) : the one copy this sheet repeats
- [apps/web/src/lib/posterView.js](../../../../src/lib/posterView.js) : cols, rows and cellMm come from the sizes table
- [apps/web/src/app/print/poster/page.js](../../../../src/app/print/poster/page.js) : puts the sheet in the page
- [apps/web/tests/posterWiring.test.mjs](../../../../tests/posterWiring.test.mjs) : checks the sheet is 210 x 297 mm and repeats cols x rows

---

## WHY THIS FILE EXISTS

This is the paper. It is exactly one A4 sheet and it places the right number of copies on it: 1 poster, 4 cards or 6 stickers. Real life: the seller sees this same sheet on screen as the preview, and the printer prints exactly this.

---

## WHY IMPORTANT

Layout is where printing goes wrong: a sheet a few millimetres too big prints two pages with one blank. Keeping the sheet at exactly 210 x 297 mm with hidden overflow guarantees one page.

---

## DANGER

If the width or height is not the A4 size, the printer adds a second page or shrinks the code. If overflow-hidden is removed, a copy that grows could push the sheet beyond one page. If the cut guide is made a solid or dark line, it prints on every card.

---

## WHAT IT SOLVES

Real life: 4 cards on one sheet means one print, one cut along the dashed lines and four counters covered. Stickers: 6 on a sheet of sticker paper.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: component.

  Flow: page.js -> [PosterSheet] -> PosterCell x (cols x rows) -> print window.

  Layer: component (server-safe).

  Takes in: the same props as PosterCell. Gives out: the A4 sheet.
  It must never decide sizes or words; it reads posterSize(sizeKey) for the layout only.
  It must never fetch private data or change anything.

---

## RULES

1. The sheet is exactly 210 mm by 297 mm.

  2. Grid columns and rows come from cols, rows and cellMm in the table.

  3. The block of copies is centred on the sheet.

  4. Cut guides only when more than one copy is on the sheet.

  5. No shadow when printing (print:shadow-none).

---

## WHY IT IS USED

Used by app/print/poster/page.js.

---

## PRACTICAL EXAMPLE

sizeKey 'card' gives a 2 x 2 grid of 105 x 148 mm cells (210 x 296 mm) with dashed outlines. sizeKey 'sticker' gives a 2 x 3 grid of 80 mm squares centred on the sheet.

---

## DECISIONS

CSS grid versus tables or manual positions: grid places equal cells in millimetres with two lines of CSS. A dashed outline versus a border: an outline takes no space, so the copies stay their exact size.

---

## WHERE USED

app/print/poster/page.js.

---

## TRADEOFFS

Gain: preview equals print, one page guaranteed. Cost: A4 only. Change when: you add a size for other paper (then the width and height need to come from the table).

---

## HOW TO USE

1. <PosterSheet sizeKey={size} texts={texts} shopLink={link} shopQr={shopQr} joinQr={joinQr} parts={parts} /> inside a scrollable wrapper.
  2. Do not add margins to it; the page sets @page margin to zero.

---

## REUSE IN FUTURE PROJECTS

1. Table-number cards for a restaurant: sizes with a new table row, same sheet.

  2. Name tags for an event: a row of 8 small cells per sheet, same grid idea.

  Copy checklist: copy PosterSheet.js, PosterCell.js and posterView.js; first test: node --test tests/posterWiring.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: printing gives two pages. Cause: the sheet is taller than the paper (the print margin was not zero). Fix: tell the seller to choose Margins: None, and check PRINT_CSS.

  Symptom: cards are cut off on the right. Cause: the printer scaled the page. Fix: choose Scale 100 percent.

  Symptom: the dashed lines print dark. Cause: the outline colour was changed. Fix: restore the light grey.

---

## EXPLAINED PIECE BY PIECE

One A4 box with a grid inside. The grid has cols x rows cells, each cell holds one copy. The grid is centred, so a block smaller than the sheet (6 stickers) sits in the middle.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import PosterCell from './PosterCell';
import { POSTER_SHEET_ID, posterSize } from '../../lib/posterView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function PosterSheet({ sizeKey, texts, shopLink, shopQr, joinQr, parts }) {
  const cfg = posterSize(sizeKey);
  const copies = Array.from({ length: cfg.cols * cfg.rows }, (_, i) => i);

  return (
    <div
      id={POSTER_SHEET_ID}
      className="mx-auto grid overflow-hidden bg-white shadow-md print:shadow-none"
      style={{
        width: '210mm',
        height: '297mm',
        gridTemplateColumns: `repeat(${cfg.cols}, ${cfg.cellMm[0]}mm)`,
        gridTemplateRows: `repeat(${cfg.rows}, ${cfg.cellMm[1]}mm)`,
        justifyContent: 'center',
        alignContent: 'center',
      }}
    >
      {copies.map((i) => (
        // Dashed cut guide around each copy when there is more than one on the sheet. A light grey outline that scissors can follow.
        <div key={i} style={cfg.cutLines ? { outline: '0.2mm dashed #94a3b8' } : undefined}>
          <PosterCell sizeKey={sizeKey} texts={texts} shopLink={shopLink} shopQr={shopQr} joinQr={joinQr} parts={parts} />
        </div>
      ))}
    </div>
  );
}
```

PosterSheet = the whole A4 sheet: it repeats PosterCell as many times as the size allows (1, 4 or 6) and centres the block on the paper.   id = POSTER_SHEET_ID (from posterView.js) is how the Download button, the guide and the tests find it. The sheet is always exactly 210 x 297 mm so the printer makes exactly one page. The preview on screen is the same sheet, so what you see is what prints.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: printing gives two pages. Cause: the sheet is taller than the paper (the print margin was not zero). Fix: tell the seller to choose Margins: None, and check PRINT_CSS.

  Symptom: cards are cut off on the right. Cause: the printer scaled the page. Fix: choose Scale 100 percent.

  Symptom: the dashed lines print dark. Cause: the outline colour was changed. Fix: restore the light grey.

---

## If you only read this part

- **Why This File Exists:**   This is the paper. It is exactly one A4 sheet and it places the right number of copies on it: 1 poster, 4 cards or 6 stickers. Real life: the seller sees this same sheet on screen as the preview, and the printer prints exactly this.
- **What It Solves:**   Real life: 4 cards on one sheet means one print, one cut along the dashed lines and four counters covered. Stickers: 6 on a sheet of sticker paper.
- **How To Use:**   1. <PosterSheet sizeKey={size} texts={texts} shopLink={link} shopQr={shopQr} joinQr={joinQr} parts={parts} /> inside a scrollable wrapper.   2. Do not add margins to it; the page sets @page margin to zero.
