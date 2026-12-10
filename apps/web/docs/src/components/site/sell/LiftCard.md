# LiftCard.js

**FILE: apps/web/src/components/site/sell/LiftCard.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/LiftCard.js](../../../../../src/components/site/sell/LiftCard.js) : the code itself.
- [apps/web/docs/src/components/site/sell/LiftCard.md](LiftCard.md) : .. the guide for this file
- [apps/web/src/components/site/sell/ProblemsSection.js](../../../../../src/components/site/sell/ProblemsSection.js) : and other sections  .. use it
- [apps/web/src/components/site/Card.js](../../../../../src/components/site/Card.js) : .. the older, larger card used elsewhere

## WHY THIS FILE EXISTS

One card with the lively hover (lift, tilt, orange edge, soft glow) used by every section.

## WHY IMPORTANT

The hover is what makes the page feel alive. Writing it once keeps it identical everywhere.

## DANGER

Only transform and shadow animate, so it stays smooth. On a phone there is no hover, so active: gives the press feedback.

## WHAT IT SOLVES

Real life: you move the mouse over a card and it rises slightly; on a phone it shrinks a little when tapped.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sections -> [LiftCard].
  It must never fetch private data or change anything.

## RULES

- Always white with a light border.
  - Extra classes go through className.

## WHY IT IS USED

Used by Section files.

## PRACTICAL EXAMPLE

<LiftCard className="text-center">...</LiftCard>

## DECISIONS

A new card, not an edit of Card.js, because Card.js has a different padded icon layout used by other pages.

## WHERE USED

Section files.

## TRADEOFFS

Gain: one hover look. Cost: two card components exist (this one is compact).

## HOW TO USE

Wrap any content in <LiftCard>.

## REUSE IN FUTURE PROJECTS

1. Salon app: service cards.
  2. School fee tracker: feature cards.
  Copy checklist: file only. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: no hover. Cause: hover classes not scanned by Tailwind (card file must be under src/components).

## EXPLAINED PIECE BY PIECE

One div with the full class string written whole so Tailwind can see it.

UPDATE (Week 31 Day 5, calmer story, no hover shadows, white and grey)
  The hover no longer adds a shadow; it still lifts, tilts and gets an orange edge.
LiftCard({ children, className }) -> a white rounded card that lifts, tilts a little and gets an orange edge on hover (and when pressed on a phone).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export default function LiftCard({ children, className = '' }) {
  return (
    <div className={`rounded-2xl bg-white p-5 text-brand-navy border border-gray-100 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:-rotate-1 hover:border-brand-orange active:scale-[0.98] ${className}`}>
      {children}
    </div>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: no hover. Cause: hover classes not scanned by Tailwind (card file must be under src/components).

## If you only read this part

- **Why This File Exists:**   One card with the lively hover (lift, tilt, orange edge, soft glow) used by every section.
- **What It Solves:**   Real life: you move the mouse over a card and it rises slightly; on a phone it shrinks a little when tapped.
- **How To Use:**   Wrap any content in <LiftCard>.
