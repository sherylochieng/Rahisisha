# PosterCell.js

**FILE: apps/web/src/components/owner/PosterCell.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/components/owner/PosterCell.js](../../../../src/components/owner/PosterCell.js) : the code itself.
- [apps/web/docs/src/components/owner/PosterCell.md](PosterCell.md) : the guide for this file
- [apps/web/src/lib/posterView.js](../../../../src/lib/posterView.js) : the sizes table and the words this cell reads
- [apps/web/src/components/shared/QrCode.js](../../../../src/components/shared/QrCode.js) : draws the two codes
- [apps/web/src/components/shared/BrandLogo.js](../../../../src/components/shared/BrandLogo.js) : the real Rahisisha logo in the band
- [apps/web/src/components/owner/PosterSheet.js](../../../../src/components/owner/PosterSheet.js) : repeats this cell on the A4 sheet
- [apps/web/tests/posterWiring.test.mjs](../../../../tests/posterWiring.test.mjs) : checks the cell reads the table and uses the shared pieces

---

## WHY THIS FILE EXISTS

This draws ONE printed copy. One component serves the A4 poster, the A6 card and the sticker, because everything that differs (size, QR size, font sizes, which lines show, whether there is a band) comes from the table in posterView.js. There is no PosterA4, PosterCard and PosterSticker.
  Real life: Mama Njeri prints cards. This same component draws one card, and the sheet repeats it four times.

---

## WHY IMPORTANT

The poster is the seller's face in the real world. The cell is where the shop name, the shop code, the join band and the 'Powered by' line come together. One component means a design fix (for example a better band) is made once and all three sizes get it.

---

## DANGER

If a size is added to the table but the cell hard-codes numbers, the new size looks wrong. If the band's white tile is removed, the join code sits on navy and phones cannot scan it. If overflow-hidden is removed, a long shop name could push the QR off the paper. If the cell shows the band when joinQr is null, an empty white square would print.

---

## WHAT IT SOLVES

Real life: a long name like 'Mama Njeri Fashions and Beauty Supplies' still fits because titlePt shrinks it. A sticker prints only the code and the name because its lines list is empty. A premium shop that switches the branding off gets a clean poster: its name, code and link only.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: component.

  Flow: page.js -> PosterSheet -> [PosterCell] -> QrCode + BrandLogo -> paper.

  Layer: component (server-safe, no hooks).

  Takes in: sizeKey, texts, shopLink, shopQr, joinQr, parts. Gives out: one copy in a box of the exact paper size.
  It must never fetch data, make codes, decide the words, or know the page address.
  It must never fetch private data or change anything.

---

## RULES

1. Every measurement comes from POSTER_SIZES (mm and pt), never typed here.

  2. The copy is exactly cellMm wide and high with overflow hidden.

  3. The strip, band and Powered by line show only when parts says so, and the band also needs joinQr. The cell never decides about plans; the page does.

  4. The join code always sits on a white tile.

  5. The logo is the shared BrandLogo with the lockup variant (your exact artwork).

  6. The words come from posterTexts; none are typed here.

---

## WHY IT IS USED

Used by components/owner/PosterSheet.js.

---

## PRACTICAL EXAMPLE

<PosterCell sizeKey="card" texts={texts} shopLink="mamanjeri.rahisishabiashara.com" shopQr={shopQr} joinQr={joinQr} parts={{ strip: true, band: true, poweredBy: true }} /> draws one 105 x 148 mm card with the logo strip at the top, the band and the Powered by line.

---

## DECISIONS

One component driven by a table versus three components: one, to follow DRY. Millimetres and points versus Tailwind sizes: print is measured on paper. The band logo is white-tiled so your exact logo is never recoloured. Tailwind arbitrary values such as px-[6mm] are written out in full (not built from variables) so Tailwind can see them.

---

## WHERE USED

components/owner/PosterSheet.js.

---

