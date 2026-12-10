# ProblemsSection.js

**FILE: apps/web/src/components/site/sell/ProblemsSection.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/ProblemsSection.js](../../../../../src/components/site/sell/ProblemsSection.js) : the code itself.
- [apps/web/docs/src/components/site/sell/ProblemsSection.md](ProblemsSection.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. PROBLEMS
- [apps/web/src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : .. the wrapper
- [apps/web/src/components/site/sell/LiftCard.js](../../../../../src/components/site/sell/LiftCard.js) : .. the hover card
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places this section
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks the words and wiring
- [apps/web/src/components/site/cartoons.js](../../../../../src/components/site/cartoons.js) : .. ProblemIcon

## WHY THIS FILE EXISTS

The navy-blue "Running a business alone is hard" section: four problems, each with its Rahisisha answer.

## WHY IMPORTANT

It makes the visitor nod: "that is me". That is the hook.

## DANGER

Do not turn this into claims about features that are not built; each answer must match something that works today.

## WHAT IT SOLVES

Real life: a shop owner reads "Lost in the chats" and sees her own day.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [ProblemsSection] -> sellContent words.
  It must never fetch private data or change anything.

## RULES

- Words only from sellContent.
  - Wrapped in SectionShell.
  - Cards are LiftCard.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<ProblemsSection />

## DECISIONS

Data-driven so the words can change without touching the layout.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: simple and testable. Cost: a new look means editing this file.

## HOW TO USE

Render <ProblemsSection /> inside the page.

## REUSE IN FUTURE PROJECTS

1. Salon app: same section, salon words.
  2. School fee tracker: same, fee words.
  Copy checklist: file + SectionShell + LiftCard + words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## EXPLAINED PIECE BY PIECE

Reads its block from sellContent and draws a SectionShell with cards.

UPDATE (Week 31 Day 5, white-and-blue redesign)
  Changed from an orange section to the navy-blue theme section, and each card now has a PhotoSlot on top (cartoon until a photo path is set in sellContent).

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  SectionShell now gets topWave="white" (a soft wave where white meets navy).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import SectionShell from './SectionShell';
import LiftCard from './LiftCard';
import PhotoSlot from './PhotoSlot';
import { ProblemIcon } from '../cartoons';
import { PROBLEMS } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function ProblemsSection() {
  return (
    <SectionShell id="problems" tone="navy" topWave="white" title={PROBLEMS.title} sub={PROBLEMS.sub}>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PROBLEMS.items.map((p) => (
          <LiftCard key={p.title}>
            <PhotoSlot photo={p.photo} alt={p.title} fallback={<ProblemIcon name={p.icon} size={72} />} />
            <h3 className="mt-3 font-display font-semibold text-base">{p.title}</h3>
            <p className="mt-1 text-sm text-gray-500">{p.problem}</p>
            <p className="mt-3 border-t border-orange-100 pt-3 text-sm font-medium text-brand-orange"><span className="font-semibold">Rahisisha:</span> {p.answer}</p>
          </LiftCard>
        ))}
      </div>
    </SectionShell>
  );
}
```

ProblemsSection() -> navy (blue) section, four cards. Each has a photo slot on top (a cartoon until you add a photo), the problem, then "Rahisisha:" the answer.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## If you only read this part

- **Why This File Exists:**   The navy-blue "Running a business alone is hard" section: four problems, each with its Rahisisha answer.
- **What It Solves:**   Real life: a shop owner reads "Lost in the chats" and sees her own day.
- **How To Use:**   Render <ProblemsSection /> inside the page.
