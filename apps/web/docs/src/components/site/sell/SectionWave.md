# SectionWave.js

**FILE: apps/web/src/components/site/sell/SectionWave.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/SectionWave.js](../../../../../src/components/site/sell/SectionWave.js) : the code itself.
- [apps/web/docs/src/components/site/sell/SectionWave.md](SectionWave.md) : .. the guide for this file
- [apps/web/src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : .. draws it at the top of a section
- [apps/web/src/components/site/sell/CtaStrip.js](../../../../../src/components/site/sell/CtaStrip.js) : .. and at the top of the call to action strip
- [apps/web/src/components/site/sell/CtaBand.js](../../../../../src/components/site/sell/CtaBand.js) : .. and the closing band
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks the page uses waves between colour changes

## WHY THIS FILE EXISTS

The soft wave that separates a white section from a navy or orange one.

## WHY IMPORTANT

You asked for a clear break from section to section. Where the colour changes a wave makes the change obvious and pleasant; where it does not, a thin line and a numbered label do the job.

## DANGER

A wave painted in the wrong colour looks like a stray stripe. Always pass the colour of the section above.

## WHAT IT SOLVES

Real life: after the navy problems section, a white wave dips in, so the visitor feels the page has moved on to the answer.

## SYSTEM DESIGN PRINCIPLE

DRY, composition.

## SYSTEM DESIGN

Layer: component.
  Flow: SectionShell / CtaStrip / CtaBand -> [SectionWave] -> one SVG path.
  It must never fetch private data or change anything.

## RULES

- Decorative only (aria-hidden).\n- Colour = the section above.\n- Three colours: white, navy, orange.

## WHY IT IS USED

Used by SectionShell.js, CtaStrip.js, CtaBand.js.

## PRACTICAL EXAMPLE

<SectionWave color="navy" />

## DECISIONS

One shared wave instead of the same SVG pasted in three files (DRY).

## WHERE USED

SectionShell.js, CtaStrip.js, CtaBand.js.

## TRADEOFFS

Gain: one place for the curve. Cost: a new colour needs a new entry in FILL.

## HOW TO USE

Place it as the first child of a section and pass the colour of the section above.

## REUSE IN FUTURE PROJECTS

1. Salon app: a wave between the hero and the services list.
  2. School fee tracker: a wave above the footer.
  Copy checklist: file only. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: a stripe of the wrong colour. Cause: the colour passed is not the section above. Symptom: no colour at all. Cause: the class string was built from pieces and Tailwind did not see it.

## EXPLAINED PIECE BY PIECE

FILL maps a name to a Tailwind fill class; the svg draws one curved shape that fills the top of the section.
FILL maps a colour name to the full Tailwind class, written whole so Tailwind can see it.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
const FILL = {
  white: 'fill-white',
  navy: 'fill-brand-navy',
  orange: 'fill-brand-orange',
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function SectionWave({ color = 'white' }) {
  return (
    <svg viewBox="0 0 1440 40" preserveAspectRatio="none" className={`block h-6 w-full md:h-9 ${FILL[color] || FILL.white}`} aria-hidden="true">
      <path d="M0 0H1440V14C1200 40 960 -8 720 16C480 40 240 -6 0 18Z" />
    </svg>
  );
}
```

SectionWave({ color }) -> a soft wave across the top of a section, painted in the colour of the section ABOVE it. The section's own colour shows underneath, so the two colours meet in a curve instead of a hard line. An unknown colour falls back to white.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a stripe of the wrong colour. Cause: the colour passed is not the section above. Symptom: no colour at all. Cause: the class string was built from pieces and Tailwind did not see it.

## If you only read this part

- **Why This File Exists:**   The soft wave that separates a white section from a navy or orange one.
- **What It Solves:**   Real life: after the navy problems section, a white wave dips in, so the visitor feels the page has moved on to the answer.
- **How To Use:**   Place it as the first child of a section and pass the colour of the section above.
