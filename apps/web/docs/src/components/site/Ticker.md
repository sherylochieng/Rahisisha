# Ticker.js

**FILE: apps/web/src/components/site/Ticker.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/Ticker.js](../../../../src/components/site/Ticker.js) : the code itself.
- [apps/web/docs/src/components/site/Ticker.md](Ticker.md) : .. the guide for this file
- [apps/web/src/components/site/sell/SellIcon.js](../../../../src/components/site/sell/SellIcon.js) : .. the orange icon on each pill
- [apps/web/src/lib/sellContent.js](../../../../src/lib/sellContent.js) : .. TICKER (the words and icon names)
- [apps/web/src/app/sell/page.js](../../../../src/app/sell/page.js) : .. places the strip under the hero
- [apps/web/tests/sellContent.test.mjs](../../../../tests/sellContent.test.mjs) : .. checks the strip only lists things that work today

## WHY THIS FILE EXISTS

A thin strip of small cards under the hero that slides left forever, showing what Rahisisha Biashara does for the owner, starting with Omoka na Rahisisha Biashara.

## WHY IMPORTANT

In two seconds a visitor sees that the platform does everything: sign up, a shop website, orders, M-Pesa, stock, profit, customers, reports.

## DANGER

Listing something that does not work yet would mislead owners. The test checks the strip never names automatic payments, AI or reminders. Animation must never block scrolling or drain cheap phones.

## WHAT IT SOLVES

Real life: a visitor on a bus scrolls past, sees Get paid by M-Pesa and See your profit slide by, and stops to read.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [Ticker] -> sellContent TICKER + SellIcon.
  It must never fetch private data or change anything.

## RULES

- Words only from TICKER.\n- Pauses on touch or hover.\n- Stops and wraps when the phone asks for reduced motion.\n- The second copy is hidden from screen readers.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<Ticker />

## DECISIONS

CSS animation (transform only) instead of a JavaScript carousel: no code runs while it slides.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: smooth, free of scripts. Cost: the strip length is set by the words, so very long labels make the loop slower.

## HOW TO USE

Render <Ticker /> once, where the strip should sit.

## REUSE IN FUTURE PROJECTS

1. Salon app: a strip of Book online, Reminders, Staff diary, Payments.
  2. School fee tracker: a strip of Fees, Receipts, Reports, Parents.
  Copy checklist: file + SellIcon + the TICKER words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: the strip jumps at the end of each loop. Cause: the two copies are not identical or the gap is built with gap instead of margin. Symptom: it does not move. Cause: the phone has reduce motion on (by design).

## EXPLAINED PIECE BY PIECE

KEYFRAMES slide the list by half its length; the list is drawn twice so the loop is seamless; each item is a pill with an icon.

UPDATE (Week 31 Day 5, hero fits one screen, no star)
  The lead pill (Omoka na Rahisisha Biashara) no longer shows an icon (no star); icons only draw when an item has one.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import SellIcon from './sell/SellIcon';
import { TICKER } from '../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const KEYFRAMES = `
@keyframes rbSlide { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.rb-slide { animation: rbSlide 45s linear infinite; }
.rb-ticker:hover .rb-slide, .rb-ticker:focus-within .rb-slide, .rb-ticker:active .rb-slide { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { .rb-slide { animation: none; flex-wrap: wrap; justify-content: center; width: auto; } .rb-dup { display: none; } }
`;
```

The slide. Plain CSS: it moves the strip left by exactly half its length (the list is written twice), so the loop has no jump. Only transform moves, which is smooth on cheap phones. Touching or hovering pauses it. With "reduce motion" on, it stops, wraps into rows and the second copy is hidden.

```js
export default function Ticker() {
  return (
    <section aria-label="What Rahisisha Biashara does for you" className="rb-ticker overflow-hidden border-y border-gray-100 bg-white py-2.5">
      <style>{KEYFRAMES}</style>
      <ul className="rb-slide flex w-max">
        {/* The list is drawn twice. The second copy is hidden from screen readers so each item is read once. */}
        {[0, 1].map((copy) =>
          TICKER.map((item) => (
            <li key={`${copy}-${item.label}`} aria-hidden={copy === 1} className={`${copy === 1 ? 'rb-dup ' : ''}mr-3 shrink-0`}>
              <span className={`flex items-center gap-2 whitespace-nowrap rounded-full border py-1.5 ${item.icon ? 'pl-1.5' : 'pl-4'} pr-4 text-sm font-medium ${item.lead ? 'border-brand-navy bg-brand-navy text-white' : 'border-gray-200 bg-white text-brand-navy'}`}>
                {/* The lead pill (Omoka na Rahisisha Biashara) has no icon on purpose: plain words, no star. */}
                {item.icon && <SellIcon name={item.icon} size={26} />}
                {item.label}
              </span>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
```

Ticker() -> a thin strip of small pills under the hero that slides left forever: what Rahisisha Biashara does for you, from sign up to profit.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the strip jumps at the end of each loop. Cause: the two copies are not identical or the gap is built with gap instead of margin. Symptom: it does not move. Cause: the phone has reduce motion on (by design).

## If you only read this part

- **Why This File Exists:**   A thin strip of small cards under the hero that slides left forever, showing what Rahisisha Biashara does for the owner, starting with Omoka na Rahisisha Biashara.
- **What It Solves:**   Real life: a visitor on a bus scrolls past, sees Get paid by M-Pesa and See your profit slide by, and stops to read.
- **How To Use:**   Render <Ticker /> once, where the strip should sit.
