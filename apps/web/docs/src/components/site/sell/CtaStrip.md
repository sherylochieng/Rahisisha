# CtaStrip.js

**FILE: apps/web/src/components/site/sell/CtaStrip.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/CtaStrip.js](../../../../../src/components/site/sell/CtaStrip.js) : the code itself.
- [apps/web/docs/src/components/site/sell/CtaStrip.md](CtaStrip.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. CTA.afterProblems and CTA.afterHow
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places it twice
- [apps/web/src/components/site/sell/SectionWave.js](../../../../../src/components/site/sell/SectionWave.js) : .. the wave above it
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks every call to action goes to signup or login

## WHY THIS FILE EXISTS

A short call to action placed after the problems and after How it works: a question, a line, and an orange button to sign up.

## WHY IMPORTANT

A visitor who has just recognised her own problem should meet a button at that moment, not only at the top and the bottom of a long page.

## DANGER

A button that goes nowhere loses a signup. The test checks every CTA link is /signup or /login.

## WHAT IT SOLVES

Real life: after Sound like you? the owner taps Open my website and lands on signup.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [CtaStrip] -> sellContent CTA -> /signup.
  It must never fetch private data or change anything.

## RULES

- One button.\n- Words only from CTA.\n- Optional wave above it.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<CtaStrip cta={CTA.afterProblems} topWave="navy" />

## DECISIONS

A tiny component fed by data, so both strips share one design (DRY).

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: consistent, easy to reword. Cost: two strips with the same shape can feel repetitive, so the words differ.

## HOW TO USE

Pass a cta object from sellContent and, when the section above is navy or orange, topWave.

## REUSE IN FUTURE PROJECTS

1. Salon app: Ready for a fresh cut? Book now.
  2. School fee tracker: Tired of paper receipts? Try it free.
  Copy checklist: file + SectionWave + the CTA words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: button missing. Cause: cta prop undefined. Symptom: wave in the wrong colour. Cause: topWave not the colour of the section above.

## EXPLAINED PIECE BY PIECE

A white band with an optional wave, a heading, a line of text and one link styled as a button.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import SectionWave from './SectionWave';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function CtaStrip({ cta, topWave }) {
  return (
    <div className="bg-white">
      {topWave && <SectionWave color={topWave} />}
      <div className="mx-auto max-w-3xl px-6 py-10 text-center">
        <h3 className="font-display text-2xl font-bold text-brand-navy">{cta.title}</h3>
        <p className="mt-1 text-sm text-gray-500">{cta.text}</p>
        <Link href={cta.href} className="mt-5 inline-block rounded-lg bg-brand-orange px-8 py-3.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-orange-dark active:scale-95">{cta.button}</Link>
      </div>
    </div>
  );
}
```

CtaStrip({ cta, topWave }) -> a short white call to action: a question, one line, and one orange button. cta = { title, text, button, href } from sellContent CTA. topWave = the colour of the section above, when it is navy or orange (adds the wave).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: button missing. Cause: cta prop undefined. Symptom: wave in the wrong colour. Cause: topWave not the colour of the section above.

## If you only read this part

- **Why This File Exists:**   A short call to action placed after the problems and after How it works: a question, a line, and an orange button to sign up.
- **What It Solves:**   Real life: after Sound like you? the owner taps Open my website and lands on signup.
- **How To Use:**   Pass a cta object from sellContent and, when the section above is navy or orange, topWave.
