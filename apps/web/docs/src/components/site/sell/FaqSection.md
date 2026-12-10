# FaqSection.js

**FILE: apps/web/src/components/site/sell/FaqSection.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/FaqSection.js](../../../../../src/components/site/sell/FaqSection.js) : the code itself.
- [apps/web/docs/src/components/site/sell/FaqSection.md](FaqSection.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. FAQ
- [apps/web/src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : .. the wrapper
- [apps/web/src/components/site/sell/LiftCard.js](../../../../../src/components/site/sell/LiftCard.js) : .. the hover card
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places this section
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks the words and wiring

## WHY THIS FILE EXISTS

Five questions that open and close, so visitors get their answer without leaving the page.

## WHY IMPORTANT

A hesitant owner often just needs one answer to say yes.

## DANGER

Answers must stay true; if a plan or payment rule changes, change sellContent.

## WHAT IT SOLVES

Real life: she opens "How do my customers pay?" and reads the till, paybill or number answer.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [FaqSection] -> sellContent words.
  It must never fetch private data or change anything.

## RULES

- Words only from sellContent.
  - Wrapped in SectionShell.
  - Cards are LiftCard.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<FaqSection />

## DECISIONS

Data-driven so the words can change without touching the layout.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: simple and testable. Cost: a new look means editing this file.

## HOW TO USE

Render <FaqSection /> inside the page.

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
import SectionShell from './SectionShell';
import { FAQ } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function FaqSection() {
  return (
    <SectionShell id="faq" tone="white" line title={FAQ.title}>
      <div className="mx-auto max-w-2xl space-y-3">
        {FAQ.items.map((f) => (
          <details key={f.q} className="group rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5 open:ring-brand-orange">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-brand-navy">
              {f.q}
              <span className="text-brand-orange transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm text-gray-600">{f.a}</p>
          </details>
        ))}
      </div>
    </SectionShell>
  );
}
```

FaqSection() -> each question is a native <details> element: it opens on tap and needs no JavaScript.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## If you only read this part

- **Why This File Exists:**   Five questions that open and close, so visitors get their answer without leaving the page.
- **What It Solves:**   Real life: she opens "How do my customers pay?" and reads the till, paybill or number answer.
- **How To Use:**   Render <FaqSection /> inside the page.
