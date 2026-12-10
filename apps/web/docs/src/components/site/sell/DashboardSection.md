# DashboardSection.js

**FILE: apps/web/src/components/site/sell/DashboardSection.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/DashboardSection.js](../../../../../src/components/site/sell/DashboardSection.js) : the code itself.
- [apps/web/docs/src/components/site/sell/DashboardSection.md](DashboardSection.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. DASHBOARD
- [apps/web/src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : .. the wrapper
- [apps/web/src/components/site/sell/LiftCard.js](../../../../../src/components/site/sell/LiftCard.js) : .. the hover card
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places this section
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks the words and wiring

## WHY THIS FILE EXISTS

Four dashboard tiles, each with the benefit under it, labelled as sample numbers.

## WHY IMPORTANT

It shows how the dashboard helps, in the owner's own terms.

## DANGER

The numbers are samples and the note says so. Never present them as real results.

## WHAT IT SOLVES

Real life: an owner sees "Profit" and "Orders to pack" and understands what she would check each morning.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [DashboardSection] -> sellContent words.
  It must never fetch private data or change anything.

## RULES

- Words only from sellContent.
  - Wrapped in SectionShell.
  - Cards are LiftCard.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<DashboardSection />

## DECISIONS

Data-driven so the words can change without touching the layout.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: simple and testable. Cost: a new look means editing this file.

## HOW TO USE

Render <DashboardSection /> inside the page.

## REUSE IN FUTURE PROJECTS

1. Salon app: same section, salon words.
  2. School fee tracker: same, fee words.
  Copy checklist: file + SectionShell + LiftCard + words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## EXPLAINED PIECE BY PIECE

Reads its block from sellContent and draws a SectionShell with cards.

UPDATE (Week 31 Day 5, white-and-blue redesign)
  Now a navy-blue section with the four tiles held inside one large CurvedCard (cream).

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  SectionShell now gets topWave="orange" (orange section above it).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import SectionShell from './SectionShell';
import LiftCard from './LiftCard';
import CurvedCard from './CurvedCard';
import { DASHBOARD } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function DashboardSection() {
  return (
    <SectionShell id="dashboard" tone="navy" topWave="orange" title={DASHBOARD.title} sub={DASHBOARD.sub}>
      <CurvedCard tone="white">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {DASHBOARD.tiles.map((t) => (
            <LiftCard key={t.label} className="text-center">
              <p className="text-xs text-gray-500">{t.label}</p>
              <p className="my-1 font-display text-2xl font-bold text-brand-navy">{t.value}</p>
              <p className="text-sm font-medium text-brand-orange">{t.benefit}</p>
            </LiftCard>
          ))}
        </div>
      </CurvedCard>
      <p className="mt-3 text-center text-xs text-gray-400">{DASHBOARD.note}</p>
    </SectionShell>
  );
}
```

DashboardSection() -> a navy (blue) section with one large curved white card holding the four tiles: label, a big sample number, and what it helps with.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## If you only read this part

- **Why This File Exists:**   Four dashboard tiles, each with the benefit under it, labelled as sample numbers.
- **What It Solves:**   Real life: an owner sees "Profit" and "Orders to pack" and understands what she would check each morning.
- **How To Use:**   Render <DashboardSection /> inside the page.
