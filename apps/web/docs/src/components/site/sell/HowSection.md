# HowSection.js

**FILE: apps/web/src/components/site/sell/HowSection.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/HowSection.js](../../../../../src/components/site/sell/HowSection.js) : the code itself.
- [apps/web/docs/src/components/site/sell/HowSection.md](HowSection.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. HOW
- [apps/web/src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : .. the wrapper
- [apps/web/src/components/site/sell/LiftCard.js](../../../../../src/components/site/sell/LiftCard.js) : .. the hover card
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places this section
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks the words and wiring

## WHY THIS FILE EXISTS

Three numbered steps from sign up to first order.

## WHY IMPORTANT

It tells a hesitant owner that this is easy.

## DANGER

Keep it to three steps; more feels hard.

## WHAT IT SOLVES

Real life: Baraka sees "Create, Share, Run" and decides it is doable.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [HowSection] -> sellContent words.
  It must never fetch private data or change anything.

## RULES

- Words only from sellContent.
  - Wrapped in SectionShell.
  - Cards are LiftCard.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<HowSection />

## DECISIONS

Data-driven so the words can change without touching the layout.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: simple and testable. Cost: a new look means editing this file.

## HOW TO USE

Render <HowSection /> inside the page.

## REUSE IN FUTURE PROJECTS

1. Salon app: same section, salon words.
  2. School fee tracker: same, fee words.
  Copy checklist: file + SectionShell + LiftCard + words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## EXPLAINED PIECE BY PIECE

Reads its block from sellContent and draws a SectionShell with cards.

UPDATE (Week 31 Day 5, white-and-blue redesign)
  Now on a white section, with the three steps held inside one large CurvedCard (cream).

UPDATE (Week 31 Day 5, before / after / thank you, icons, orange sections)
  The big curved card is now orange; each step has an orange icon badge and a small Step n label instead of the number circle.

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  SectionShell now gets line (a thin line between white sections).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import SectionShell from './SectionShell';
import LiftCard from './LiftCard';
import CurvedCard from './CurvedCard';
import SellIcon from './SellIcon';
import { HOW } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function HowSection() {
  return (
    <SectionShell id="how" tone="white" line title={HOW.title} sub={HOW.sub}>
      <CurvedCard tone="orange">
        <div className="grid gap-5 md:grid-cols-3">
          {HOW.steps.map((s) => (
            <LiftCard key={s.n} className="text-center">
              {/* An icon for the step, then a small "Step n" label so the order is still clear. */}
              <div className="mx-auto mb-2 w-fit"><SellIcon name={s.icon} size={52} /></div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-orange">Step {s.n}</p>
              <h3 className="font-display font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-gray-500">{s.text}</p>
            </LiftCard>
          ))}
        </div>
      </CurvedCard>
    </SectionShell>
  );
}
```

HowSection() -> the three steps, each with a big orange number, held together inside one large curved orange card on a white section. id="how" is where the menu's "How it works" jumps to.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## If you only read this part

- **Why This File Exists:**   Three numbered steps from sign up to first order.
- **What It Solves:**   Real life: Baraka sees "Create, Share, Run" and decides it is doable.
- **How To Use:**   Render <HowSection /> inside the page.
