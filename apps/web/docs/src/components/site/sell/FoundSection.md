# FoundSection.js

**FILE: apps/web/src/components/site/sell/FoundSection.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/FoundSection.js](../../../../../src/components/site/sell/FoundSection.js) : the code itself.
- [apps/web/docs/src/components/site/sell/FoundSection.md](FoundSection.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. FOUND
- [apps/web/src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : .. the wrapper
- [apps/web/src/components/site/sell/LiftCard.js](../../../../../src/components/site/sell/LiftCard.js) : .. the hover card
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places this section
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks the words and wiring

## WHY THIS FILE EXISTS

Three cards: found by town, reachable anywhere, trusted by a verified badge.

## WHY IMPORTANT

Owners want to be discovered, not just have a page.

## DANGER

Never promise GPS or worldwide payments; the words say "by town" and "any phone".

## WHAT IT SOLVES

Real life: a buyer in Kisumu searches the marketplace for dresses in her town and finds yours.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [FoundSection] -> sellContent words.
  It must never fetch private data or change anything.

## RULES

- Words only from sellContent.
  - Wrapped in SectionShell.
  - Cards are LiftCard.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<FoundSection />

## DECISIONS

Data-driven so the words can change without touching the layout.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: simple and testable. Cost: a new look means editing this file.

## HOW TO USE

Render <FoundSection /> inside the page.

## REUSE IN FUTURE PROJECTS

1. Salon app: same section, salon words.
  2. School fee tracker: same, fee words.
  Copy checklist: file + SectionShell + LiftCard + words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## EXPLAINED PIECE BY PIECE

Reads its block from sellContent and draws a SectionShell with cards.

UPDATE (Week 31 Day 5, white-and-blue redesign)
  Now on a orange section with the three cards inside one large CurvedCard (cream). Payments and FAQ also moved to white so white dominates the page.

UPDATE (Week 31 Day 5, before / after / thank you, icons, orange sections)
  The whole section is now orange; the light-grey curved card and white small cards stay. Each card has an icon (pin, globe, shield) instead of a coloured dot.

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  SectionShell now gets topWave="white".

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import SectionShell from './SectionShell';
import LiftCard from './LiftCard';
import CurvedCard from './CurvedCard';
import SellIcon from './SellIcon';
import { FOUND } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function FoundSection() {
  return (
    <SectionShell id="found" tone="orange" topWave="white" title={FOUND.title}>
      <CurvedCard tone="grey">
        <div className="grid gap-5 md:grid-cols-3">
          {FOUND.items.map((f) => (
            <LiftCard key={f.title}>
              <div className="mb-3"><SellIcon name={f.icon} /></div>
              <h3 className="font-display font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-gray-500">{f.text}</p>
            </LiftCard>
          ))}
        </div>
      </CurvedCard>
    </SectionShell>
  );
}
```

FoundSection() -> an orange section; the three cards keep their light-grey curved card and white small cards, each with an icon (pin, globe, shield).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## If you only read this part

- **Why This File Exists:**   Three cards: found by town, reachable anywhere, trusted by a verified badge.
- **What It Solves:**   Real life: a buyer in Kisumu searches the marketplace for dresses in her town and finds yours.
- **How To Use:**   Render <FoundSection /> inside the page.