## TRADEOFFS

Gain: one design, three sizes. Cost: the sticker and the poster share a layout, so a very different sticker design would need its own variant. Change when: a size needs a different arrangement, not only different numbers.

---

## HOW TO USE

1. Build the pieces on the server: texts = posterTexts(shop.name); shopQr = qrPath(shop.url); parts = posterParts(size, brandingOn(shop.plan, brand)).

  2. <PosterCell sizeKey="poster" texts={texts} shopLink={displayLink(shop.url)} shopQr={shopQr} joinQr={joinQr} parts={parts} />.

  3. Do not place it yourself: PosterSheet repeats it for you.

---

## REUSE IN FUTURE PROJECTS

1. Salon booking poster: change posterTexts to 'Book a chair', keep the cell and sheet.

  2. Church or school notice: swap the shop code for a 'Give by M-Pesa' code, keep the same cell.

  Copy checklist: copy PosterCell.js, QrCode.js, BrandLogo.js (or replace the logo import), posterView.js; check brand colours exist in tailwind.config.js; first test: node --test tests/posterWiring.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: the band is missing. Cause: the size is a sticker, a premium shop hid the branding, or joinQr is null. Fix: check posterParts and the plan.

  Symptom: text is cut off on a card. Cause: a very long shop name. Fix: titlePt shrinks it; check its steps.

  Symptom: the logo looks squashed. Cause: BrandLogo sizes come from brandLogo.js. Fix: do not set a width here.

  Symptom: Tailwind classes such as px-[6mm] do nothing. Cause: they were built by joining strings. Fix: write them in full.

---

## EXPLAINED PIECE BY PIECE

