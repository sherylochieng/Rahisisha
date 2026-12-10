# CtaBand.js

**FILE: apps/web/src/components/site/sell/CtaBand.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/CtaBand.js](../../../../../src/components/site/sell/CtaBand.js) : the code itself.
- [apps/web/docs/src/components/site/sell/CtaBand.md](CtaBand.md) : .. the guide for this file
- [apps/web/src/components/site/sell/SectionWave.js](../../../../../src/components/site/sell/SectionWave.js) : .. the wave at the top (added)
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. FINAL_CTA
- [apps/web/src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : .. the wrapper
- [apps/web/src/components/site/sell/LiftCard.js](../../../../../src/components/site/sell/LiftCard.js) : .. the hover card
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places this section
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks the words and wiring

## WHY THIS FILE EXISTS

A navy band at the bottom with one clear button.

## WHY IMPORTANT

After reading, the visitor needs one obvious thing to do.

## DANGER

Keep one button only (Start free), so the choice is easy.

## WHAT IT SOLVES

Real life: she reaches the bottom convinced and taps Start free.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [CtaBand] -> sellContent words.
  It must never fetch private data or change anything.

## RULES

- Words only from sellContent.
  - Wrapped in SectionShell.
  - Cards are LiftCard.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<CtaBand />

## DECISIONS

Data-driven so the words can change without touching the layout.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: simple and testable. Cost: a new look means editing this file.

## HOW TO USE

Render <CtaBand /> inside the page.

## REUSE IN FUTURE PROJECTS

1. Salon app: same section, salon words.
  2. School fee tracker: same, fee words.
  Copy checklist: file + SectionShell + LiftCard + words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## EXPLAINED PIECE BY PIECE

Reads its block from sellContent and draws a SectionShell with cards.

UPDATE (Week 31 Day 5, sign in card and wave)
  Added a white wave across the top and a small white card "Already selling with us? Sign in" under the Start free button (CTA.returning in sellContent). The title, text and Start free button are unchanged.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import SectionWave from './SectionWave';
import { FINAL_CTA, CTA } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function CtaBand() {
  return (
    <section className="bg-brand-navy">
      <SectionWave color="white" />
      <div className="px-6 pb-16 pt-10 text-center">
        <h2 className="mx-auto max-w-2xl font-display text-3xl font-bold text-white md:text-4xl">{FINAL_CTA.title}</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-gray-400">{FINAL_CTA.sub}</p>
        <Link href={FINAL_CTA.cta.href} className="mt-8 inline-block rounded-lg bg-brand-orange px-8 py-3.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-orange-dark">{FINAL_CTA.cta.label}</Link>
        {/* Owners who already have an account get their own door, so they do not hunt for it. */}
        <div className="mx-auto mt-10 flex max-w-md items-center justify-between gap-4 rounded-2xl bg-white px-5 py-4 text-left">
          <p className="font-display text-sm font-semibold text-brand-navy">{CTA.returning.title}</p>
          <Link href={CTA.returning.href} className="shrink-0 rounded-lg border border-brand-navy px-5 py-2 text-sm font-semibold text-brand-navy transition-colors hover:bg-brand-navy hover:text-white active:scale-95">{CTA.returning.button}</Link>
        </div>
      </div>
    </section>
  );
}
```

CtaBand() -> the closing navy band: the big question, the Start free button, and a small white card for owners who already have an account ("Already selling with us? Sign in"). A white wave across the top joins it to the white section above.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## If you only read this part

- **Why This File Exists:**   A navy band at the bottom with one clear button.
- **What It Solves:**   Real life: she reaches the bottom convinced and taps Start free.
- **How To Use:**   Render <CtaBand /> inside the page.
