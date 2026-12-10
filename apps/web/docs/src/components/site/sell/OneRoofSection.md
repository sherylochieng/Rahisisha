# OneRoofSection.js

**FILE: apps/web/src/components/site/sell/OneRoofSection.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/OneRoofSection.js](../../../../../src/components/site/sell/OneRoofSection.js) : the code itself.
- [apps/web/docs/src/components/site/sell/OneRoofSection.md](OneRoofSection.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. ONE_ROOF
- [apps/web/src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : .. the wrapper
- [apps/web/src/components/site/sell/LiftCard.js](../../../../../src/components/site/sell/LiftCard.js) : .. the hover card
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places this section
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks the words and wiring

## WHY THIS FILE EXISTS

A mock of the customer view: every item with its price, plus the contact buttons, the town and the opening hours.

## WHY IMPORTANT

It shows the main benefit in one picture: customers see everything without asking.

## DANGER

The shop shown is an example. The note under it says so, so nobody thinks it is a real shop.

## WHAT IT SOLVES

Real life: a customer opens one link and sees all four dresses, the price, where you are and how to call.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [OneRoofSection] -> sellContent words.
  It must never fetch private data or change anything.

## RULES

- Words only from sellContent.
  - Wrapped in SectionShell.
  - Cards are LiftCard.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<OneRoofSection />

## DECISIONS

Data-driven so the words can change without touching the layout.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: simple and testable. Cost: a new look means editing this file.

## HOW TO USE

Render <OneRoofSection /> inside the page.

## REUSE IN FUTURE PROJECTS

1. Salon app: same section, salon words.
  2. School fee tracker: same, fee words.
  Copy checklist: file + SectionShell + LiftCard + words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## EXPLAINED PIECE BY PIECE

Reads its block from sellContent and draws a SectionShell with cards.

UPDATE (Week 31 Day 5, white-and-blue redesign)
  Item pictures now use PhotoSlot, so a real photo shows when item.photo is set; the colour block is the fallback.

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  SectionShell now gets line (a thin line between white sections).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import SectionShell from './SectionShell';
import PhotoSlot from './PhotoSlot';
import { ONE_ROOF } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function OneRoofSection() {
  const shop = ONE_ROOF.shop;
  return (
    <SectionShell id="features" tone="white" line title={ONE_ROOF.title} sub={ONE_ROOF.sub}>
      <div className="mx-auto max-w-2xl rounded-3xl bg-gray-50 p-5 shadow-lg ring-1 ring-black/5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="font-display font-semibold text-brand-navy">{shop.name}</span>
          <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-700">Verified</span>
          <span className="ml-auto text-xs text-gray-500">{shop.town}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {shop.items.map((item) => (
            <div key={item.name} className="rounded-xl bg-white p-2 text-center text-xs transition-all duration-300 hover:-translate-y-1 active:scale-95">
              {/* A photo of the item when one is set; otherwise the soft colour block. Same height either way. */}
              <div className="mb-2"><PhotoSlot photo={item.photo} alt={item.name} heightClass="h-20" fallback={<div className="h-full w-full" style={{ backgroundColor: item.color }} />} /></div>
              <p className="text-brand-navy">{item.name}</p>
              <p className="font-semibold text-brand-orange">{item.price}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {shop.buttons.map((b) => (
            <span key={b} className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-brand-navy">{b}</span>
          ))}
          <span className="ml-auto text-xs text-gray-500">{shop.hours}</span>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-gray-400">{ONE_ROOF.note}</p>
    </SectionShell>
  );
}
```

OneRoofSection() -> a sample shop page inside a framed card: name, town, a grid of items, the three contact buttons and the hours.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: section missing. Cause: not rendered in sell/page.js. Symptom: empty cards. Cause: the words block was renamed in sellContent.

## If you only read this part

- **Why This File Exists:**   A mock of the customer view: every item with its price, plus the contact buttons, the town and the opening hours.
- **What It Solves:**   Real life: a customer opens one link and sees all four dresses, the price, where you are and how to call.
- **How To Use:**   Render <OneRoofSection /> inside the page.
