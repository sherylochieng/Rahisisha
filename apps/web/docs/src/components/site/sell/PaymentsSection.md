# PaymentsSection.js

**FILE: apps/web/src/components/site/sell/PaymentsSection.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/PaymentsSection.js](../../../../../src/components/site/sell/PaymentsSection.js) : the code itself.
- [apps/web/docs/src/components/site/sell/PaymentsSection.md](PaymentsSection.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. PAYMENTS
- [apps/web/src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : .. the wrapper
- [apps/web/src/components/site/sell/LiftCard.js](../../../../../src/components/site/sell/LiftCard.js) : .. the hover card
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places this section
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks the words and wiring

## WHY THIS FILE EXISTS

Two cards side by side: manual payment works today, automatic payment is coming soon.

## WHY IMPORTANT

Owners must know exactly how they get paid and what they need.

## DANGER

Automatic must stay labelled Coming soon until it is built (batch 5). Never remove the label early.

## WHAT IT SOLVES

Real life: an owner sees she can start today with her till number and upgrade later.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [PaymentsSection] -> sellContent words.
  It must never fetch private data or change anything.

## RULES

- Words only from sellContent.
  - Wrapped in SectionShell.
  - Cards are LiftCard.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<PaymentsSection />

## DECISIONS

Data-driven so the words can change without touching the layout.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: simple and testable. Cost: a new look means editing this file.

## HOW TO USE

Render <PaymentsSection /> inside the page.

## REUSE IN FUTURE PROJECTS

1. Salon app: same section, salon words.
  2. School fee tracker: same, fee words.
  Copy checklist: file + SectionShell + LiftCard + words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## EXPLAINED PIECE BY PIECE

Reads its block from sellContent and draws a SectionShell with cards.

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  SectionShell now gets topWave="navy" (navy section above it).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import SectionShell from './SectionShell';
import LiftCard from './LiftCard';
import { PAYMENTS } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function PaymentsSection() {
  const cards = [
    { ...PAYMENTS.manual, live: true },
    { ...PAYMENTS.automatic, live: false },
  ];
  return (
    <SectionShell id="payments" tone="white" topWave="navy" title={PAYMENTS.title} sub={PAYMENTS.sub}>
      <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
        {cards.map((c) => (
          <LiftCard key={c.title} className={c.live ? 'ring-2 ring-brand-orange' : ''}>
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${c.live ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{c.tag}</span>
            <h3 className="mt-2 font-display font-semibold">{c.title}</h3>
            <p className="mt-1 text-sm text-gray-500">{c.text}</p>
            <p className="mt-3 rounded-lg bg-gray-50 p-2.5 text-xs text-brand-navy">{c.need}</p>
          </LiftCard>
        ))}
      </div>
    </SectionShell>
  );
}
```

PaymentsSection() -> two cards. The manual card has an orange frame because it is the one that works today.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## If you only read this part

- **Why This File Exists:**   Two cards side by side: manual payment works today, automatic payment is coming soon.
- **What It Solves:**   Real life: an owner sees she can start today with her till number and upgrade later.
- **How To Use:**   Render <PaymentsSection /> inside the page.