From top to bottom: orange bar, the Rahisisha logo strip, shop name and tagline, the big code with a scan line and the link, the navy band with logo and join code, and the Powered by line. flex-col with the middle part flex-1 means the code floats in the middle and the band sits at the bottom whatever the size.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import BrandLogo from '../shared/BrandLogo';
import QrCode from '../shared/QrCode';
import { posterSize, titlePt, displayLink } from '../../lib/posterView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const pt = (n) => ({ fontSize: `${n}pt` });
```

pt(n) = a font size in points, as a style object. Points are print units, so 15 pt prints as 15 pt whatever the screen.

```js
export default function PosterCell({ sizeKey, texts, shopLink, shopQr, joinQr, parts }) {
  const cfg = posterSize(sizeKey);
  const [w, h] = cfg.cellMm;
  const has = (line) => cfg.lines.includes(line);

  return (
    // The copy is exactly its paper size. overflow-hidden: nothing can spill onto the next copy. breakInside avoid: a copy is never split across two pages.
    <div className="relative flex flex-col overflow-hidden bg-white text-center text-brand-navy" style={{ width: `${w}mm`, height: `${h}mm`, breakInside: 'avoid' }}>
      {/* The thin orange bar along the top, the same orange as the website. */}
      {cfg.barMm > 0 && <div className="shrink-0 bg-brand-orange" style={{ height: `${cfg.barMm}mm` }} />}

      {/* The brand strip: the real Rahisisha logo (it already carries the name and .com) centred at the top, on every poster of a plan that cannot hide it. */}
      {parts.strip && (
        <div className="flex shrink-0 items-center justify-center border-b border-gray-200 py-[2.5mm]">
          <BrandLogo variant="lockup" height={cfg.stripLogoPx} />
        </div>
      )}

      {/* Shop name, and the "open 24 hours" line when this size has it. */}
      <div className="shrink-0 px-[6mm] pt-[5mm]">
        <h2 className="font-display font-bold leading-tight" style={pt(titlePt(sizeKey, texts.title))}>{texts.title}</h2>
        {has('tagline') && <p className="mt-[1.5mm] font-semibold text-brand-orange" style={pt(cfg.pt.body)}>{texts.tagline}</p>}
      </div>

      {/* The middle: the big shop code, then the words under it. flex-1 + centre keeps the code in the middle whatever the paper size. */}
      <div className="flex flex-1 flex-col items-center justify-center px-[6mm]">
        <QrCode qr={shopQr} mm={cfg.qrMm} label={`Scan to open ${texts.title}`} />
        {has('scan') && <p className="mt-[3mm] font-semibold" style={pt(cfg.pt.body)}>{texts.scan}</p>}
        {has('link') && <p className="mt-[1.5mm] break-all text-gray-600" style={pt(cfg.pt.small)}>{shopLink}</p>}
      </div>

      {/* The navy band. White logo tile, one sentence about Rahisisha Biashara, and the small join code. Only when this size has room and the branding is on. */}
      {parts.band && joinQr && (
        <div className="flex shrink-0 items-center gap-[4mm] bg-brand-navy px-[6mm] py-[4mm] text-left text-white">
          <div className="min-w-0 flex-1">
            <span className="inline-flex rounded bg-white px-[2mm] py-[1mm]">
              <BrandLogo variant="lockup" height={cfg.logoPx} />
            </span>
            <p className="mt-[2mm] leading-snug" style={pt(cfg.pt.band)}>{texts.joinLine}</p>
          </div>
          <span className="inline-flex shrink-0 rounded bg-white p-[1.5mm]">
            <QrCode qr={joinQr} mm={cfg.bandQrMm} label="Scan to join Rahisisha Biashara" />
          </span>
        </div>
      )}

      {/* The last line of the paper: Powered by Rahisisha Biashara. */}
      {parts.poweredBy && <p className="shrink-0 py-[2mm] font-medium text-gray-500" style={pt(cfg.pt.small)}>{texts.poweredBy}</p>}
    </div>
  );
}
```

PosterCell = ONE printed copy: an A4 poster, one A6 card, or one sticker. The size decides everything through the table in posterView.js.   sizeKey  = 'poster', 'card' or 'sticker'.   texts    = the words (from posterTexts).   shopLink = the shop address as printed, without https:// (from displayLink).   shopQr   = the drawing of the shop code. joinQr = the drawing of the join code, or null when there is no band.   parts    = which Rahisisha parts to print: { strip, band, poweredBy } (from posterParts). All three are false when a premium shop hid the branding.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the band is missing. Cause: the size is a sticker, a premium shop hid the branding, or joinQr is null. Fix: check posterParts and the plan.

  Symptom: text is cut off on a card. Cause: a very long shop name. Fix: titlePt shrinks it; check its steps.

  Symptom: the logo looks squashed. Cause: BrandLogo sizes come from brandLogo.js. Fix: do not set a width here.

  Symptom: Tailwind classes such as px-[6mm] do nothing. Cause: they were built by joining strings. Fix: write them in full.

---

## If you only read this part

- **Why This File Exists:**   This draws ONE printed copy. One component serves the A4 poster, the A6 card and the sticker, because everything that differs (size, QR size, font sizes, which lines show, whether there is a band) comes from the table in posterView.js. There is no PosterA4, PosterCard and PosterSticker.   Real life: Mama Njeri prints cards. This same component draws one card, and the sheet repeats it four times.
- **What It Solves:**   Real life: a long name like 'Mama Njeri Fashions and Beauty Supplies' still fits because titlePt shrinks it. A sticker prints only the code and the name because its lines list is empty. A premium shop that switches the branding off gets a clean poster: its name, code and link only.
- **How To Use:**   1. Build the pieces on the server: texts = posterTexts(shop.name); shopQr = qrPath(shop.url); parts = posterParts(size, brandingOn(shop.plan, brand)).   2. <PosterCell sizeKey="poster" texts={texts} shopLink={displayLink(shop.url)} shopQr={shopQr} joinQr={joinQr} parts={parts} />.   3. Do not place it yourself: PosterSheet repeats it for you.
