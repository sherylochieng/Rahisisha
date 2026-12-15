# PlansSection.js

**FILE: apps/web/src/components/site/sell/PlansSection.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/PlansSection.js](../../../../../src/components/site/sell/PlansSection.js) : the code itself.
- [apps/web/docs/src/components/site/sell/PlansSection.md](PlansSection.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. PLANS and COMING_NEXT
- [apps/web/src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : .. the wrapper
- [apps/web/src/components/site/sell/LiftCard.js](../../../../../src/components/site/sell/LiftCard.js) : .. the hover card
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places this section
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks the words and wiring

## WHY THIS FILE EXISTS

Everything is free for now, with what is included, plus an honest Coming next row.

## WHY IMPORTANT

It removes the price worry and shows the direction without promising it as live.

## DANGER

The coming-next items must always say they are not live yet. When real prices arrive (batch 6), change the words in sellContent first.

## WHAT IT SOLVES

Real life: an owner sees "Free while we grow" and signs up without a card.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [PlansSection] -> sellContent words.
  It must never fetch private data or change anything.

## RULES

- Words only from sellContent.
  - Wrapped in SectionShell.
  - Cards are LiftCard.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<PlansSection />

## DECISIONS

Data-driven so the words can change without touching the layout.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: simple and testable. Cost: a new look means editing this file.

## HOW TO USE

Render <PlansSection /> inside the page.

## REUSE IN FUTURE PROJECTS

1. Salon app: same section, salon words.
  2. School fee tracker: same, fee words.
  Copy checklist: file + SectionShell + LiftCard + words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## EXPLAINED PIECE BY PIECE

Reads its block from sellContent and draws a SectionShell with cards.

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  SectionShell now gets line.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import SectionShell from './SectionShell';
import LiftCard from './LiftCard';
import { PLANS, COMING_NEXT } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function PlansSection() {
  return (
    <SectionShell id="plans" tone="white" line title={PLANS.title} sub={PLANS.sub}>
      <LiftCard className="mx-auto max-w-xl ring-2 ring-brand-orange">
        <ul className="space-y-2 text-sm">
          {PLANS.includes.map((line) => (
            <li key={line} className="flex items-start gap-2"><span className="mt-0.5 text-green-600">✓</span><span>{line}</span></li>
          ))}
        </ul>
        <Link href={PLANS.cta.href} className="mt-5 block rounded-lg bg-brand-orange py-3 text-center text-sm font-semibold text-white transition-all hover:bg-brand-orange-dark hover:-translate-y-0.5">{PLANS.cta.label}</Link>
      </LiftCard>

      <div className="mt-12 text-center">
        <h3 className="font-display text-xl font-bold text-brand-navy">{COMING_NEXT.title}</h3>
        <p className="mt-1 text-sm text-gray-500">{COMING_NEXT.sub}</p>
      </div>
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        {COMING_NEXT.items.map((c) => (
          <LiftCard key={c.title} className="border-dashed">
            <span className="inline-block rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-600">Coming soon</span>
            <h4 className="mt-2 font-display font-semibold">{c.title}</h4>
            <p className="mt-1 text-sm text-gray-500">{c.text}</p>
          </LiftCard>
        ))}
      </div>
    </SectionShell>
  );
}
```

PlansSection() -> one big free card, then the three "coming next" cards.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## If you only read this part

- **Why This File Exists:**   Everything is free for now, with what is included, plus an honest Coming next row.
- **What It Solves:**   Real life: an owner sees "Free while we grow" and signs up without a card.
- **How To Use:**   Render <PlansSection /> inside the page.

---

## UPDATE (Week 31 Day 5, plans and billing)

The one big free card is replaced by three plan boxes ([PlanBoxes.md](PlanBoxes.md): Duka, Biashara, Pro with a Monthly / 6 months switch), under an amber banner that says every plan is free while we test (`PLANS.banner`). The old tick list moved into a smaller card called Every plan includes, and the Coming next row is unchanged. The unused `Link` import was removed, because the button now lives in PlanBoxes. The words come from [sellContent.md](../../../lib/sellContent.md); the prices come from [plansView.md](../../../lib/plansView.md). Tests: [plansLayout.test.md](../../../../tests/plansLayout.test.md).

---

## UPDATE (Week 31 Day 5, DRY: one shared look)

The amber free-while-testing line now uses `THEME.notice` (with only the centring and width added here) instead of a copy of its classes.
